-- Run against a test project; everything is rolled back by the final exception.
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); org_a uuid; org_b uuid; s uuid; s2 uuid; sb uuid; t uuid; v uuid; r text := ''; fails int := 0;
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
    (a,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','a@example.test',now()),
    (b,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','b@example.test',now());
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  org_b := public.create_organisation('Test B');
  select id into sb from public.pipeline_stages where organisation_id = org_b and position = 1;
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  org_a := public.create_organisation('Test A');
  select id into s from public.pipeline_stages where organisation_id = org_a and position = 2;
  select id into s2 from public.pipeline_stages where organisation_id = org_a and position = 1;
  insert into public.email_templates (organisation_id, name, body, use_when, stage_id) values (org_a,'x','y','stage',s) returning id into t;
  begin insert into public.email_templates (organisation_id, name, body, use_when, stage_id) values (org_a,'x','y','stage',sb); fails := fails+1; r := r || ' [stage from another business]'; exception when others then null; end;
  perform public.delete_stage(s, s2);
  select stage_id into v from public.email_templates where id = t;
  if v is not null then fails := fails+1; r := r || ' [stage not cleared]'; end if;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
