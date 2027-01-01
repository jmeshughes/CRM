-- Follow-up method, cooling deals, contact outcomes and team cheers.
alter table public.opportunities
  add column follow_up_method text check (follow_up_method in ('call','email')),
  add column last_contact_at timestamptz,
  add column last_contact_type text check (last_contact_type in ('call','email','meeting'));

alter table public.activities
  add column outcome text check (outcome in ('spoke','sent','no_reply','advanced','won')),
  add constraint activities_org_id_unique unique (organisation_id, id);

update public.opportunities o set last_contact_at = a.created_at, last_contact_type = a.type
from (select distinct on (opportunity_id) opportunity_id, type, created_at from public.activities
      where type in ('call','email','meeting') order by opportunity_id, created_at desc) a
where a.opportunity_id = o.id;

create function private.note_contact() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.type in ('call','email','meeting') and new.outcome is distinct from 'no_reply' then
    update public.opportunities set last_contact_at = new.created_at, last_contact_type = new.type where id = new.opportunity_id;
  end if;
  return new;
end $$;
create trigger note_contact after insert on public.activities for each row execute function private.note_contact();

-- people may record what happened, but only the database may record a stage change as a result
drop policy add on public.activities;
create policy add on public.activities for insert to authenticated with check (
  type <> 'system' and (outcome is null or outcome in ('spoke','sent','no_reply'))
  and actor_id = (select auth.uid()) and private.can_edit_lead(opportunity_id));

create or replace function private.lead_rules() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_stage public.pipeline_stages; v_old int; v_name text;
begin
  if new.owner_id is distinct from old.owner_id then
    if not private.in_orgs(old.organisation_id, 'leads.assign') then
      raise exception 'you cannot reassign leads' using errcode = '42501';
    end if;
    if new.owner_id is not null and not exists (select 1 from public.memberships where organisation_id = new.organisation_id and user_id = new.owner_id and status = 'active') then
      raise exception 'that person is not an active member' using errcode = '23514';
    end if;
    select full_name into v_name from public.profiles where id = new.owner_id;
    insert into public.activities (organisation_id, opportunity_id, type, body)
      values (new.organisation_id, new.id, 'system', case when new.owner_id is null then 'Unassigned' else 'Assigned to ' || coalesce(nullif(v_name, ''), 'a colleague') end);
  end if;
  if new.stage_id is distinct from old.stage_id then
    select * into v_stage from public.pipeline_stages where id = new.stage_id;
    select position into v_old from public.pipeline_stages where id = old.stage_id;
    new.closed_at = case when v_stage.kind = 'open' then null else now() end;
    insert into public.activities (organisation_id, opportunity_id, type, body, outcome)
      values (new.organisation_id, new.id, 'system', 'Moved to ' || v_stage.name,
        case when v_stage.kind = 'won' then 'won' when v_stage.kind = 'open' and v_stage.position > v_old then 'advanced' end);
  end if;
  new.updated_at = now();
  return new;
end $$;

grant update (follow_up_method) on public.opportunities to authenticated;
grant insert (outcome) on public.activities to authenticated;

-- one call saves the whole result of a contact; runs with the caller's own permissions
create function public.log_outcome(p_lead uuid, p_channel text, p_outcome text, p_note text, p_method text, p_follow_up date, p_move text)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_lead public.opportunities; v_stage uuid; v_pos int;
begin
  select * into v_lead from public.opportunities where id = p_lead;
  if not found then raise exception 'not authorised' using errcode = '42501'; end if;
  insert into public.activities (organisation_id, opportunity_id, type, body, outcome)
    values (v_lead.organisation_id, p_lead, p_channel, coalesce(nullif(btrim(p_note), ''),
      case p_outcome when 'spoke' then 'Spoke to them' when 'sent' then 'Sent an email' else 'No reply' end), p_outcome);
  select position into v_pos from public.pipeline_stages where id = v_lead.stage_id;
  if p_move = 'next' then
    select id into v_stage from public.pipeline_stages where pipeline_id = v_lead.pipeline_id and kind = 'open' and position > v_pos order by position limit 1;
  elsif p_move = 'won' then
    select id into v_stage from public.pipeline_stages where pipeline_id = v_lead.pipeline_id and kind = 'won' order by position limit 1;
  end if;
  update public.opportunities set follow_up_method = coalesce(p_method, follow_up_method),
    next_follow_up = case when p_move = 'won' then null else p_follow_up end,
    stage_id = coalesce(v_stage, stage_id) where id = p_lead;
  if not found then raise exception 'not authorised' using errcode = '42501'; end if;
end $$;
revoke execute on function public.log_outcome(uuid,text,text,text,text,date,text) from public, anon;
grant execute on function public.log_outcome(uuid,text,text,text,text,date,text) to authenticated;
revoke execute on function private.note_contact() from public;

create table public.cheers (
  organisation_id uuid not null,
  activity_id bigint not null,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id),
  foreign key (organisation_id, activity_id) references public.activities (organisation_id, id) on delete cascade,
  foreign key (organisation_id, user_id) references public.memberships (organisation_id, user_id));
create index on public.cheers (organisation_id, activity_id);
alter table public.cheers enable row level security;
revoke all on public.cheers from anon, authenticated;
grant select on public.cheers to authenticated;
create policy read on public.cheers for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));

-- the team sees who won or moved a deal and its value, never the client
create function public.team_wins(p_org uuid)
returns table (activity_id bigint, who text, outcome text, value numeric, created_at timestamptz, cheers bigint, cheered boolean)
language sql stable security definer set search_path = '' as $$
  select a.id, coalesce(nullif(p.full_name, ''), 'A colleague'), a.outcome, o.value, a.created_at,
    (select count(*) from public.cheers c where c.activity_id = a.id),
    exists (select 1 from public.cheers c where c.activity_id = a.id and c.user_id = (select auth.uid()))
  from public.activities a
  join public.opportunities o on o.id = a.opportunity_id
  join public.profiles p on p.id = a.actor_id
  where a.organisation_id = p_org and a.outcome in ('won','advanced') and private.in_orgs(p_org, 'leads.view_own')
    and a.created_at > now() - interval '30 days'
  order by a.created_at desc limit 40 $$;

create function public.toggle_cheer(p_activity bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select organisation_id into v_org from public.activities where id = p_activity and outcome in ('won','advanced');
  if v_org is null or not private.in_orgs(v_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  delete from public.cheers where activity_id = p_activity and user_id = auth.uid();
  if not found then insert into public.cheers (organisation_id, activity_id, user_id) values (v_org, p_activity, auth.uid()); end if;
end $$;
revoke execute on function public.team_wins(uuid), public.toggle_cheer(bigint) from public, anon;
grant execute on function public.team_wins(uuid), public.toggle_cheer(bigint) to authenticated;
