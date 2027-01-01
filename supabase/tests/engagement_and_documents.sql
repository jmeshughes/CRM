-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; org_b uuid; mine uuid; theirs uuid; act bigint; n int; r text := ''; fails int := 0;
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
  theirs := public.create_lead(org_a,'Owner','Lead','','','',5000,'',a);
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);

  -- the salesperson
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  perform public.log_outcome(mine,'call','spoke','','email',current_date + 3,'next');
  select count(*) into n from public.opportunities where id = mine and last_contact_type = 'call' and follow_up_method = 'email' and next_follow_up = current_date + 3;
  if n <> 1 then fails := fails+1; r := r || ' [own outcome not saved]'; end if;
  select count(*) into n from public.activities where opportunity_id = mine and outcome = 'advanced';
  if n <> 1 then fails := fails+1; r := r || ' [advance not recorded]'; end if;
  begin perform public.log_outcome(theirs,'call','spoke','',null,null,'won'); fails := fails+1; r := r || ' [logged on colleague lead]'; exception when others then null; end;
  begin insert into public.activities (organisation_id, opportunity_id, type, body, outcome) values (org_a, mine, 'call', 'x', 'won'); fails := fails+1; r := r || ' [faked a win]'; exception when others then null; end;
  insert into public.documents (organisation_id, opportunity_id, name, path, size) values (org_a, mine, 'ok.pdf', org_a||'/'||mine||'/ok.pdf', 10);
  begin insert into public.documents (organisation_id, opportunity_id, name, path, size) values (org_a, theirs, 'x.pdf', org_a||'/'||theirs||'/x.pdf', 10); fails := fails+1; r := r || ' [document on colleague lead]'; exception when others then null; end;
  begin insert into public.documents (organisation_id, opportunity_id, name, path, size) values (org_a, mine, 'x.pdf', org_a||'/'||theirs||'/y.pdf', 10); fails := fails+1; r := r || ' [path for another lead]'; exception when others then null; end;
  insert into storage.objects (bucket_id, name) values ('documents', org_a||'/'||mine||'/ok.pdf');
  begin insert into storage.objects (bucket_id, name) values ('documents', org_a||'/'||theirs||'/x.pdf'); fails := fails+1; r := r || ' [file on colleague lead]'; exception when others then null; end;

  -- the owner wins a deal; the salesperson sees it without the client, and can cheer
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  perform public.log_outcome(theirs,'email','sent','',null,null,'won');
  insert into storage.objects (bucket_id, name) values ('documents', org_a||'/'||theirs||'/secret.pdf');
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  select activity_id into act from public.team_wins(org_a) where outcome = 'won' and value = 5000;
  if act is null then fails := fails+1; r := r || ' [team win missing]'; end if;
  perform public.toggle_cheer(act);
  select count(*) into n from public.cheers; if n <> 1 then fails := fails+1; r := r || ' [cheer missing]'; end if;
  select count(*) into n from storage.objects where bucket_id = 'documents'; if n <> 1 then fails := fails+1; r := r || ' [sees colleague file]'; end if;

  -- another business
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  select count(*) into n from public.team_wins(org_a); if n <> 0 then fails := fails+1; r := r || ' [B sees wins]'; end if;
  select count(*) into n from public.cheers; if n <> 0 then fails := fails+1; r := r || ' [B sees cheers]'; end if;
  select count(*) into n from public.documents; if n <> 0 then fails := fails+1; r := r || ' [B sees documents]'; end if;
  select count(*) into n from storage.objects where bucket_id = 'documents'; if n <> 0 then fails := fails+1; r := r || ' [B sees files]'; end if;
  begin perform public.toggle_cheer(act); fails := fails+1; r := r || ' [B cheered]'; exception when others then null; end;
  begin perform public.log_outcome(mine,'call','spoke','',null,null,'none'); fails := fails+1; r := r || ' [B logged]'; exception when others then null; end;
  begin insert into storage.objects (bucket_id, name) values ('documents', org_a||'/'||mine||'/evil.pdf'); fails := fails+1; r := r || ' [B uploaded]'; exception when others then null; end;
  begin insert into public.documents (organisation_id, opportunity_id, name, path, size) values (org_a, mine, 'evil', org_a||'/'||mine||'/evil', 1); fails := fails+1; r := r || ' [B added document]'; exception when others then null; end;

  set local role anon;
  begin perform public.team_wins(org_a); fails := fails+1; r := r || ' [anon wins]'; exception when others then null; end;
  raise exception 'RESULT failures=% of 19 checks %', fails, r;
end $$;
