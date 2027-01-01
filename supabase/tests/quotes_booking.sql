-- Isolation tests. Run against a test project; everything is rolled back by the final exception.
do $$
declare
  a uuid := gen_random_uuid(); e uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  org_a uuid; org_b uuid; mine uuid; boss uuid; q uuid; qt text; bt text; j jsonb; slot jsonb; n int; x numeric; r text := ''; fails int := 0;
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
  insert into public.products (organisation_id, name, price) values (org_a,'Website',1000);

  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  mine := public.create_lead(org_a,'Emp','Lead','','','',900,'',e);
  begin insert into public.products (organisation_id, name, price) values (org_a,'x',1); fails := fails+1; r := r || ' [salesperson set a price]'; exception when others then null; end;
  insert into public.quotes (organisation_id, opportunity_id, title, items, vat_rate) values (org_a, mine, 'Site', '[{"name":"Website","qty":2,"price":1000}]', 20) returning id, token into q, qt;
  select total into x from public.quotes where id = q;
  if x <> 2400 then fails := fails+1; r := r || ' [total '||x||']'; end if;
  begin update public.quotes set total = 1 where id = q; fails := fails+1; r := r || ' [total writable]'; exception when others then null; end;
  begin insert into public.quotes (organisation_id, opportunity_id, title, items) values (org_a, mine, 'x', '[{"name":"a","qty":-1,"price":1}]'); fails := fails+1; r := r || ' [negative line]'; exception when others then null; end;
  begin insert into public.quotes (organisation_id, opportunity_id, title, items) values (org_a, boss, 'x', '[{"name":"a","qty":1,"price":1}]'); fails := fails+1; r := r || ' [quote on boss lead]'; exception when others then null; end;
  begin update public.quotes set status = 'accepted' where id = q; fails := fails+1; r := r || ' [self accepted]'; exception when others then null; end;
  if public.get_quote(qt) is not null then fails := fails+1; r := r || ' [draft visible]'; end if;
  insert into public.booking_pages (organisation_id, days) values (org_a, '{1,2,3,4,5,6,7}') returning token into bt;
  update public.quotes set status = 'sent' where id = q;
  j := public.get_quote(qt);
  select count(*) into n from public.quotes where id = q and opened_at is not null;
  if n <> 0 then fails := fails+1; r := r || ' [team view counted as opened]'; end if;

  -- the client, with no account
  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin select count(*) into n from public.quotes; fails := fails+1; r := r || ' [anonymous table]'; exception when others then null; end;
  j := public.get_quote(qt);
  if (j ->> 'total')::numeric <> 2400 or j ? 'token' then fails := fails+1; r := r || ' [public quote]'; end if;
  if public.get_quote('nope') is not null then fails := fails+1; r := r || ' [bad token]'; end if;
  begin perform public.respond_quote(qt, true, 'Client', 1); fails := fails+1; r := r || ' [stale total]'; exception when others then null; end;
  perform public.respond_quote(qt, true, 'Client', 2400);
  begin perform public.respond_quote(qt, false, 'Client', 2400); fails := fails+1; r := r || ' [answered twice]'; exception when others then null; end;
  j := public.get_booking(bt);
  slot := j -> 'slots' -> 5;
  if slot is null then fails := fails+1; r := r || ' [no slots]'; end if;
  begin perform public.book_slot(bt, (slot->>'day')::date, (slot->>'at')::time, 'Cli','Ent','c@example.test','','', false); fails := fails+1; r := r || ' [no consent]'; exception when others then null; end;
  perform public.book_slot(bt, (slot->>'day')::date, (slot->>'at')::time, 'Cli','Ent','c@example.test','','Hello', true);
  begin perform public.book_slot(bt, (slot->>'day')::date, (slot->>'at')::time, 'Two','','d@example.test','','', true); fails := fails+1; r := r || ' [double booked]'; exception when others then null; end;
  begin perform public.book_slot(bt, current_date + 60, '09:00', 'Far','','f@example.test','','', true); fails := fails+1; r := r || ' [too far ahead]'; exception when others then null; end;

  reset role;
  select count(*) into n from public.opportunities where id = mine and value = 2000 and next_follow_up is not null;
  if n <> 1 then fails := fails+1; r := r || ' [accept did not update lead]'; end if;
  select count(*) into n from public.opportunities where organisation_id = org_a and source = 'Booking link' and owner_id = e and follow_up_method = 'meeting';
  if n <> 1 then fails := fails+1; r := r || ' [booking lead]'; end if;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub',e,'aal','aal1','role','authenticated')::text, true);
  update public.quotes set title = 'changed' where id = q; get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [accepted quote edited]'; end if;
  delete from public.quotes where id = q; get diagnostics n = row_count;
  if n <> 0 then fails := fails+1; r := r || ' [accepted quote deleted]'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub',b,'aal','aal2','role','authenticated')::text, true);
  select (select count(*) from public.quotes) + (select count(*) from public.products) + (select count(*) from public.booking_pages) + (select count(*) from public.bookings) into n;
  if n <> 0 then fails := fails+1; r := r || ' [read across]'; end if;
  begin insert into public.products (organisation_id, name, price) values (org_a,'x',1); fails := fails+1; r := r || ' [product across]'; exception when others then null; end;
  begin insert into public.quotes (organisation_id, opportunity_id, title, items) values (org_a, mine, 'x', '[{"name":"a","qty":1,"price":1}]'); fails := fails+1; r := r || ' [quote across]'; exception when others then null; end;
  begin insert into public.booking_pages (organisation_id) values (org_a); fails := fails+1; r := r || ' [booking page across]'; exception when others then null; end;
  raise exception 'TEST RESULT: % failures.%', fails, r;
end $$;
