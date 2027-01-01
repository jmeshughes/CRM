-- Weekly team leaderboard. Totals only: no lead or client details leave this function.
create function public.leaderboard(p_org uuid)
returns table (user_id uuid, name text, points int, conversations int, moved int, first_reply_seconds bigint, active_days date[])
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_tz text; v_week timestamptz;
begin
  if not private.in_orgs(p_org, 'leads.view_own') then raise exception 'not authorised' using errcode = '42501'; end if;
  if (select count(*) from public.memberships m where m.organisation_id = p_org and m.status = 'active' and m.role_key <> 'read_only') < 2 then return; end if;
  select o.timezone into v_tz from public.organisations o where o.id = p_org;
  v_week := date_trunc('week', now() at time zone v_tz) at time zone v_tz;
  return query
  with staff as (
    select m.user_id, coalesce(nullif(p.full_name, ''), 'A colleague') as name from public.memberships m join public.profiles p on p.id = m.user_id
    where m.organisation_id = p_org and m.status = 'active' and m.role_key <> 'read_only'),
  week as (
    select a.actor_id, a.opportunity_id, a.outcome, (a.created_at at time zone v_tz)::date as day from public.activities a
    where a.organisation_id = p_org and a.created_at >= v_week and a.outcome is not null),
  best as (
    select w.actor_id, max(case when w.outcome in ('won','advanced') then 50 when w.outcome in ('spoke','sent') then 10 else 0 end) as score
    from week w group by w.actor_id, w.opportunity_id, w.day)
  select s.user_id, s.name,
    coalesce((select sum(b.score) from best b where b.actor_id = s.user_id), 0)::int,
    (select count(*) from week w where w.actor_id = s.user_id and w.outcome in ('spoke','sent'))::int,
    (select count(distinct w.opportunity_id) from week w where w.actor_id = s.user_id and w.outcome in ('won','advanced'))::int,
    (select min(extract(epoch from f.first_at - o.created_at))::bigint from public.opportunities o
       cross join lateral (select min(a.created_at) as first_at from public.activities a
         where a.opportunity_id = o.id and a.actor_id = s.user_id and a.type in ('call','email','meeting')) f
       where o.organisation_id = p_org and o.owner_id = s.user_id and o.created_at > now() - interval '90 days' and f.first_at is not null),
    array(select (a.created_at at time zone v_tz)::date from public.activities a
            where a.organisation_id = p_org and a.actor_id = s.user_id and a.outcome is not null and a.created_at > now() - interval '90 days'
          union select (t.completed_at at time zone v_tz)::date from public.tasks t
            where t.organisation_id = p_org and t.assignee_id = s.user_id and t.completed_at > now() - interval '90 days')
  from staff s;
end $$;
revoke execute on function public.leaderboard(uuid) from public, anon;
grant execute on function public.leaderboard(uuid) to authenticated;
