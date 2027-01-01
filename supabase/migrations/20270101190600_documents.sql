-- Private documents attached to a lead.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  opportunity_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  path text not null unique,
  size bigint not null check (size between 0 and 10485760),
  uploaded_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (organisation_id, opportunity_id) references public.opportunities (organisation_id, id),
  check (path like organisation_id::text || '/' || opportunity_id::text || '/%'));
create index on public.documents (organisation_id, opportunity_id);
alter table public.documents enable row level security;
revoke all on public.documents from anon, authenticated;
grant select, delete on public.documents to authenticated;
grant insert (organisation_id, opportunity_id, name, path, size) on public.documents to authenticated;
create policy read on public.documents for select to authenticated using (
  exists (select 1 from public.opportunities o where o.id = documents.opportunity_id));
create policy add on public.documents for insert to authenticated with check (private.can_edit_lead(opportunity_id));
create policy remove on public.documents for delete to authenticated using (private.can_edit_lead(opportunity_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('documents', 'documents', false, 10485760, array[
  'application/pdf','image/png','image/jpeg','image/webp','text/plain','text/csv','application/msword','application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

-- files live at organisation/lead/file; the lead's own rules decide who may touch them
create policy documents_read on storage.objects for select to authenticated using (
  bucket_id = 'documents' and exists (select 1 from public.opportunities o
    where o.organisation_id::text = (storage.foldername(objects.name))[1] and o.id::text = (storage.foldername(objects.name))[2]));
create policy documents_add on storage.objects for insert to authenticated with check (
  bucket_id = 'documents' and exists (select 1 from public.opportunities o
    where o.organisation_id::text = (storage.foldername(objects.name))[1] and o.id::text = (storage.foldername(objects.name))[2]
      and private.can_edit_lead(o.id)));
create policy documents_remove on storage.objects for delete to authenticated using (
  bucket_id = 'documents' and exists (select 1 from public.opportunities o
    where o.organisation_id::text = (storage.foldername(objects.name))[1] and o.id::text = (storage.foldername(objects.name))[2]
      and private.can_edit_lead(o.id)));
