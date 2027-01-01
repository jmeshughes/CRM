-- Your own pipeline stages, and playbooks (a set run of follow-ups that stops when they reply).
insert into public.permissions values ('pipeline.manage');
insert into public.role_permissions select r, 'pipeline.manage' from unnest(array['owner','admin','sales_manager']) r;
alter table public.pipeline_stages add column emoji text not null default '' check (char_length(emoji) <= 8);
alter table public.pipeline_stages add column colour text not null default '' check (colour in ('','cobalt','lime','coral','amber','mint'));
alter table public.pipeline_stages add constraint pipeline_stages_name_check check (char_length(btrim(name)) between 1 and 40);

-- open stages in the given order, then won, then lost
create function private.renumber_stages(p_pipe uuid, p_open uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.pipeline_stages set position = -position where pipeline_id = p_pipe;
  update public.pipeline_stages s set position = o.n from (
    select id, row_number() over (order by case kind when 'open' then 1 when 'won' then 2 else 3 end, array_position(p_open, id), -position) as n
    from public.pipeline_stages where pipeline_id = p_pipe) o where s.id = o.id;
end $$;

create function public.save_stage(p_org uuid, p_id uuid, p_name text, p_probability int, p_emoji text, p_colour text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_pipe uuid; v_open uuid[]; v_new uuid;
begin
  if not private.in_orgs(p_org, 'pipeline.manage') then raise exception 'not authorised' using errcode = '42501'; end if;
  if p_id is not null then
    update public.pipeline_stages set name = btrim(p_name), emoji = coalesce(p_emoji, ''), colour = coalesce(p_colour, ''),
      probability = case when kind = 'open' then p_probability else probability end
      where id = p_id and organisation_id = p_org;
    if not found then raise exception 'not authorised' using errcode = '42501'; end if;
    return;
  end if;
  select id into v_pipe from public.pipelines where organisation_id = p_org order by created_at limit 1 for update;
  if (select count(*) from public.pipeline_stages where pipeline_id = v_pipe) >= 14 then raise exception 'that is as many stages as a pipeline can take' using errcode = '23514'; end if;
  select array_agg(id order by position) into v_open from public.pipeline_stages where pipeline_id = v_pipe and kind = 'open';
  insert into public.pipeline_stages (organisation_id, pipeline_id, name, position, probability, emoji, colour)
    values (p_org, v_pipe, btrim(p_name), 1000, p_probability, coalesce(p_emoji, ''), coalesce(p_colour, '')) returning id into v_new;
  perform private.renumber_stages(v_pipe, v_open || v_new);
end $$;

create function public.reorder_stages(p_org uuid, p_ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare v_pipe uuid;
begin
  if not private.in_orgs(p_org, 'pipeline.manage') then raise exception 'not authorised' using errcode = '42501'; end if;
  select id into v_pipe from public.pipelines where organisation_id = p_org order by created_at limit 1 for update;
  if (select count(*) from public.pipeline_stages where pipeline_id = v_pipe and kind = 'open' and id = any(p_ids)) <> cardinality(p_ids)
     or (select count(*) from public.pipeline_stages where pipeline_id = v_pipe and kind = 'open') <> cardinality(p_ids) then
    raise exception 'the stages have changed, so refresh and try again' using errcode = '23514';
  end if;
  perform private.renumber_stages(v_pipe, p_ids);
end $$;

create function public.delete_stage(p_id uuid, p_move_to uuid) returns void language plpgsql security definer set search_path = '' as $$
declare s public.pipeline_stages; v_open uuid[];
begin
  select * into s from public.pipeline_stages where id = p_id;
  if not found or not private.in_orgs(s.organisation_id, 'pipeline.manage') then raise exception 'not authorised' using errcode = '42501'; end if;
  perform 1 from public.pipelines where id = s.pipeline_id for update;
  if s.kind <> 'open' or p_id = p_move_to or not exists (select 1 from public.pipeline_stages where id = p_move_to and pipeline_id = s.pipeline_id and kind = 'open') then
    raise exception 'pick another open stage to move its leads to' using errcode = '23514';
  end if;
  update public.opportunities set stage_id = p_move_to where stage_id = p_id;
  delete from public.pipeline_stages where id = p_id;
  select array_agg(id order by position) into v_open from public.pipeline_stages where pipeline_id = s.pipeline_id and kind = 'open';
  perform private.renumber_stages(s.pipeline_id, v_open);
end $$;

create table public.playbooks (
  organisation_id uuid not null,
  id uuid primary key default gen_random_uuid(),
  emoji text not null default '🎯' check (char_length(emoji) <= 8),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 10 and pg_column_size(steps) <= 5000
    and not jsonb_path_exists(steps, '$[*] ? (!(exists(@.day)) || @.day.type() != "number" || @.day < 0 || @.day > 90 || !(@.method == "call" || @.method == "email" || @.method == "meeting") || !(exists(@.what)))')),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (organisation_id, id),
  foreign key (organisation_id, created_by) references public.memberships (organisation_id, user_id));
create index on public.playbooks (organisation_id);

create table public.lead_playbooks (
  organisation_id uuid not null,
  opportunity_id uuid primary key,
  playbook_id uuid not null,
  step int not null default 0,
  started_at timestamptz not null default now(),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id) on delete cascade,
  foreign key (organisation_id, playbook_id) references public.playbooks (organisation_id, id) on delete cascade);
create index on public.lead_playbooks (organisation_id, playbook_id);

alter table public.playbooks enable row level security;
alter table public.lead_playbooks enable row level security;
revoke all on public.playbooks, public.lead_playbooks from anon, authenticated;
grant select, delete on public.playbooks to authenticated;
grant insert (organisation_id, emoji, name, steps) on public.playbooks to authenticated;
grant update (emoji, name, steps) on public.playbooks to authenticated;
grant select on public.lead_playbooks to authenticated;
create policy read on public.playbooks for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.playbooks for insert to authenticated with check (
  created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own')));
create policy edit on public.playbooks for update to authenticated using (
  organisation_id in (select private.orgs_with('leads.assign'))
  or (created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));
create policy remove on public.playbooks for delete to authenticated using (
  organisation_id in (select private.orgs_with('leads.assign'))
  or (created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));
create policy read on public.lead_playbooks for select to authenticated using (
  exists (select 1 from public.opportunities o where o.id = lead_playbooks.opportunity_id));

-- sets the next follow-up from the step the lead is on
create function private.apply_step(p_lead uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_step jsonb; v_today date;
begin
  select p.steps -> l.step, (now() at time zone o.timezone)::date into v_step, v_today
    from public.lead_playbooks l join public.playbooks p on p.id = l.playbook_id join public.organisations o on o.id = l.organisation_id
    where l.opportunity_id = p_lead;
  update public.opportunities set next_follow_up = v_today + (v_step ->> 'day')::int, next_follow_up_time = null, follow_up_method = v_step ->> 'method' where id = p_lead;
end $$;

create function public.start_playbook(p_lead uuid, p_playbook uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_lead public.opportunities; v_name text;
begin
  select * into v_lead from public.opportunities where id = p_lead;
  if not found or not private.can_edit_lead(p_lead) then raise exception 'not authorised' using errcode = '42501'; end if;
  select name into v_name from public.playbooks where id = p_playbook and organisation_id = v_lead.organisation_id;
  if v_name is null or v_lead.closed_at is not null then raise exception 'that playbook cannot be started here' using errcode = '23514'; end if;
  insert into public.lead_playbooks (organisation_id, opportunity_id, playbook_id) values (v_lead.organisation_id, p_lead, p_playbook)
    on conflict (opportunity_id) do update set playbook_id = excluded.playbook_id, step = 0, started_at = now();
  insert into public.activities (organisation_id, opportunity_id, type, body) values (v_lead.organisation_id, p_lead, 'system', 'Started the playbook: ' || v_name);
  perform private.apply_step(p_lead);
end $$;

create function public.stop_playbook(p_lead uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_edit_lead(p_lead) then raise exception 'not authorised' using errcode = '42501'; end if;
  delete from public.lead_playbooks where opportunity_id = p_lead;
end $$;

-- runs at the end of the save, so the playbook's date wins over the one picked in the pop-up
create function private.playbook_moves() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_row public.lead_playbooks; v_steps int; v_text text;
begin
  select * into v_row from public.lead_playbooks where opportunity_id = new.opportunity_id for update;
  if not found then return null; end if;
  select jsonb_array_length(steps) into v_steps from public.playbooks where id = v_row.playbook_id;
  if new.outcome = 'spoke' then v_text := 'They replied, so the playbook has finished';
  elsif v_row.step + 1 >= v_steps then v_text := 'Playbook complete';
  end if;
  if v_text is not null then
    delete from public.lead_playbooks where opportunity_id = new.opportunity_id;
    insert into public.activities (organisation_id, opportunity_id, type, body) values (new.organisation_id, new.opportunity_id, 'system', v_text);
  else
    update public.lead_playbooks set step = step + 1 where opportunity_id = new.opportunity_id;
    perform private.apply_step(new.opportunity_id);
  end if;
  return null;
end $$;
create constraint trigger playbook_moves after insert on public.activities deferrable initially deferred
  for each row when (new.outcome in ('spoke','sent','no_reply')) execute function private.playbook_moves();

create function private.playbook_ends() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.lead_playbooks where opportunity_id = new.id;
  return null;
end $$;
create trigger playbook_ends after update of stage_id, archived_at on public.opportunities for each row
  when (new.closed_at is not null or new.archived_at is not null) execute function private.playbook_ends();

revoke execute on function private.renumber_stages(uuid,uuid[]), private.apply_step(uuid), private.playbook_moves(), private.playbook_ends() from public;
revoke execute on function public.save_stage(uuid,uuid,text,int,text,text), public.reorder_stages(uuid,uuid[]), public.delete_stage(uuid,uuid),
  public.start_playbook(uuid,uuid), public.stop_playbook(uuid) from public, anon;
grant execute on function public.save_stage(uuid,uuid,text,int,text,text), public.reorder_stages(uuid,uuid[]), public.delete_stage(uuid,uuid),
  public.start_playbook(uuid,uuid), public.stop_playbook(uuid) to authenticated;
