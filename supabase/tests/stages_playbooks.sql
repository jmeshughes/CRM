-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; org_b uuid; mine uuid; boss uuid; pb uuid; s uuid; s2 uuid; ids uuid[]; n int; d date; t text; r text := ''; fails int := 0;
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
    (a,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','a@example.test',now()),
    (e,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','e@example.test',now()),
    (b,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','b@example.test',now());
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  org_b := public.create_organisation('Test B');
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  org_a := public.create_organisation('Test A');
  reset role;
  insert into public.memberships (organisation_id, user_id, role_key) values (org_a, e, 'sales_employee');
  set local role authenticated;
  boss := public.create_lead(org_a,'Boss','Lead','','','',500,'',a);
  perform public.save_stage(org_a, null, 'Site visit', 60, '🏠', 'mint');
  select id into s from public.pipeline_stages where organisation_id = org_a and name = 'Site visit';
  select count(*) into n from public.pipeline_stages x where x.organisation_id = org_a and x.kind <> 'open' and x.position > (select position from public.pipeline_stages where id = s);
  if n <> 2 then fails := fails+1; r := r || ' [new stage not before won]'; end if;
  select array_agg(id order by position desc) into ids from public.pipeline_stages where organisation_id = org_a and kind = 'open';
  perform public.reorder_stages(org_a, ids);
  select position into n from public.pipeline_stages where id = s;
  if n <> 1 then fails := fails+1; r := r || ' [reorder '||n||']'; end if;
  s2 := ids[2];
  update public.opportunities set stage_id = s where id = boss;
  perform public.delete_stage(s, s2);
  select count(*) into n from public.opportunities where id = boss and stage_id = s2;
  if n <> 1 then fails := fails+1; r := r || ' [lead not moved]'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);
  begin perform public.save_stage(org_a, null, 'x', 1, '', ''); fails := fails+1; r := r || ' [salesperson added a stage]'; exception when others then null; end;
  insert into public.playbooks (organisation_id, name, steps) values (org_a, 'Chase', '[{"day":0,"method":"email","what":"a"},{"day":3,"method":"call","what":"b"},{"day":4,"method":"email","what":"c"}]') returning id into pb;
  begin insert into public.playbooks (organisation_id, name, steps) values (org_a, 'Bad', '[{"day":-1,"method":"email","what":"a"}]'); fails := fails+1; r := r || ' [bad step]'; exception when others then null; end;
  perform public.start_playbook(mine, pb);
  begin perform public.start_playbook(boss, pb); fails := fails+1; r := r || ' [started on boss lead]'; exception when others then null; end;
  perform public.log_outcome(mine,'email','sent','','call',current_date + 30,'none');
  set constraints all immediate; set constraints all deferred;
  select next_follow_up - current_date, follow_up_method into n, t from public.opportunities where id = mine;
  if n not between 2 and 4 or t <> 'call' then fails := fails+1; r := r || ' [step 2 '||n||t||']'; end if;
  perform public.log_outcome(mine,'call','spoke','','call',current_date + 9,'none');
  set constraints all immediate; set constraints all deferred;
  select count(*) into n from public.lead_playbooks where opportunity_id = mine;
  if n <> 0 then fails := fails+1; r := r || ' [reply did not stop it]'; end if;
  select next_follow_up - current_date into n from public.opportunities where id = mine;
  if n not between 8 and 10 then fails := fails+1; r := r || ' [own date lost]'; end if;
  perform public.start_playbook(mine, pb);
  perform public.log_outcome(mine,'call','spoke','',null,null,'won');
  set constraints all immediate; set constraints all deferred;
  select count(*) into n from public.lead_playbooks;
  if n <> 0 then fails := fails+1; r := r || ' [won did not stop it]'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  select (select count(*) from public.playbooks) into n;
  if n <> 0 then fails := fails+1; r := r || ' [playbooks across]'; end if;
  begin perform public.save_stage(org_a, null, 'x', 1, '', ''); fails := fails+1; r := r || ' [stage across]'; exception when others then null; end;
  begin perform public.save_stage(org_b, s2, 'x', 1, '', ''); fails := fails+1; r := r || ' [renamed across]'; exception when others then null; end;
  begin perform public.delete_stage(s2, ids[3]); fails := fails+1; r := r || ' [deleted across]'; exception when others then null; end;
  begin perform public.start_playbook(mine, pb); fails := fails+1; r := r || ' [start across]'; exception when others then null; end;
  begin perform public.stop_playbook(mine); fails := fails+1; r := r || ' [stop across]'; exception when others then null; end;
  set local role anon;
  begin perform public.reorder_stages(org_a, ids); fails := fails+1; r := r || ' [anonymous reorder]'; exception when others then null; end;
  begin select count(*) into n from public.playbooks; fails := fails+1; r := r || ' [anonymous playbooks]'; exception when others then null; end;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
