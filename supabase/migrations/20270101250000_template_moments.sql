-- each email template says when it should be suggested
alter table public.pipeline_stages add constraint pipeline_stages_org_id_key unique (organisation_id, id);
alter table public.email_templates add column use_when text not null default 'any' check (use_when in ('new','no_reply','stage','any'));
alter table public.email_templates add column stage_id uuid;
alter table public.email_templates add foreign key (organisation_id, stage_id) references public.pipeline_stages (organisation_id, id) on delete set null (stage_id);
grant insert (use_when, stage_id), update (use_when, stage_id) on public.email_templates to authenticated;
update public.email_templates set use_when = 'new' where name = 'First hello';
update public.email_templates set use_when = 'no_reply' where name = 'Gentle nudge';

-- "playbooks" are called follow-up plans on screen
create or replace function public.start_playbook(p_lead uuid, p_playbook uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_lead public.opportunities; v_name text;
begin
  select * into v_lead from public.opportunities where id = p_lead;
  if not found or not private.can_edit_lead(p_lead) then raise exception 'not authorised' using errcode = '42501'; end if;
  select name into v_name from public.playbooks where id = p_playbook and organisation_id = v_lead.organisation_id;
  if v_name is null or v_lead.closed_at is not null then raise exception 'that plan cannot be started here' using errcode = '23514'; end if;
  insert into public.lead_playbooks (organisation_id, opportunity_id, playbook_id) values (v_lead.organisation_id, p_lead, p_playbook)
    on conflict (opportunity_id) do update set playbook_id = excluded.playbook_id, step = 0, started_at = now();
  insert into public.activities (organisation_id, opportunity_id, type, body) values (v_lead.organisation_id, p_lead, 'system', 'Started the follow-up plan: ' || v_name);
  perform private.apply_step(p_lead);
end $$;

create or replace function private.playbook_moves() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_row public.lead_playbooks; v_steps int; v_text text;
begin
  select * into v_row from public.lead_playbooks where opportunity_id = new.opportunity_id for update;
  if not found then return null; end if;
  select jsonb_array_length(steps) into v_steps from public.playbooks where id = v_row.playbook_id;
  if new.outcome = 'spoke' then v_text := 'They replied, so the follow-up plan has finished';
  elsif v_row.step + 1 >= v_steps then v_text := 'Follow-up plan complete';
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
