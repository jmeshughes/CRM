-- Meetings as a way to follow up, and an optional time for the next follow-up (for the calendar).
alter table public.opportunities drop constraint opportunities_follow_up_method_check;
alter table public.opportunities add constraint opportunities_follow_up_method_check check (follow_up_method in ('call','email','meeting'));
alter table public.opportunities add column next_follow_up_time time;
grant update (next_follow_up_time) on public.opportunities to authenticated;

-- a time without a date means nothing
create function private.tidy_follow_up() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.next_follow_up is null then new.next_follow_up_time := null; end if;
  return new;
end $$;
create trigger tidy_follow_up before insert or update on public.opportunities for each row execute function private.tidy_follow_up();
revoke execute on function private.tidy_follow_up() from public;

-- same function as before, plus the time
drop function public.log_outcome(uuid,text,text,text,text,date,text);
create function public.log_outcome(p_lead uuid, p_channel text, p_outcome text, p_note text, p_method text, p_follow_up date, p_move text, p_time time default null)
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
    next_follow_up_time = case when p_move = 'won' then null else p_time end,
    stage_id = coalesce(v_stage, stage_id) where id = p_lead;
  if not found then raise exception 'not authorised' using errcode = '42501'; end if;
end $$;
revoke execute on function public.log_outcome(uuid,text,text,text,text,date,text,time) from public, anon;
grant execute on function public.log_outcome(uuid,text,text,text,text,date,text,time) to authenticated;
