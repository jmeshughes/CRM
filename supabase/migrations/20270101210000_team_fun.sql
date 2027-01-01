-- Reactions and comments on wins, team challenges, head-to-head, monthly money targets and levels.

-- cheers become reactions
alter table public.cheers add column emoji text not null default '👏' check (emoji in ('👏','🔥','🍾'));
alter table public.cheers drop constraint cheers_pkey, add primary key (activity_id, user_id, emoji);

create table public.win_comments (
  organisation_id uuid not null,
  id bigint generated always as identity primary key,
  activity_id bigint not null,
  user_id uuid not null,
  body text not null check (char_length(btrim(body)) between 1 and 200),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, activity_id) references public.activities (organisation_id, id) on delete cascade,
  foreign key (organisation_id, user_id) references public.memberships (organisation_id, user_id));
create index on public.win_comments (organisation_id, activity_id);

create table public.challenges (
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  metric text not null check (metric in ('conversations','meetings','moved','won')),
  goal int not null check (goal between 1 and 100000),
  prize text not null default '' check (char_length(prize) <= 120),
  starts date not null,
  ends date not null check (ends >= starts),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, created_by) references public.memberships (organisation_id, user_id));
create index on public.challenges (organisation_id, ends);

create table public.duels (
  organisation_id uuid not null,
  id uuid primary key default gen_random_uuid(),
  challenger uuid not null,
  opponent uuid not null check (opponent <> challenger),
  day date not null,
  created_at timestamptz not null default now(),
  unique (organisation_id, challenger, opponent, day),
  foreign key (organisation_id, challenger) references public.memberships (organisation_id, user_id),
  foreign key (organisation_id, opponent) references public.memberships (organisation_id, user_id));

create table public.targets (
  organisation_id uuid not null,
  user_id uuid not null default auth.uid(),
  amount numeric(12,2) not null check (amount > 0),
  primary key (organisation_id, user_id),
  foreign key (organisation_id, user_id) references public.memberships (organisation_id, user_id));

alter table public.win_comments enable row level security;
alter table public.challenges enable row level security;
alter table public.duels enable row level security;
alter table public.targets enable row level security;
revoke all on public.win_comments, public.challenges, public.duels, public.targets from anon, authenticated;

