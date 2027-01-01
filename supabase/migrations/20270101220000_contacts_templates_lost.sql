-- Editing contacts, merging duplicates, email templates and why deals are lost.
alter table public.opportunities add column lost_reason text check (char_length(lost_reason) <= 120);
alter table public.opportunities add column merged_into uuid;
alter table public.opportunities add foreign key (organisation_id, merged_into) references public.opportunities (organisation_id, id);
grant update (lost_reason) on public.opportunities to authenticated;

-- a reason only makes sense while the lead is lost
create function private.tidy_lost() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.lost_reason is not null and not exists (select 1 from public.pipeline_stages where id = new.stage_id and kind = 'lost') then new.lost_reason := null; end if;
  return new;
end $$;
create trigger tidy_lost before update on public.opportunities for each row execute function private.tidy_lost();

-- merged leads keep the same owner as the one they went into, so their files stay reachable
create function private.follow_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.opportunities set owner_id = new.owner_id where merged_into = new.id and owner_id is distinct from new.owner_id;
  return null;
end $$;
create trigger follow_owner after update of owner_id on public.opportunities for each row
  when (old.owner_id is distinct from new.owner_id) execute function private.follow_owner();

create function public.update_contact(p_lead uuid, p_first text, p_last text, p_email text, p_phone text, p_company text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_lead public.opportunities; v_company uuid;
begin
  select * into v_lead from public.opportunities where id = p_lead;
  if not found or not private.can_edit_lead(p_lead) then raise exception 'not authorised' using errcode = '42501'; end if;
  -- a contact shared with a colleague's lead can only be changed by someone who may edit them all
  if not private.in_orgs(v_lead.organisation_id, 'leads.edit_all') and exists (
    select 1 from public.opportunities where contact_id = v_lead.contact_id and owner_id is distinct from auth.uid()) then
    raise exception 'this person is also on a colleague''s lead, so ask a manager to change them' using errcode = '42501';
  end if;
  if nullif(btrim(p_company), '') is not null then
    select c.id into v_company from public.companies c where c.organisation_id = v_lead.organisation_id and lower(c.name) = lower(btrim(p_company))
      and (c.id = v_lead.company_id or c.created_by = auth.uid() or private.in_orgs(v_lead.organisation_id, 'leads.view_all')) limit 1;
    if v_company is null then
      insert into public.companies (organisation_id, name) values (v_lead.organisation_id, btrim(p_company)) returning id into v_company;
    end if;
  end if;
  update public.contacts set first_name = btrim(p_first), last_name = btrim(coalesce(p_last, '')), email = nullif(lower(btrim(p_email)), ''),
    phone = nullif(btrim(p_phone), ''), company_id = v_company where id = v_lead.contact_id;
  update public.opportunities set company_id = v_company where id = p_lead;
end $$;

-- history, tasks and form replies move across; the spare lead is archived (files stay with it and are shown on the kept one)
create function public.merge_leads(p_keep uuid, p_drop uuid) returns void language plpgsql security definer set search_path = '' as $$
declare k public.opportunities; d public.opportunities;
begin
  select * into k from public.opportunities where id = p_keep and archived_at is null for update;
  select * into d from public.opportunities where id = p_drop and archived_at is null for update;
  if k.id is null or d.id is null or k.id = d.id or k.organisation_id <> d.organisation_id
     or not private.can_edit_lead(k.id) or not private.can_edit_lead(d.id) then raise exception 'not authorised' using errcode = '42501'; end if;
  if k.owner_id is distinct from d.owner_id then raise exception 'give both leads the same owner first' using errcode = '23514'; end if;
  update public.activities set opportunity_id = k.id where organisation_id = k.organisation_id and opportunity_id = d.id;
  update public.tasks set opportunity_id = k.id where organisation_id = k.organisation_id and opportunity_id = d.id;
  update public.form_submissions set opportunity_id = k.id where organisation_id = k.organisation_id and opportunity_id = d.id;
  update public.form_links set opportunity_id = k.id where organisation_id = k.organisation_id and opportunity_id = d.id;
  update public.opportunities set merged_into = k.id where merged_into = d.id;
  update public.opportunities set archived_at = now(), merged_into = k.id where id = d.id;
  insert into public.activities (organisation_id, opportunity_id, type, body) values (k.organisation_id, k.id, 'system', 'Merged with lead #' || d.reference);
end $$;

create table public.email_templates (
  organisation_id uuid not null,
  id uuid primary key default gen_random_uuid(),
  emoji text not null default '⚡' check (char_length(emoji) <= 8),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  subject text not null default '' check (char_length(subject) <= 150),
  body text not null check (char_length(body) between 1 and 1500),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, created_by) references public.memberships (organisation_id, user_id));
create index on public.email_templates (organisation_id);
alter table public.email_templates enable row level security;
revoke all on public.email_templates from anon, authenticated;
grant select, delete on public.email_templates to authenticated;
grant insert (organisation_id, emoji, name, subject, body) on public.email_templates to authenticated;
grant update (emoji, name, subject, body) on public.email_templates to authenticated;
create policy read on public.email_templates for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.email_templates for insert to authenticated with check (
  created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own')));
create policy edit on public.email_templates for update to authenticated using (
  organisation_id in (select private.orgs_with('leads.assign'))
  or (created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));
create policy remove on public.email_templates for delete to authenticated using (
  organisation_id in (select private.orgs_with('leads.assign'))
  or (created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));

revoke execute on function private.tidy_lost(), private.follow_owner() from public;
revoke execute on function public.update_contact(uuid,text,text,text,text,text), public.merge_leads(uuid,uuid) from public, anon;
grant execute on function public.update_contact(uuid,text,text,text,text,text), public.merge_leads(uuid,uuid) to authenticated;
