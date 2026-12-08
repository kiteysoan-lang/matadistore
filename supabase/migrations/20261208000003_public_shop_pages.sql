alter table public.shops
  add column if not exists slug text,
  add column if not exists banner_url text;

update public.shops
set slug = coalesce(
  nullif(trim(both '-' from regexp_replace(
    translate(lower(name), 'àáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ', 'aaaaaaaceeeeiiiinoooooouuuuyy'),
    '[^a-z0-9]+', '-', 'g'
  )), ''),
  'boutique'
) || '-' || left(id::text, 8)
where slug is null or trim(slug) = '';

alter table public.shops alter column slug set not null;
create unique index if not exists shops_slug_key on public.shops(slug);

create or replace function public.set_shop_slug()
returns trigger language plpgsql set search_path = '' as $$
declare
  base_slug text;
begin
  if nullif(trim(new.slug), '') is null then
    base_slug := trim(both '-' from regexp_replace(
      translate(lower(new.name), 'àáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ', 'aaaaaaaceeeeiiiinoooooouuuuyy'),
      '[^a-z0-9]+', '-', 'g'
    ));
    if base_slug = '' then base_slug := 'boutique'; end if;
    new.slug := base_slug || '-' || left(new.id::text, 8);
  end if;
  return new;
end;
$$;

drop trigger if exists shops_set_slug on public.shops;
create trigger shops_set_slug
before insert or update of slug on public.shops
for each row execute function public.set_shop_slug();