grant select, delete on public.win_comments to authenticated;
create policy read on public.win_comments for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy remove_own on public.win_comments for delete to authenticated using (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')));

grant select, insert, delete on public.challenges to authenticated;
create policy read on public.challenges for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.challenges for insert to authenticated with check (
  created_by = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.assign')));
create policy remove on public.challenges for delete to authenticated using (organisation_id in (select private.orgs_with('leads.assign')));

grant select, delete on public.duels to authenticated;
create policy read on public.duels for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy remove_mine on public.duels for delete to authenticated using (
  (select auth.uid()) in (challenger, opponent) and organisation_id in (select private.orgs_with('leads.view_own')));

-- your own target; managers can see everyone's
grant select, insert, update, delete on public.targets to authenticated;
create policy read on public.targets for select to authenticated using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own'))));
create policy own_insert on public.targets for insert to authenticated with check (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')));
create policy own_update on public.targets for update to authenticated
  using (user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')))
  with check (user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')));
create policy own_delete on public.targets for delete to authenticated using (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')));

drop function public.toggle_cheer(bigint);
create function public.toggle_cheer(p_activity bigint, p_emoji text default '👏') returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select organisation_id into v_org from public.activities where id = p_activity and outcome in ('won','advanced');
  if v_org is null or not private.in_orgs(v_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  delete from public.cheers where activity_id = p_activity and user_id = auth.uid() and emoji = p_emoji;
  if not found then insert into public.cheers (organisation_id, activity_id, user_id, emoji) values (v_org, p_activity, auth.uid(), p_emoji); end if;
end $$;

create function public.add_comment(p_activity bigint, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select organisation_id into v_org from public.activities where id = p_activity and outcome in ('won','advanced');
  if v_org is null or not private.in_orgs(v_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  insert into public.win_comments (organisation_id, activity_id, user_id, body) values (v_org, p_activity, auth.uid(), btrim(p_body));
end $$;

drop function public.team_wins(uuid);
create function public.team_wins(p_org uuid)
returns table (activity_id bigint, who text, outcome text, value numeric, created_at timestamptz, reactions jsonb, comments jsonb)
language sql stable security definer set search_path = '' as $$
  select a.id, coalesce(nullif(p.full_name, ''), 'A colleague'), a.outcome, o.value, a.created_at,
    coalesce((select jsonb_agg(jsonb_build_object('emoji', x.emoji, 'count', x.n, 'mine', x.mine)) from
      (select c.emoji, count(*) as n, bool_or(c.user_id = (select auth.uid())) as mine from public.cheers c where c.activity_id = a.id group by c.emoji) x), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'who', coalesce(nullif(wp.full_name, ''), 'A colleague'), 'body', w.body, 'mine', w.user_id = (select auth.uid())) order by w.id)
      from public.win_comments w join public.profiles wp on wp.id = w.user_id where w.activity_id = a.id), '[]'::jsonb)
  from public.activities a
  join public.opportunities o on o.id = a.opportunity_id
  join public.profiles p on p.id = a.actor_id
  where a.organisation_id = p_org and a.outcome in ('won','advanced') and private.in_orgs(p_org, 'leads.view_own')
    and a.created_at > now() - interval '30 days'
  order by a.created_at desc limit 40 $$;

-- team totals only: no lead or client details leave these functions
create function public.challenge_progress(p_org uuid)
returns table (id uuid, title text, metric text, goal int, prize text, starts date, ends date, done int)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_tz text;
begin
  if not private.in_orgs(p_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  select o.timezone into v_tz from public.organisations o where o.id = p_org;
  return query
  select c.id, c.title, c.metric, c.goal, c.prize, c.starts, c.ends,
    (select count(*) from public.activities a
      where a.organisation_id = p_org and (a.created_at at time zone v_tz)::date between c.starts and c.ends
        and case c.metric
          when 'conversations' then a.outcome in ('spoke','sent')
          when 'meetings' then a.type = 'meeting' and a.outcome = 'spoke'
          when 'moved' then a.outcome in ('advanced','won')
          else a.outcome = 'won' end)::int
  from public.challenges c
  where c.organisation_id = p_org and c.ends >= (now() at time zone v_tz)::date - 3
  order by c.ends, c.created_at;
end $$;

create function public.start_duel(p_org uuid, p_opponent uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_day date;
begin
  if not private.in_orgs(p_org, 'leads.edit_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  if not exists (select 1 from public.memberships where organisation_id = p_org and user_id = p_opponent and status = 'active' and role_key <> 'read_only') then
    raise exception 'that person cannot be challenged' using errcode = '23514';
  end if;
  select (now() at time zone timezone)::date into v_day from public.organisations where id = p_org;
  -- one race per pair per day, whoever started it
  if exists (select 1 from public.duels where organisation_id = p_org and day = v_day
      and least(challenger, opponent) = least(auth.uid(), p_opponent) and greatest(challenger, opponent) = greatest(auth.uid(), p_opponent)) then return; end if;
  insert into public.duels (organisation_id, challenger, opponent, day) values (p_org, auth.uid(), p_opponent, v_day);
end $$;

create function public.duels_today(p_org uuid)
returns table (id uuid, them_name text, mine int, theirs int, i_started boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_tz text; v_day date;
begin
  if not private.in_orgs(p_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  select o.timezone into v_tz from public.organisations o where o.id = p_org;
  v_day := (now() at time zone v_tz)::date;
  return query
  with talks as (
    select a.actor_id, count(*)::int as n from public.activities a
    where a.organisation_id = p_org and a.outcome in ('spoke','sent') and (a.created_at at time zone v_tz)::date = v_day group by a.actor_id)
  select d.id, coalesce(nullif(p.full_name, ''), 'A colleague'),
    coalesce((select n from talks where actor_id = auth.uid()), 0),
    coalesce((select n from talks where actor_id = p.id), 0),
    d.challenger = auth.uid()
  from public.duels d
  join public.profiles p on p.id = case when d.challenger = auth.uid() then d.opponent else d.challenger end
  where d.organisation_id = p_org and d.day = v_day and auth.uid() in (d.challenger, d.opponent);
end $$;

-- all-time points, scored as on the screen: best result per lead per day, plus finished tasks
create function public.my_points(p_org uuid) returns int language plpgsql stable security definer set search_path = '' as $$
declare v_tz text; v_points int;
begin
  if not private.in_orgs(p_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  select timezone into v_tz from public.organisations where id = p_org;
  select coalesce(sum(best), 0) into v_points from (
    select max(case when a.outcome in ('won','advanced') then 50 when a.outcome in ('spoke','sent') then 10 else 0 end) as best
    from public.activities a where a.organisation_id = p_org and a.actor_id = auth.uid() and a.outcome is not null
    group by a.opportunity_id, (a.created_at at time zone v_tz)::date) days;
  return v_points + 10 * (select count(*) from public.tasks where organisation_id = p_org and assignee_id = auth.uid() and completed_at is not null)::int;
end $$;

revoke execute on function public.toggle_cheer(bigint,text), public.add_comment(bigint,text), public.team_wins(uuid),
  public.challenge_progress(uuid), public.start_duel(uuid,uuid), public.duels_today(uuid), public.my_points(uuid) from public, anon;
grant execute on function public.toggle_cheer(bigint,text), public.add_comment(bigint,text), public.team_wins(uuid),
  public.challenge_progress(uuid), public.start_duel(uuid,uuid), public.duels_today(uuid), public.my_points(uuid) to authenticated;
