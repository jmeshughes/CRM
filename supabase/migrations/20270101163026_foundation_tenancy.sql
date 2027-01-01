create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;

create table public.roles (key text primary key, name text not null, rank int not null unique);
create table public.permissions (key text primary key);
create table public.role_permissions (
  role_key text not null references public.roles(key),
  permission_key text not null references public.permissions(key),
  primary key (role_key, permission_key));

insert into public.roles values ('owner','Owner',50),('admin','Administrator',40),('sales_manager','Sales manager',30),('sales_employee','Sales employee',20),('read_only','Read-only',10);
insert into public.permissions values ('organisation.update'),('security.manage'),('members.view'),('members.manage'),('audit.view'),('billing.manage');
insert into public.role_permissions
  select 'owner', key from public.permissions
  union all select 'admin', key from public.permissions where key in ('organisation.update','members.view','members.manage','audit.view')
  union all select r, 'members.view' from unnest(array['sales_manager','sales_employee','read_only']) r;

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  currency text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Europe/London',
  require_mfa boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create table public.memberships (
  organisation_id uuid not null references public.organisations(id),
  user_id uuid not null references public.profiles(id),
  role_key text not null references public.roles(key),
  status text not null default 'active' check (status in ('active','deactivated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organisation_id, user_id));
create index on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id),
  email text not null check (email = lower(email)),
  role_key text not null references public.roles(key),
  token_hash text not null unique,
  invited_by uuid not null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (organisation_id, invited_by) references public.memberships (organisation_id, user_id));
create unique index invitations_one_open on public.invitations (organisation_id, email) where accepted_at is null and revoked_at is null;
create index on public.invitations (organisation_id, invited_by);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  organisation_id uuid not null references public.organisations(id),
  actor_id uuid,
  action text not null,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now());
create index on public.audit_logs (organisation_id, created_at desc);

-- helpers
create function private.orgs_mine() returns setof uuid language sql stable security definer set search_path = '' as $$
  select organisation_id from public.memberships where user_id = (select auth.uid()) and status = 'active' $$;

