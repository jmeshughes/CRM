-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; org_b uuid; mine uuid; act bigint; ch uuid; n int; r text := ''; fails int := 0;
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
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);
  insert into public.challenges (organisation_id, title, metric, goal, prize, starts, ends) values (org_a,'Big week','won',3,'Pizza',current_date - 1,current_date + 5) returning id into ch;

  -- the salesperson
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  perform public.log_outcome(mine,'call','spoke','',null,null,'won');
  select activity_id into act from public.team_wins(org_a) where outcome = 'won';
  perform public.toggle_cheer(act,'🔥'); perform public.toggle_cheer(act,'👏'); perform public.add_comment(act,'Nice');
  select jsonb_array_length(reactions) + jsonb_array_length(comments) into n from public.team_wins(org_a) where activity_id = act;
  if n <> 3 then fails := fails+1; r := r || ' [reactions or comment missing]'; end if;
  begin perform public.toggle_cheer(act,'x'); fails := fails+1; r := r || ' [any emoji allowed]'; exception when others then null; end;
  select done into n from public.challenge_progress(org_a) where id = ch;
  if n <> 1 then fails := fails+1; r := r || ' [challenge not counted]'; end if;
  begin insert into public.challenges (organisation_id, title, metric, goal, starts, ends) values (org_a,'x','won',1,current_date,current_date); fails := fails+1; r := r || ' [salesperson set a challenge]'; exception when others then null; end;
  delete from public.challenges where id = ch; get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [salesperson deleted a challenge]'; end if;
  perform public.start_duel(org_a, a); perform public.start_duel(org_a, a);
  select count(*) into n from public.duels_today(org_a);
  if n <> 1 then fails := fails+1; r := r || ' [duel count]'; end if;
  begin perform public.start_duel(org_a, b); fails := fails+1; r := r || ' [duel with outsider]'; exception when others then null; end;
  insert into public.targets (organisation_id, amount) values (org_a, 5000);
  begin insert into public.targets (organisation_id, user_id, amount) values (org_a, a, 1); fails := fails+1; r := r || ' [set a colleague target]'; exception when others then null; end;
  select public.my_points(org_a) into n;
  if n <> 50 then fails := fails+1; r := r || ' [points '||n||']'; end if;

  -- another business sees and changes nothing
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  select (select count(*) from public.win_comments) + (select count(*) from public.challenges) + (select count(*) from public.duels) + (select count(*) from public.targets) into n;
  if n <> 0 then fails := fails+1; r := r || ' [read across businesses]'; end if;
  begin perform public.team_wins(org_a); select count(*) into n from public.team_wins(org_a); if n <> 0 then fails := fails+1; r := r || ' [wins across]'; end if; exception when others then null; end;
  begin perform public.add_comment(act,'x'); fails := fails+1; r := r || ' [comment across]'; exception when others then null; end;
  begin perform public.toggle_cheer(act,'👏'); fails := fails+1; r := r || ' [react across]'; exception when others then null; end;
  begin perform public.challenge_progress(org_a); fails := fails+1; r := r || ' [progress across]'; exception when others then null; end;
  begin perform public.duels_today(org_a); fails := fails+1; r := r || ' [duels across]'; exception when others then null; end;
  begin perform public.start_duel(org_a, e); fails := fails+1; r := r || ' [duel across]'; exception when others then null; end;
  begin perform public.my_points(org_a); fails := fails+1; r := r || ' [points across]'; exception when others then null; end;
  begin insert into public.challenges (organisation_id, title, metric, goal, starts, ends) values (org_a,'x','won',1,current_date,current_date); fails := fails+1; r := r || ' [challenge across]'; exception when others then null; end;
  begin insert into public.targets (organisation_id, amount) values (org_a, 1); fails := fails+1; r := r || ' [target across]'; exception when others then null; end;

  set local role anon;
  begin perform public.team_wins(org_a); fails := fails+1; r := r || ' [anonymous wins]'; exception when others then null; end;
  begin select count(*) into n from public.challenges; fails := fails+1; r := r || ' [anonymous challenges]'; exception when others then null; end;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
