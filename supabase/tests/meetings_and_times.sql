-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; mine uuid; theirs uuid; n int; r text := ''; fails int := 0;
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
    (a,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','a@example.test',now()),
    (e,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','e@example.test',now()),
    (b,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','b@example.test',now());
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  perform public.create_organisation('Test B');
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  org_a := public.create_organisation('Test A');
  reset role;
  insert into public.memberships (organisation_id, user_id, role_key) values (org_a, e, 'sales_employee');
  set local role authenticated;
  theirs := public.create_lead(org_a,'Owner','Lead','','','',5000,'',a);
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);

  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  perform public.log_outcome(mine,'meeting','spoke','','meeting',current_date + 2,'none','10:30');
  select count(*) into n from public.opportunities where id = mine and follow_up_method = 'meeting' and next_follow_up_time = '10:30';
  if n <> 1 then fails := fails+1; r := r || ' [meeting time not saved]'; end if;
  update public.opportunities set next_follow_up = null where id = mine;
  select count(*) into n from public.opportunities where id = mine and next_follow_up_time is null;
  if n <> 1 then fails := fails+1; r := r || ' [time kept without a date]'; end if;
  update public.opportunities set next_follow_up = current_date, next_follow_up_time = '09:00' where id = theirs;
  get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [rescheduled colleague lead]'; end if;

  -- another business
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  begin perform public.log_outcome(mine,'meeting','spoke','','meeting',current_date,'none','11:00'); fails := fails+1; r := r || ' [logged across businesses]'; exception when others then null; end;
  update public.opportunities set next_follow_up_time = '12:00' where id = mine;
  get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [time changed across businesses]'; end if;

  set local role anon;
  begin perform public.log_outcome(mine,'call','spoke','',null,null,'none',null); fails := fails+1; r := r || ' [anonymous logged]'; exception when others then null; end;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
