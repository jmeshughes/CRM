-- Forms that staff build and clients complete without an account.
insert into public.permissions values ('forms.manage');
insert into public.role_permissions select r, 'forms.manage' from unnest(array['owner','admin','sales_manager','sales_employee']) r;

create table public.forms (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  intro text not null default '' check (char_length(intro) <= 1000),
  fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) <= 20 and pg_column_size(fields) <= 20000),
  privacy_url text check (privacy_url ~ '^https://' and char_length(privacy_url) <= 300),
  active boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, id));
create trigger touch before update on public.forms for each row execute function private.touch();

-- a link is either general (makes a new lead) or for one lead (attaches to it, once)
create table public.form_links (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  form_id uuid not null,
  opportunity_id uuid,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  used_at timestamptz,
  revoked_at timestamptz,
  unique (organisation_id, id),
  foreign key (organisation_id, form_id) references public.forms (organisation_id, id),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id),
  foreign key (organisation_id, created_by) references public.memberships (organisation_id, user_id));
create index on public.form_links (organisation_id, form_id);
create index on public.form_links (organisation_id, opportunity_id);

create table public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  form_id uuid not null,
  link_id uuid not null,
  opportunity_id uuid not null,
  answers jsonb not null,
  consent text not null,
  created_at timestamptz not null default now(),
  foreign key (organisation_id, form_id) references public.forms (organisation_id, id),
  foreign key (organisation_id, link_id) references public.form_links (organisation_id, id),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id));
create index on public.form_submissions (organisation_id, opportunity_id);
create index on public.form_submissions (link_id, created_at);
create index on public.form_submissions (organisation_id, created_at);

alter table public.forms enable row level security;
alter table public.form_links enable row level security;
alter table public.form_submissions enable row level security;
revoke all on public.forms, public.form_links, public.form_submissions from anon, authenticated;
grant select on public.forms, public.form_links, public.form_submissions to authenticated;
grant insert (organisation_id, name, intro, fields, privacy_url) on public.forms to authenticated;
grant update (name, intro, fields, privacy_url, active) on public.forms to authenticated;
grant insert (organisation_id, form_id, opportunity_id) on public.form_links to authenticated;
grant update (revoked_at) on public.form_links to authenticated;

create policy read on public.forms for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.forms for insert to authenticated with check (organisation_id in (select private.orgs_with('forms.manage')));
create policy edit on public.forms for update to authenticated
  using (organisation_id in (select private.orgs_with('forms.manage')))
  with check (organisation_id in (select private.orgs_with('forms.manage')));

-- your own general links (managers see all); links for a lead follow the lead
create policy read on public.form_links for select to authenticated using (
  case when opportunity_id is null then organisation_id in (select private.orgs_with('forms.manage'))
    and (created_by = (select auth.uid()) or organisation_id in (select private.orgs_with('leads.view_all')))
  else exists (select 1 from public.opportunities o where o.id = form_links.opportunity_id) end);
create policy add on public.form_links for insert to authenticated with check (
  case when opportunity_id is null then organisation_id in (select private.orgs_with('forms.manage'))
  else private.can_edit_lead(opportunity_id) end);
create policy edit on public.form_links for update to authenticated using (
  case when opportunity_id is null then organisation_id in (select private.orgs_with('forms.manage'))
    and (created_by = (select auth.uid()) or organisation_id in (select private.orgs_with('leads.edit_all')))
  else private.can_edit_lead(opportunity_id) end);
create policy read on public.form_submissions for select to authenticated using (
  exists (select 1 from public.opportunities o where o.id = form_submissions.opportunity_id));

-- The two things a visitor without an account can do. Neither returns any lead or client data.
create function private.open_link(p_token text) returns public.form_links language sql stable security definer set search_path = '' as $$
  select l.* from public.form_links l join public.forms f on f.id = l.form_id
  where l.token = p_token and f.active and l.revoked_at is null and l.used_at is null and (l.expires_at is null or l.expires_at > now()) $$;

