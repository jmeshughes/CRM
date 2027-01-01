-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; org_b uuid; mine uuid; dupe uuid; boss uuid; tpl uuid; lost uuid; n int; t text; r text := ''; fails int := 0;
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
  boss := public.create_lead(org_a,'Boss','Lead','boss@example.test','','',500,'',a);
  insert into public.email_templates (organisation_id, name, body) values (org_a,'Boss one','Hi') returning id into tpl;

  -- the salesperson
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  mine := public.create_lead(org_a,'Emp','Lead','emp@example.test','','',900,'',e);
  dupe := public.create_lead(org_a,'Emp','Again','other@example.test','','',100,'',e);
  perform public.update_contact(mine,'New','Name','New@Example.test','01632 960000','Acme');
  select first_name || email into t from public.contacts c join public.opportunities o on o.contact_id = c.id where o.id = mine;
  if t <> 'Newnew@example.test' then fails := fails+1; r := r || ' [contact not updated]'; end if;
  begin perform public.update_contact(boss,'x','','','',''); fails := fails+1; r := r || ' [edited boss contact]'; exception when others then null; end;
  begin perform public.merge_leads(mine, boss); fails := fails+1; r := r || ' [merged boss lead]'; exception when others then null; end;
  perform public.merge_leads(mine, dupe);
  select count(*) into n from public.activities where opportunity_id = dupe;
  if n <> 0 then fails := fails+1; r := r || ' [history not moved]'; end if;
  select count(*) into n from public.opportunities where id = dupe and archived_at is not null and merged_into = mine;
  if n <> 1 then fails := fails+1; r := r || ' [not archived]'; end if;
  insert into public.email_templates (organisation_id, name, body) values (org_a,'Mine','Hello');
  update public.email_templates set body = 'x' where id = tpl; get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [edited boss template]'; end if;
  select id into lost from public.pipeline_stages where organisation_id = org_a and kind = 'lost';
  update public.opportunities set lost_reason = 'Price' where id = mine;
  select lost_reason into t from public.opportunities where id = mine;
  if t is not null then fails := fails+1; r := r || ' [reason on open lead]'; end if;
  update public.opportunities set stage_id = lost, lost_reason = 'Price' where id = mine;
  select lost_reason into t from public.opportunities where id = mine;
  if t is distinct from 'Price' then fails := fails+1; r := r || ' [reason not kept]'; end if;

  -- reassigning the kept lead takes the merged one with it
  perform set_config('request.jwt.claims', json_build_object('sub',a,'aal','aal2','role','authenticated')::text, true);
  update public.opportunities set owner_id = a where id = mine;
  select count(*) into n from public.opportunities where id = dupe and owner_id = a;
  if n <> 1 then fails := fails+1; r := r || ' [merged owner]'; end if;

  -- another business
  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  select count(*) into n from public.email_templates;
  if n <> 0 then fails := fails+1; r := r || ' [templates across]'; end if;
  begin perform public.update_contact(mine,'x','','','',''); fails := fails+1; r := r || ' [contact across]'; exception when others then null; end;
  begin perform public.merge_leads(mine, boss); fails := fails+1; r := r || ' [merge across]'; exception when others then null; end;
  begin insert into public.email_templates (organisation_id, name, body) values (org_a,'x','x'); fails := fails+1; r := r || ' [template across]'; exception when others then null; end;
  set local role anon;
  begin perform public.merge_leads(mine, boss); fails := fails+1; r := r || ' [anonymous merge]'; exception when others then null; end;
  begin select count(*) into n from public.email_templates; fails := fails+1; r := r || ' [anonymous templates]'; exception when others then null; end;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
