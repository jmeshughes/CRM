-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid(); ro uuid := gen_random_uuid();
  org_a uuid; org_b uuid; form_a uuid; gen_tok text; pers_tok text; emp_tok text; mine uuid; theirs uuid; n int; j jsonb; r text := ''; fails int := 0;
  fields jsonb := '[{"id":"q1","label":"Job","type":"choice","required":true,"options":["Kitchen","Bathroom"]}]';
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
    select x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x || '@example.test', now() from unnest(array[a,e,b,ro]) x;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  org_b := public.create_organisation('Test B');
  select count(*) into n from public.leaderboard(org_b); if n <> 0 then fails := fails+1; r := r || ' [board for one person]'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  org_a := public.create_organisation('Test A');
  reset role;
  insert into public.memberships (organisation_id, user_id, role_key) values (org_a, e, 'sales_employee'), (org_a, ro, 'read_only');
  set local role authenticated;
  theirs := public.create_lead(org_a,'Owner','Lead','o@example.test','','',5000,'',a);
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);
  insert into public.forms (organisation_id, name, fields) values (org_a, 'Enquiry', fields) returning id into form_a;
  insert into public.form_links (organisation_id, form_id) values (org_a, form_a) returning token into gen_tok;

  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  select count(*) into n from public.form_links; if n <> 0 then fails := fails+1; r := r || ' [sees owner link]'; end if;
  insert into public.form_links (organisation_id, form_id) values (org_a, form_a) returning token into emp_tok;
  insert into public.form_links (organisation_id, form_id, opportunity_id) values (org_a, form_a, mine) returning token into pers_tok;
  begin insert into public.form_links (organisation_id, form_id, opportunity_id) values (org_a, form_a, theirs); fails := fails+1; r := r || ' [link on colleague lead]'; exception when others then null; end;
  begin insert into public.form_submissions (organisation_id, form_id, link_id, opportunity_id, answers, consent) select org_a, form_a, id, mine, '[]', 'x' from public.form_links limit 1; fails := fails+1; r := r || ' [faked a reply]'; exception when others then null; end;

  perform set_config('request.jwt.claims', json_build_object('sub',ro,'aal','aal1','role','authenticated')::text, true);
  begin insert into public.forms (organisation_id, name) values (org_a, 'no'); fails := fails+1; r := r || ' [read only made form]'; exception when others then null; end;

  -- a visitor with no account
  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  j := public.get_form(gen_tok); if j ->> 'business' <> 'Test A' then fails := fails+1; r := r || ' [form not shown]'; end if;
  if public.get_form('wrong') is not null then fails := fails+1; r := r || ' [bad token shows]'; end if;
  begin select count(*) into n from public.forms; fails := fails+1; r := r || ' [anon read forms]'; exception when others then null; end;
  begin select count(*) into n from public.opportunities; if n <> 0 then fails := fails+1; r := r || ' [anon read leads]'; end if; exception when others then null; end;
  begin perform public.submit_form(gen_tok, '{"first_name":"V","email":"v@example.test","q1":"Kitchen"}', false); fails := fails+1; r := r || ' [no consent]'; exception when others then null; end;
  begin perform public.submit_form(gen_tok, '{"first_name":"V","q1":"Kitchen"}', true); fails := fails+1; r := r || ' [no contact]'; exception when others then null; end;
  begin perform public.submit_form(gen_tok, '{"first_name":"V","email":"v@example.test","q1":"Roof"}', true); fails := fails+1; r := r || ' [bad choice]'; exception when others then null; end;
  perform public.submit_form(gen_tok, '{"first_name":"Bot","email":"b@example.test","q1":"Kitchen"}', true, 'spam');
  perform public.submit_form(emp_tok, '{"first_name":"Visitor","email":"o@example.test","q1":"Kitchen"}', true);
  perform public.submit_form(pers_tok, '{"q1":"Bathroom","first_name":"Changed"}', true);
  begin perform public.submit_form(pers_tok, '{"q1":"Bathroom"}', true); fails := fails+1; r := r || ' [personal link reused]'; exception when others then null; end;

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  select count(*) into n from public.opportunities where owner_id = e; if n <> 2 then fails := fails+1; r := r || ' [wrong lead count ' || n || ']'; end if;
  -- the visitor used a colleague's client email: the existing contact must not be revealed
  select count(*) into n from public.contacts where first_name = 'Owner'; if n <> 0 then fails := fails+1; r := r || ' [revealed contact]'; end if;
  select count(*) into n from public.contacts where first_name = 'Changed'; if n <> 0 then fails := fails+1; r := r || ' [personal link changed contact]'; end if;
  select count(*) into n from public.form_submissions; if n <> 2 then fails := fails+1; r := r || ' [submissions ' || n || ']'; end if;
  perform public.log_outcome(mine,'call','spoke','',null,current_date + 3,'next');
  select count(*) into n from public.leaderboard(org_a); if n <> 2 then fails := fails+1; r := r || ' [board rows ' || n || ']'; end if;
  select points into n from public.leaderboard(org_a) where user_id = e; if n <> 50 then fails := fails+1; r := r || ' [points ' || n || ']'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  begin perform public.leaderboard(org_a); fails := fails+1; r := r || ' [B sees board]'; exception when others then null; end;
  select count(*) into n from public.forms; if n <> 0 then fails := fails+1; r := r || ' [B sees forms]'; end if;
  select count(*) into n from public.form_links; if n <> 0 then fails := fails+1; r := r || ' [B sees links]'; end if;
  select count(*) into n from public.form_submissions; if n <> 0 then fails := fails+1; r := r || ' [B sees replies]'; end if;
  begin insert into public.form_links (organisation_id, form_id) values (org_b, form_a); fails := fails+1; r := r || ' [B linked A form]'; exception when others then null; end;
  update public.forms set name = 'hacked' where id = form_a; get diagnostics n = row_count; if n <> 0 then fails := fails+1; r := r || ' [B edited form]'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  update public.forms set active = false where id = form_a;
  set local role anon;
  if public.get_form(gen_tok) is not null then fails := fails+1; r := r || ' [switched-off form shows]'; end if;
  begin perform public.leaderboard(org_a); fails := fails+1; r := r || ' [anon board]'; exception when others then null; end;
  raise exception 'RESULT failures=% %', fails, r;
end $$;
