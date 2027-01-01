insert into public.permissions values ('leads.view_own'),('leads.view_all'),('leads.edit_own'),('leads.edit_all'),('leads.assign');
insert into public.role_permissions
  select r, p from unnest(array['owner','admin','sales_manager']) r, unnest(array['leads.view_own','leads.view_all','leads.edit_own','leads.edit_all','leads.assign']) p
  union all select 'sales_employee', p from unnest(array['leads.view_own','leads.edit_own']) p
  union all select 'read_only', 'leads.view_all';

alter table public.organisations add column next_lead_number int not null default 1;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (organisation_id, id));

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  company_id uuid,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name text not null default '' check (char_length(last_name) <= 80),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, id),
  foreign key (organisation_id, company_id) references public.companies (organisation_id, id));
create index on public.contacts (organisation_id, lower(email));
create index on public.contacts (organisation_id, company_id);

create table public.pipelines (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  name text not null,
  created_at timestamptz not null default now(),
  unique (organisation_id, id));

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  pipeline_id uuid not null,
  name text not null,
  position int not null,
  probability int not null check (probability between 0 and 100),
  kind text not null default 'open' check (kind in ('open','won','lost')),
  unique (organisation_id, pipeline_id, id),
  unique (pipeline_id, position),
  foreign key (organisation_id, pipeline_id) references public.pipelines (organisation_id, id));

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  reference int not null,
  contact_id uuid not null,
  company_id uuid,
  pipeline_id uuid not null,
  stage_id uuid not null,
  owner_id uuid,
  source text not null default '' check (char_length(source) <= 80),
  value numeric(14,2) not null default 0 check (value >= 0),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  next_follow_up date,
  closed_at timestamptz,
  archived_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, id),
  unique (organisation_id, reference),
  foreign key (organisation_id, contact_id) references public.contacts (organisation_id, id),
  foreign key (organisation_id, company_id) references public.companies (organisation_id, id),
  foreign key (organisation_id, pipeline_id, stage_id) references public.pipeline_stages (organisation_id, pipeline_id, id),
  foreign key (organisation_id, owner_id) references public.memberships (organisation_id, user_id));
create index on public.opportunities (organisation_id, owner_id);
create index on public.opportunities (organisation_id, stage_id);
create index on public.opportunities (organisation_id, contact_id);

create table public.activities (
  id bigint generated always as identity primary key,
  organisation_id uuid not null,
  opportunity_id uuid not null,
  type text not null check (type in ('note','call','email','meeting','system')),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  actor_id uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id));
create index on public.activities (organisation_id, opportunity_id, created_at desc);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  opportunity_id uuid,
  assignee_id uuid not null default auth.uid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  due_date date,
  completed_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id),
  foreign key (organisation_id, assignee_id) references public.memberships (organisation_id, user_id));
create index on public.tasks (organisation_id, assignee_id, due_date);
create index on public.tasks (organisation_id, opportunity_id);

create function private.in_orgs(p_org uuid, p text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.orgs_with(p) x where x = p_org) $$;

create function private.can_edit_lead(p_lead uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.opportunities o where o.id = p_lead and (
    private.in_orgs(o.organisation_id, 'leads.edit_all')
    or (o.owner_id = (select auth.uid()) and private.in_orgs(o.organisation_id, 'leads.edit_own')))) $$;

create function private.default_pipeline() returns trigger language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  insert into public.pipelines (organisation_id, name) values (new.id, 'Sales') returning id into v;
  insert into public.pipeline_stages (organisation_id, pipeline_id, name, position, probability, kind)
  select new.id, v, s.n, s.p, s.pr, s.k from (values
    ('New enquiry',1,5,'open'),('Contact attempted',2,10,'open'),('Contacted',3,20,'open'),('Qualified',4,40,'open'),
    ('Meeting booked',5,50,'open'),('Proposal sent',6,65,'open'),('Negotiation',7,80,'open'),('Won',8,100,'won'),('Lost',9,0,'lost')) s(n,p,pr,k);
  return new;
end $$;
create trigger default_pipeline after insert on public.organisations for each row execute function private.default_pipeline();
do $$ declare o record; v uuid; begin
  for o in select id from public.organisations loop
    insert into public.pipelines (organisation_id, name) values (o.id, 'Sales') returning id into v;
    insert into public.pipeline_stages (organisation_id, pipeline_id, name, position, probability, kind)
    select o.id, v, s.n, s.p, s.pr, s.k from (values
      ('New enquiry',1,5,'open'),('Contact attempted',2,10,'open'),('Contacted',3,20,'open'),('Qualified',4,40,'open'),
      ('Meeting booked',5,50,'open'),('Proposal sent',6,65,'open'),('Negotiation',7,80,'open'),('Won',8,100,'won'),('Lost',9,0,'lost')) s(n,p,pr,k);
  end loop;
end $$;

create function private.lead_rules() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_stage public.pipeline_stages; v_name text;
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
    new.closed_at = case when v_stage.kind = 'open' then null else now() end;
    insert into public.activities (organisation_id, opportunity_id, type, body)
      values (new.organisation_id, new.id, 'system', 'Moved to ' || v_stage.name);
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger lead_rules before update on public.opportunities for each row execute function private.lead_rules();
create trigger touch before update on public.contacts for each row execute function private.touch();

