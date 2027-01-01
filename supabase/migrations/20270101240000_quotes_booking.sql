-- Price list, quotes a client can accept online, and a booking page for meetings.
alter table public.organisations add column next_quote_number int not null default 1;

create table public.products (
  organisation_id uuid not null references public.organisations (id),
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  price numeric(12,2) not null check (price >= 0),
  created_at timestamptz not null default now());
create index on public.products (organisation_id);

create table public.quotes (
  organisation_id uuid not null,
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null,
  number int not null default 0,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30 and pg_column_size(items) <= 10000),
  vat_rate numeric(5,2) not null default 0 check (vat_rate between 0 and 100),
  note text not null default '' check (char_length(note) <= 1000),
  expires date,
  subtotal numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined')),
  opened_at timestamptz,
  responded_at timestamptz,
  responded_by text check (char_length(responded_by) <= 120),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (organisation_id, number),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id),
  foreign key (organisation_id, created_by) references public.memberships (organisation_id, user_id));
create index on public.quotes (organisation_id, opportunity_id);

-- the database adds up; the browser's figures are never trusted
create function private.price_quote() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from jsonb_array_elements(new.items) i where
      coalesce(char_length(btrim(i ->> 'name')), 0) not between 1 and 120
      or coalesce(jsonb_typeof(i -> 'qty'), '') <> 'number' or coalesce(jsonb_typeof(i -> 'price'), '') <> 'number') then
    raise exception 'each line needs a name, a quantity and a price' using errcode = '23514';
  end if;
  if exists (select 1 from jsonb_array_elements(new.items) i where
      (i ->> 'qty')::numeric not between 0.01 and 10000 or (i ->> 'price')::numeric not between 0 and 10000000) then
    raise exception 'a quantity or price is out of range' using errcode = '23514';
  end if;
  select round(sum((i ->> 'qty')::numeric * (i ->> 'price')::numeric), 2) into new.subtotal from jsonb_array_elements(new.items) i;
  new.total := round(new.subtotal * (1 + new.vat_rate / 100), 2);
  if tg_op = 'INSERT' then
    update public.organisations set next_quote_number = next_quote_number + 1 where id = new.organisation_id returning next_quote_number - 1 into new.number;
  end if;
  return new;
end $$;
create trigger price_quote before insert or update of items, vat_rate on public.quotes for each row execute function private.price_quote();

create table public.booking_pages (
  organisation_id uuid not null,
  user_id uuid not null default auth.uid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  title text not null default 'Book a chat' check (char_length(btrim(title)) between 1 and 80),
  intro text not null default '' check (char_length(intro) <= 500),
  days int[] not null default '{1,2,3,4,5}' check (days <@ array[1,2,3,4,5,6,7] and cardinality(days) between 1 and 7),
  opens time not null default '09:00',
  closes time not null default '17:00',
  minutes int not null default 30 check (minutes in (15,30,45,60)),
  active boolean not null default true,
  primary key (organisation_id, user_id),
  check (closes > opens),
  foreign key (organisation_id, user_id) references public.memberships (organisation_id, user_id));

create table public.bookings (
  organisation_id uuid not null,
  id bigint generated always as identity primary key,
  user_id uuid not null,
  opportunity_id uuid not null,
  day date not null,
  at time not null,
  created_at timestamptz not null default now(),
  foreign key (organisation_id, user_id) references public.memberships (organisation_id, user_id),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id));
create index on public.bookings (organisation_id, created_at);

alter table public.products enable row level security;
alter table public.quotes enable row level security;
alter table public.booking_pages enable row level security;
alter table public.bookings enable row level security;
revoke all on public.products, public.quotes, public.booking_pages, public.bookings from anon, authenticated;

