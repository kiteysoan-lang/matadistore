alter table public.app_settings
  add column if not exists homepage_banner_url text;

drop policy if exists "Admins upload carousel banners" on storage.objects;
create policy "Admins upload carousel banners" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (select public.current_role()) = 'admin'
  and (storage.foldername(name))[1] = 'admin'
  and (storage.foldername(name))[2] = 'banners'
);