create function public.create_lead(p_org uuid, p_first text, p_last text, p_email text, p_phone text, p_company text, p_value numeric, p_source text, p_owner uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_contact uuid; v_company uuid; v_pipe uuid; v_stage uuid; v_ref int; v_lead uuid;
  v_email text := nullif(lower(btrim(p_email)), '');
begin
  if not private.in_orgs(p_org, 'leads.edit_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  if p_owner is distinct from auth.uid() and not private.in_orgs(p_org, 'leads.assign') then
    raise exception 'you can only create leads for yourself' using errcode = '42501';
  end if;
  if p_owner is not null and not exists (select 1 from public.memberships where organisation_id = p_org and user_id = p_owner and status = 'active') then
    raise exception 'that person is not an active member' using errcode = '23514';
  end if;
  if nullif(btrim(p_company), '') is not null then
    -- reuse a company or contact only if the caller may see it
    select c.id into v_company from public.companies c where c.organisation_id = p_org and lower(c.name) = lower(btrim(p_company))
      and (private.in_orgs(p_org, 'leads.view_all') or c.created_by = auth.uid()) limit 1;
    if v_company is null then
      insert into public.companies (organisation_id, name) values (p_org, btrim(p_company)) returning id into v_company;
    end if;
  end if;
  if v_email is not null then
    select c.id into v_contact from public.contacts c where c.organisation_id = p_org and lower(c.email) = v_email
      and (private.in_orgs(p_org, 'leads.view_all') or c.created_by = auth.uid()) limit 1;
  end if;
  if v_contact is null then
    insert into public.contacts (organisation_id, company_id, first_name, last_name, email, phone)
      values (p_org, v_company, btrim(p_first), btrim(coalesce(p_last, '')), v_email, nullif(btrim(p_phone), '')) returning id into v_contact;
  end if;
  select s.pipeline_id, s.id into v_pipe, v_stage from public.pipeline_stages s join public.pipelines p on p.id = s.pipeline_id
    where s.organisation_id = p_org order by p.created_at, s.position limit 1;
  update public.organisations set next_lead_number = next_lead_number + 1 where id = p_org returning next_lead_number - 1 into v_ref;
  insert into public.opportunities (organisation_id, reference, contact_id, company_id, pipeline_id, stage_id, owner_id, value, source)
    values (p_org, v_ref, v_contact, v_company, v_pipe, v_stage, p_owner, coalesce(p_value, 0), btrim(coalesce(p_source, ''))) returning id into v_lead;
  insert into public.activities (organisation_id, opportunity_id, type, body) values (p_org, v_lead, 'system', 'Lead created');
  return v_lead;
end $$;

revoke all on public.companies, public.contacts, public.pipelines, public.pipeline_stages, public.opportunities, public.activities, public.tasks from anon, authenticated;
revoke execute on function private.in_orgs(uuid,text), private.can_edit_lead(uuid), private.default_pipeline(), private.lead_rules() from public;
grant execute on function private.in_orgs(uuid,text), private.can_edit_lead(uuid) to authenticated;
revoke execute on function public.create_lead(uuid,text,text,text,text,text,numeric,text,uuid) from public, anon;
grant execute on function public.create_lead(uuid,text,text,text,text,text,numeric,text,uuid) to authenticated;
grant select on public.companies, public.contacts, public.pipelines, public.pipeline_stages, public.opportunities, public.activities, public.tasks to authenticated;
grant update (stage_id, owner_id, value, priority, next_follow_up, source, archived_at) on public.opportunities to authenticated;
grant insert (organisation_id, opportunity_id, type, body) on public.activities to authenticated;
grant insert (organisation_id, opportunity_id, assignee_id, title, due_date) on public.tasks to authenticated;
grant update (title, due_date, completed_at) on public.tasks to authenticated;

alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.pipelines enable row level security;
alter table public.pipeline_stages enable row level security;
alter table public.opportunities enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;

create policy read on public.pipelines for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy read on public.pipeline_stages for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy read on public.opportunities for select to authenticated using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (owner_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own'))));
create policy edit on public.opportunities for update to authenticated
  using (private.can_edit_lead(id))
  with check (organisation_id in (select private.orgs_with('leads.edit_all'))
    or (owner_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));
create policy read on public.contacts for select to authenticated using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (organisation_id in (select private.orgs_with('leads.view_own'))
      and exists (select 1 from public.opportunities o where o.contact_id = contacts.id)));
create policy read on public.companies for select to authenticated using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (organisation_id in (select private.orgs_with('leads.view_own'))
      and exists (select 1 from public.opportunities o where o.company_id = companies.id)));
create policy read on public.activities for select to authenticated using (
  exists (select 1 from public.opportunities o where o.id = activities.opportunity_id));
create policy add on public.activities for insert to authenticated with check (
  type <> 'system' and private.can_edit_lead(opportunity_id));
create policy read on public.tasks for select to authenticated using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (assignee_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own'))));
create policy add on public.tasks for insert to authenticated with check (
  organisation_id in (select private.orgs_with('leads.edit_own'))
  and (assignee_id = (select auth.uid()) or organisation_id in (select private.orgs_with('leads.assign')))
  and (opportunity_id is null or private.can_edit_lead(opportunity_id)));
create policy edit on public.tasks for update to authenticated using (
  organisation_id in (select private.orgs_with('leads.assign'))
  or (assignee_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own'))));