grant select, delete on public.products to authenticated;
grant insert (organisation_id, name, price) on public.products to authenticated;
grant update (name, price) on public.products to authenticated;
create policy read on public.products for select to authenticated using (organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.products for insert to authenticated with check (organisation_id in (select private.orgs_with('pipeline.manage')));
create policy edit on public.products for update to authenticated using (organisation_id in (select private.orgs_with('pipeline.manage')));
create policy remove on public.products for delete to authenticated using (organisation_id in (select private.orgs_with('pipeline.manage')));

grant select, delete on public.quotes to authenticated;
grant insert (organisation_id, opportunity_id, title, items, vat_rate, note, expires) on public.quotes to authenticated;
grant update (title, items, vat_rate, note, expires, status) on public.quotes to authenticated;
create policy read on public.quotes for select to authenticated using (exists (select 1 from public.opportunities o where o.id = quotes.opportunity_id));
create policy add on public.quotes for insert to authenticated with check (private.can_edit_lead(opportunity_id));
-- once the client has answered, a quote is a record and cannot be changed
create policy edit on public.quotes for update to authenticated
  using (status in ('draft','sent') and private.can_edit_lead(opportunity_id))
  with check (status in ('draft','sent') and private.can_edit_lead(opportunity_id));
create policy remove on public.quotes for delete to authenticated using (status in ('draft','sent') and private.can_edit_lead(opportunity_id));

grant select on public.booking_pages, public.bookings to authenticated;
grant insert (organisation_id, title, intro, days, opens, closes, minutes, active) on public.booking_pages to authenticated;
grant update (title, intro, days, opens, closes, minutes, active) on public.booking_pages to authenticated;
create policy read on public.booking_pages for select to authenticated using (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.view_own')));
create policy add on public.booking_pages for insert to authenticated with check (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own')));
create policy edit on public.booking_pages for update to authenticated using (
  user_id = (select auth.uid()) and organisation_id in (select private.orgs_with('leads.edit_own')));
create policy read on public.bookings for select to authenticated using (exists (select 1 from public.opportunities o where o.id = bookings.opportunity_id));

-- What a client can do without an account.
create function public.get_quote(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.quotes; v_result jsonb; v_today date;
begin
  select * into q from public.quotes where token = p_token and status <> 'draft';
  if not found then return null; end if;
  select (now() at time zone timezone)::date into v_today from public.organisations where id = q.organisation_id;
  -- the team looking at their own link does not count as the client opening it
  if q.opened_at is null and q.status = 'sent' and not coalesce(private.in_orgs(q.organisation_id, 'leads.view_own'), false) then
    update public.quotes set opened_at = now() where id = q.id and opened_at is null;
    if found then insert into public.activities (organisation_id, opportunity_id, type, body) values (q.organisation_id, q.opportunity_id, 'system', 'Opened quote Q' || q.number); end if;
  end if;
  select jsonb_build_object('business', o.name, 'currency', o.currency, 'number', q.number, 'title', q.title, 'items', q.items, 'vat_rate', q.vat_rate,
    'subtotal', q.subtotal, 'total', q.total, 'note', q.note, 'expires', q.expires, 'status', q.status,
    'expired', q.expires is not null and q.expires < v_today, 'for', btrim(c.first_name || ' ' || c.last_name))
    into v_result from public.organisations o, public.opportunities l join public.contacts c on c.id = l.contact_id
    where o.id = q.organisation_id and l.id = q.opportunity_id;
  return v_result;
end $$;

create function public.respond_quote(p_token text, p_accept boolean, p_name text, p_total numeric) returns void language plpgsql security definer set search_path = '' as $$
declare q public.quotes; v_today date;
begin
  select * into q from public.quotes where token = p_token for update;
  if not found or q.status <> 'sent' then raise exception 'This quote can no longer be answered.'; end if;
  select (now() at time zone timezone)::date into v_today from public.organisations where id = q.organisation_id;
  if q.expires is not null and q.expires < v_today then raise exception 'This quote has expired. Please ask for a new one.'; end if;
  if coalesce(char_length(btrim(p_name)), 0) not between 1 and 120 then raise exception 'Please type your name.'; end if;
  if p_total is distinct from q.total then raise exception 'This quote has changed. Refresh the page to see the new figures.'; end if;
  update public.quotes set status = case when p_accept then 'accepted' else 'declined' end, responded_at = now(), responded_by = btrim(p_name) where id = q.id;
  insert into public.activities (organisation_id, opportunity_id, type, body)
    values (q.organisation_id, q.opportunity_id, 'system', btrim(p_name) || case when p_accept then ' accepted' else ' declined' end || ' quote Q' || q.number);
  update public.opportunities set value = case when p_accept then q.subtotal else value end, next_follow_up = v_today
    where id = q.opportunity_id and closed_at is null;
end $$;

-- open times for the next two weeks, at least two hours ahead, around meetings already in the diary
create function private.free_slots(p public.booking_pages) returns table (day date, at time) language sql stable security definer set search_path = '' as $$
  with o as (select timezone as tz from public.organisations where id = p.organisation_id)
  select d::date, s::time
  from o, generate_series((now() at time zone o.tz)::date, (now() at time zone o.tz)::date + 13, interval '1 day') d,
       generate_series(d::date + p.opens, d::date + p.closes - make_interval(mins => p.minutes), make_interval(mins => p.minutes)) s
  where extract(isodow from d)::int = any(p.days)
    and s > (now() at time zone o.tz) + interval '2 hours'
    and not exists (select 1 from public.opportunities l where l.organisation_id = p.organisation_id and l.owner_id = p.user_id
      and l.archived_at is null and l.closed_at is null and l.follow_up_method = 'meeting' and l.next_follow_up = d::date
      and l.next_follow_up_time is not null
      and abs(extract(epoch from (l.next_follow_up_time - s::time))) < p.minutes * 60)
$$;

create function private.open_booking(p_token text) returns public.booking_pages language sql stable security definer set search_path = '' as $$
  select b.* from public.booking_pages b join public.memberships m on m.organisation_id = b.organisation_id and m.user_id = b.user_id
  where b.token = p_token and b.active and m.status = 'active' $$;

create function public.get_booking(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('business', o.name, 'host', coalesce(nullif(pr.full_name, ''), o.name), 'title', b.title, 'intro', b.intro, 'minutes', b.minutes,
    'slots', coalesce((select jsonb_agg(jsonb_build_object('day', f.day, 'at', to_char(f.at, 'HH24:MI')) order by f.day, f.at) from private.free_slots(b) f), '[]'::jsonb))
  from private.open_booking(p_token) b join public.organisations o on o.id = b.organisation_id join public.profiles pr on pr.id = b.user_id $$;

create function public.book_slot(p_token text, p_day date, p_at time, p_first text, p_last text, p_email text, p_phone text, p_note text, p_consent boolean, p_trap text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare b public.booking_pages; v_contact uuid; v_pipe uuid; v_stage uuid; v_ref int; v_lead uuid;
  v_first text := btrim(coalesce(p_first, '')); v_last text := btrim(coalesce(p_last, ''));
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), ''); v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  select * into b from private.open_booking(p_token);
  if b.token is null then raise exception 'This booking page is not available.'; end if;
  if p_consent is not true then raise exception 'Please tick the box so we can contact you.'; end if;
  if char_length(v_first) not between 1 and 80 or char_length(v_last) > 80 then raise exception 'Please enter your name.'; end if;
  if v_email is null or char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Check your email address.'; end if;
  if char_length(coalesce(v_phone, '')) > 40 or char_length(coalesce(p_note, '')) > 1000 then raise exception 'That is too long.'; end if;
  -- one booking at a time per business, so a slot cannot be taken twice
  perform 1 from public.organisations where id = b.organisation_id for update;
  if (select count(*) from public.bookings where organisation_id = b.organisation_id and created_at > now() - interval '1 day') >= 50 then
    raise exception 'Too many bookings just now. Please try again later.'; end if;
  if not exists (select 1 from private.free_slots(b) f where f.day = p_day and f.at = p_at) then raise exception 'That time has just gone. Please pick another.'; end if;
  insert into public.contacts (organisation_id, first_name, last_name, email, phone) values (b.organisation_id, v_first, v_last, v_email, v_phone) returning id into v_contact;
  select s.pipeline_id, s.id into v_pipe, v_stage from public.pipeline_stages s join public.pipelines p on p.id = s.pipeline_id
    where s.organisation_id = b.organisation_id order by p.created_at, s.position limit 1;
  update public.organisations set next_lead_number = next_lead_number + 1 where id = b.organisation_id returning next_lead_number - 1 into v_ref;
  insert into public.opportunities (organisation_id, reference, contact_id, pipeline_id, stage_id, owner_id, source, next_follow_up, next_follow_up_time, follow_up_method)
    values (b.organisation_id, v_ref, v_contact, v_pipe, v_stage, b.user_id, 'Booking link', p_day, p_at, 'meeting') returning id into v_lead;
  insert into public.bookings (organisation_id, user_id, opportunity_id, day, at) values (b.organisation_id, b.user_id, v_lead, p_day, p_at);
  insert into public.activities (organisation_id, opportunity_id, type, body) values (b.organisation_id, v_lead, 'system',
    'Booked a meeting online for ' || to_char(p_day, 'FMDD FMMonth') || ' at ' || to_char(p_at, 'HH24:MI') || coalesce('. They said: ' || nullif(btrim(p_note), ''), ''));
end $$;

revoke execute on function private.price_quote(), private.free_slots(public.booking_pages), private.open_booking(text) from public, anon, authenticated;
revoke execute on function public.get_quote(text), public.respond_quote(text,boolean,text,numeric), public.get_booking(text),
  public.book_slot(text,date,time,text,text,text,text,text,boolean,text) from public;
grant execute on function public.get_quote(text), public.respond_quote(text,boolean,text,numeric), public.get_booking(text),
  public.book_slot(text,date,time,text,text,text,text,text,boolean,text) to anon, authenticated;
