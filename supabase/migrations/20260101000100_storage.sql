-- Bucket público para el logo del estudio. Solo la administradora escribe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('branding', 'branding', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

create policy "branding_read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'branding');
create policy "branding_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'branding' and (select public.is_admin()));
create policy "branding_update" on storage.objects for update to authenticated
  using (bucket_id = 'branding' and (select public.is_admin()))
  with check (bucket_id = 'branding' and (select public.is_admin()));
create policy "branding_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'branding' and (select public.is_admin()));