create function private.orgs_with(p text) returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.organisation_id from public.memberships m
  join public.organisations o on o.id = m.organisation_id
  join public.role_permissions rp on rp.role_key = m.role_key and rp.permission_key = p
  where m.user_id = (select auth.uid()) and m.status = 'active'
    and ((not o.require_mfa and m.role_key not in ('owner','admin'))
         or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2') $$;

create function private.require(p_org uuid, p text) returns void language plpgsql security definer set search_path = '' as $$
begin
  -- lock the organisation so concurrent role changes cannot remove the last owner
  perform 1 from public.organisations where id = p_org for update;
  if p_org is null or not exists (select 1 from private.orgs_with(p) x where x = p_org) then
    raise exception 'not authorised' using errcode = '42501';
  end if;
end $$;

create function private.my_rank(p_org uuid) returns int language sql stable security definer set search_path = '' as $$
  select r.rank from public.memberships m join public.roles r on r.key = m.role_key
  where m.organisation_id = p_org and m.user_id = (select auth.uid()) and m.status = 'active' $$;

create function private.audit(p_org uuid, p_action text, p_target text, p_details jsonb default '{}') returns void language sql security definer set search_path = '' as $$
  insert into public.audit_logs (organisation_id, actor_id, action, target_id, details)
  values (p_org, (select auth.uid()), p_action, p_target, p_details) $$;

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.organisations for each row execute function private.touch();
create trigger touch before update on public.profiles for each row execute function private.touch();
create trigger touch before update on public.memberships for each row execute function private.touch();

create function private.audit_organisation() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.audit(new.id, 'organisation.updated', new.id::text,
    jsonb_build_object('before', to_jsonb(old) - 'updated_at', 'after', to_jsonb(new) - 'updated_at'));
  return new;
end $$;
create trigger audit after update of name, currency, timezone, require_mfa on public.organisations for each row execute function private.audit_organisation();

create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();

-- actions
create function public.create_organisation(p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  if not exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then
    raise exception 'verified account required' using errcode = '42501';
  end if;
  insert into public.organisations (name) values (btrim(p_name)) returning id into v_org;
  insert into public.memberships (organisation_id, user_id, role_key) values (v_org, auth.uid(), 'owner');
  perform private.audit(v_org, 'organisation.created', v_org::text);
  return v_org;
end $$;

create function public.create_invitation(p_org uuid, p_email text, p_role text) returns text language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(32), 'hex'); v_id uuid; v_rank int;
begin
  perform private.require(p_org, 'members.manage');
  select rank into v_rank from public.roles where key = p_role;
  if v_rank is null or v_rank > private.my_rank(p_org) then
    raise exception 'cannot grant that role' using errcode = '42501';
  end if;
  update public.invitations set revoked_at = now()
    where organisation_id = p_org and email = lower(btrim(p_email)) and accepted_at is null and revoked_at is null;
  insert into public.invitations (organisation_id, email, role_key, token_hash, invited_by)
    values (p_org, lower(btrim(p_email)), p_role, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid())
    returning id into v_id;
  perform private.audit(p_org, 'member.invited', v_id::text, jsonb_build_object('role', p_role));
  return v_token;
end $$;

create function public.revoke_invitation(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v public.invitations;
begin
  select * into v from public.invitations where id = p_id;
  perform private.require(v.organisation_id, 'members.manage');
  if (select rank from public.roles where key = v.role_key) > private.my_rank(v.organisation_id) then
    raise exception 'not authorised' using errcode = '42501';
  end if;
  update public.invitations set revoked_at = now() where id = p_id and accepted_at is null;
  perform private.audit(v.organisation_id, 'invitation.revoked', p_id::text);
end $$;

create function public.accept_invitation(p_token text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v public.invitations; v_email text;
begin
  select lower(email) into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  select * into v from public.invitations
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if v_email is null or v.id is null or v.email <> v_email or v.accepted_at is not null
     or v.revoked_at is not null or v.expires_at < now() then
    raise exception 'invitation is not valid' using errcode = '42501';
  end if;
  insert into public.memberships as m (organisation_id, user_id, role_key)
    values (v.organisation_id, auth.uid(), v.role_key)
    on conflict (organisation_id, user_id) do update set role_key = excluded.role_key, status = 'active'
    where m.status = 'deactivated';
  update public.invitations set accepted_at = now() where id = v.id;
  perform private.audit(v.organisation_id, 'invitation.accepted', v.id::text);
  return v.organisation_id;
end $$;

create function public.update_member(p_org uuid, p_user uuid, p_role text, p_status text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.memberships; v_new int; v_mine int;
begin
  perform private.require(p_org, 'members.manage');
  v_mine := private.my_rank(p_org);
  select * into v from public.memberships where organisation_id = p_org and user_id = p_user;
  select rank into v_new from public.roles where key = p_role;
  if v.user_id is null or v_new is null or v_new > v_mine
     or (select rank from public.roles where key = v.role_key) > v_mine then
    raise exception 'not authorised' using errcode = '42501';
  end if;
  if v.role_key = 'owner' and v.status = 'active' and (p_role <> 'owner' or p_status <> 'active')
     and (select count(*) from public.memberships where organisation_id = p_org and role_key = 'owner' and status = 'active') = 1 then
    raise exception 'an organisation must keep an owner' using errcode = '23514';
  end if;
  update public.memberships set role_key = p_role, status = p_status where organisation_id = p_org and user_id = p_user;
  -- open invitations from someone who loses access are withdrawn
  if p_status <> 'active' or v_new < 40 then
    update public.invitations set revoked_at = now()
      where organisation_id = p_org and invited_by = p_user and accepted_at is null and revoked_at is null;
  end if;
  perform private.audit(p_org, 'member.updated', p_user::text, jsonb_build_object('role', p_role, 'status', p_status));
end $$;

create function public.set_require_mfa(p_org uuid, p_required boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require(p_org, 'security.manage');
  update public.organisations set require_mfa = p_required where id = p_org;
end $$;

-- access
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema private from public;
revoke execute on all functions in schema public from public, anon;
grant execute on function private.orgs_mine(), private.orgs_with(text) to authenticated;
grant execute on function public.create_organisation(text), public.create_invitation(uuid,text,text), public.revoke_invitation(uuid), public.accept_invitation(text), public.update_member(uuid,uuid,text,text), public.set_require_mfa(uuid,boolean) to authenticated;
grant select on public.roles, public.permissions, public.role_permissions, public.organisations, public.profiles, public.memberships, public.audit_logs to authenticated;
grant update (name, currency, timezone) on public.organisations to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select (id, organisation_id, email, role_key, invited_by, expires_at, accepted_at, revoked_at, created_at) on public.invitations to authenticated;

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.organisations enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.audit_logs enable row level security;

create policy read_all on public.roles for select to authenticated using (true);
create policy read_all on public.permissions for select to authenticated using (true);
create policy read_all on public.role_permissions for select to authenticated using (true);
create policy member_read on public.organisations for select to authenticated using (id in (select private.orgs_mine()));
create policy permitted_update on public.organisations for update to authenticated
  using (id in (select private.orgs_with('organisation.update')))
  with check (id in (select private.orgs_with('organisation.update')));
create policy read_self_or_colleague on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (select 1 from public.memberships m
    where m.user_id = profiles.id and m.organisation_id in (select private.orgs_with('members.view'))));
create policy update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy read_own_or_org on public.memberships for select to authenticated using (
  user_id = (select auth.uid()) or organisation_id in (select private.orgs_with('members.view')));
create policy managers_read on public.invitations for select to authenticated using (organisation_id in (select private.orgs_with('members.manage')));
create policy permitted_read on public.audit_logs for select to authenticated using (organisation_id in (select private.orgs_with('audit.view')));