create function public.get_form(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('business', o.name, 'name', f.name, 'intro', f.intro, 'fields', f.fields,
    'privacy_url', f.privacy_url, 'personal', l.opportunity_id is not null)
  from private.open_link(p_token) l join public.forms f on f.id = l.form_id join public.organisations o on o.id = l.organisation_id $$;

create function public.submit_form(p_token text, p_answers jsonb, p_consent boolean, p_trap text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.form_links; f public.forms; v_business text; v_field jsonb; v_value text; v_clean jsonb := '[]';
  v_first text; v_last text; v_email text; v_phone text; v_company text;
  v_lead uuid := null; v_contact uuid; v_company_id uuid; v_pipe uuid; v_stage uuid; v_ref int; v_owner uuid; v_today date;
begin
  if coalesce(p_trap, '') <> '' then return; end if;  -- hidden box only a bot fills in
  select * into l from private.open_link(p_token);
  if l.id is null then raise exception 'This form is no longer available.'; end if;
  if p_consent is not true then raise exception 'Please tick the box so we can contact you.'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or pg_column_size(p_answers) > 50000 then raise exception 'That is too much to send.'; end if;
  -- one submission at a time per business, so the limits cannot be raced
  select o.name, (now() at time zone o.timezone)::date into v_business, v_today from public.organisations o where o.id = l.organisation_id for update;
  select * into l from private.open_link(p_token);
  if l.id is null then raise exception 'This form is no longer available.'; end if;
  if (select count(*) from public.form_submissions s where s.link_id = l.id and s.created_at > now() - interval '1 hour') >= 20
     or (select count(*) from public.form_submissions s where s.organisation_id = l.organisation_id and s.created_at > now() - interval '1 day') >= 200 then
    raise exception 'Too many replies just now. Please try again later.';
  end if;
  select * into f from public.forms where id = l.form_id;

  for v_field in select * from jsonb_array_elements(f.fields) loop
    v_value := btrim(coalesce(p_answers ->> (v_field ->> 'id'), ''));
    if v_value = '' then
      if v_field ->> 'required' = 'true' then raise exception 'Please answer: %', v_field ->> 'label'; end if;
      continue;
    end if;
    if char_length(v_value) > (case when v_field ->> 'type' = 'long' then 2000 else 200 end) then raise exception 'Too long: %', v_field ->> 'label'; end if;
    if v_field ->> 'type' = 'choice' and not coalesce(v_field -> 'options', '[]') ? v_value then raise exception 'Pick one of the choices for %', v_field ->> 'label'; end if;
    v_clean := v_clean || jsonb_build_object('label', v_field ->> 'label', 'value', v_value);
  end loop;

  v_lead := l.opportunity_id;
  if v_lead is null then
    v_first := btrim(coalesce(p_answers ->> 'first_name', '')); v_last := btrim(coalesce(p_answers ->> 'last_name', ''));
    v_email := nullif(lower(btrim(coalesce(p_answers ->> 'email', ''))), ''); v_phone := nullif(btrim(coalesce(p_answers ->> 'phone', '')), '');
    v_company := nullif(btrim(coalesce(p_answers ->> 'company', '')), '');
    if v_first = '' or char_length(v_first) > 80 or char_length(v_last) > 80 then raise exception 'Please enter your name.'; end if;
    if v_email is null and v_phone is null then raise exception 'Please give an email address or phone number.'; end if;
    if char_length(coalesce(v_email, '')) > 254 or (v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then raise exception 'Check your email address.'; end if;
    if char_length(coalesce(v_phone, '')) > 40 or char_length(coalesce(v_company, '')) > 160 then raise exception 'That is too long.'; end if;
    -- always a new contact: a visitor must never be able to attach to, or reveal, an existing one
    if v_company is not null then insert into public.companies (organisation_id, name) values (l.organisation_id, v_company) returning id into v_company_id; end if;
    insert into public.contacts (organisation_id, company_id, first_name, last_name, email, phone)
      values (l.organisation_id, v_company_id, v_first, v_last, v_email, v_phone) returning id into v_contact;
    select s.pipeline_id, s.id into v_pipe, v_stage from public.pipeline_stages s join public.pipelines p on p.id = s.pipeline_id
      where s.organisation_id = l.organisation_id order by p.created_at, s.position limit 1;
    update public.organisations set next_lead_number = next_lead_number + 1 where id = l.organisation_id returning next_lead_number - 1 into v_ref;
    -- the new lead belongs to whoever shared the link, while they are still active
    select m.user_id into v_owner from public.memberships m where m.organisation_id = l.organisation_id and m.user_id = l.created_by and m.status = 'active';
    insert into public.opportunities (organisation_id, reference, contact_id, company_id, pipeline_id, stage_id, owner_id, source)
      values (l.organisation_id, v_ref, v_contact, v_company_id, v_pipe, v_stage, v_owner, left('Form: ' || f.name, 80)) returning id into v_lead;
  else
    update public.opportunities set next_follow_up = least(coalesce(next_follow_up, v_today), v_today) where id = v_lead and closed_at is null;
    update public.form_links set used_at = now() where id = l.id;
  end if;
  insert into public.form_submissions (organisation_id, form_id, link_id, opportunity_id, answers, consent)
    values (l.organisation_id, f.id, l.id, v_lead, v_clean, 'I agree to ' || v_business || ' using these details to contact me.');
  insert into public.activities (organisation_id, opportunity_id, type, body) values (l.organisation_id, v_lead, 'system', 'Completed the form: ' || f.name);
end $$;

revoke execute on function private.open_link(text) from public, anon, authenticated;
revoke execute on function public.get_form(text), public.submit_form(text, jsonb, boolean, text) from public;
grant execute on function public.get_form(text), public.submit_form(text, jsonb, boolean, text) to anon, authenticated;
