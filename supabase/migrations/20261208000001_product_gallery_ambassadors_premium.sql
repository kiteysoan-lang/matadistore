alter table public.profiles
  add column if not exists ambassador_commission_rate numeric(5,4) not null default 0.02
  check (ambassador_commission_rate between 0 and 1);

alter table public.shops
  add column if not exists ambassador_id uuid references public.profiles(id) on delete set null,
  add column if not exists is_premium boolean not null default false;

alter table public.products
  add column if not exists image_urls text[] not null default '{}';

update public.products
set image_urls = array[image_url]
where image_url is not null and cardinality(image_urls) = 0;

alter table public.order_items
  add column if not exists ambassador_id uuid references public.profiles(id) on delete set null,
  add column if not exists ambassador_commission_rate numeric(5,4) not null default 0
    check (ambassador_commission_rate between 0 and 1),
  add column if not exists ambassador_commission_amount_usd numeric(10,2) not null default 0
    check (ambassador_commission_amount_usd >= 0);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shops'
  ) then
    alter publication supabase_realtime add table public.shops;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;
end;
$$;

drop policy if exists "Vendors create own shops" on public.shops;
drop policy if exists "Vendors and ambassadors create own shops" on public.shops;
create policy "Vendors and ambassadors create own shops" on public.shops
for insert to authenticated with check (
  owner_id = (select auth.uid())
  and (select public.current_role()) in ('vendor', 'ambassador')
  and is_active = false
  and (ambassador_id is null or ambassador_id = (select auth.uid()))
);

drop policy if exists "Active shops are public" on public.shops;
create policy "Active shops are public" on public.shops
for select to anon, authenticated using (
  is_active or owner_id = (select auth.uid())
  or ambassador_id = (select auth.uid())
  or (select public.current_role()) = 'admin'
);

drop policy if exists "Owners and admins manage shops" on public.shops;
create policy "Owners and admins manage shops" on public.shops
for update to authenticated
using (owner_id = (select auth.uid()) or ambassador_id = (select auth.uid()) or (select public.current_role()) = 'admin')
with check (owner_id = (select auth.uid()) or ambassador_id = (select auth.uid()) or (select public.current_role()) = 'admin');

drop policy if exists "Order items visible with their order or to admins" on public.order_items;
create policy "Order items visible with their order or to admins" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (
    o.client_id = (select auth.uid()) or o.driver_id = (select auth.uid())
  ))
  or exists (select 1 from public.shops s where s.id = shop_id and (s.owner_id = (select auth.uid()) or s.ambassador_id = (select auth.uid())))
  or (select public.current_role()) = 'admin'
);

drop policy if exists "Vendors upload product images" on storage.objects;
create policy "Vendors upload product images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (select public.current_role()) in ('vendor', 'ambassador')
);

drop policy if exists "Vendors delete their product images" on storage.objects;
create policy "Vendors delete their product images" on storage.objects
for delete to authenticated using (
  bucket_id = 'product-images' and owner_id = (select auth.uid())::text
);

create or replace function public.guard_profile_privileges()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.is_approved is distinct from old.is_approved
      or new.ambassador_commission_rate is distinct from old.ambassador_commission_rate)
     and (select public.current_role()) <> 'admin' then
    raise exception 'Seul un administrateur peut modifier l’approbation ou le taux de commission ambassadeur';
  end if;
  return new;
end;
$$;

create or replace function public.disable_vendor_shops_on_suspension()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role in ('vendor', 'ambassador') and old.is_approved and not new.is_approved then
    update public.shops set is_active = false where owner_id = new.id and is_active;
  end if;
  return new;
end;
$$;

create or replace function public.owns_shop_order(target_order_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.order_items oi join public.shops s on s.id = oi.shop_id
    where oi.order_id = target_order_id
      and (s.owner_id = (select auth.uid()) or s.ambassador_id = (select auth.uid()))
  )
$$;

create or replace function public.guard_shop_approval()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select public.current_role()) <> 'admin'
     and (new.is_active is distinct from old.is_active or new.owner_id is distinct from old.owner_id) then
    raise exception 'Seul un administrateur peut approuver ou transférer une boutique';
  end if;
  if new.is_active and not exists (
    select 1 from public.profiles
    where id = new.owner_id and role in ('vendor', 'ambassador') and is_approved
  ) then
    raise exception 'Le compte vendeur ou ambassadeur doit être approuvé avant sa boutique';
  end if;
  if (new.ambassador_id is distinct from old.ambassador_id
      or new.is_premium is distinct from old.is_premium)
     and (select public.current_role()) <> 'admin' then
    raise exception 'Seul un administrateur peut gérer les paramètres ambassadeur et premium';
  end if;
  return new;
end;
$$;

create or replace function public.create_order(
  p_client_name text, p_client_phone text, p_delivery_zone_id uuid,
  p_delivery_landmark text, p_payment_method public.payment_method, p_items jsonb
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  buyer_id uuid := auth.uid();
  item jsonb;
  product_row public.products%rowtype;
  qty integer;
  first_shop_id uuid;
  calculated_subtotal numeric(10,2) := 0;
  calculated_commission numeric(10,2) := 0;
  calculated_fee numeric(10,2);
  new_order public.orders%rowtype;
begin
  if buyer_id is null or (select public.current_role()) <> 'client' then
    raise exception 'Un compte client est requis pour commander';
  end if;
  if length(trim(coalesce(p_client_name, ''))) < 2
     or length(regexp_replace(coalesce(p_client_phone, ''), '[^0-9]', '', 'g')) not between 8 and 15
     or length(trim(coalesce(p_delivery_landmark, ''))) < 4 then
    raise exception 'Les coordonnées et le repère de livraison sont obligatoires';
  end if;
  if coalesce(jsonb_typeof(p_items), '') <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Le panier est vide';
  end if;
  select fee_usd into calculated_fee from public.delivery_zones where id = p_delivery_zone_id;
  if calculated_fee is null then raise exception 'Zone de livraison inconnue'; end if;

  for item in select value from jsonb_array_elements(p_items)
  loop
    qty := (item ->> 'quantity')::integer;
    if qty < 1 then raise exception 'Quantité invalide'; end if;
    select p.* into product_row
      from public.products p join public.shops s on s.id = p.shop_id and s.is_active
      where p.id = (item ->> 'product_id')::uuid and p.is_available and p.stock_qty >= qty
      for update of p;
    if not found then raise exception 'Un produit est indisponible ou en quantité insuffisante'; end if;
    if first_shop_id is null then
      first_shop_id := product_row.shop_id;
    elsif first_shop_id <> product_row.shop_id then
      raise exception 'Une commande doit contenir les produits d’une seule boutique';
    end if;
    calculated_subtotal := calculated_subtotal + product_row.price_usd * qty;
    select calculated_commission + product_row.price_usd * qty * c.commission_rate
      into calculated_commission from public.categories c where c.id = product_row.category_id;
  end loop;

  insert into public.orders (
    client_id, client_name, client_phone, delivery_zone_id, delivery_landmark,
    payment_method, subtotal_usd, delivery_fee_usd, commission_total_usd
  ) values (
    buyer_id, trim(p_client_name), trim(p_client_phone), p_delivery_zone_id,
    trim(p_delivery_landmark), p_payment_method, calculated_subtotal,
    calculated_fee, calculated_commission
  ) returning * into new_order;

  for item in select value from jsonb_array_elements(p_items)
  loop
    qty := (item ->> 'quantity')::integer;
    select p.* into product_row from public.products p
      where p.id = (item ->> 'product_id')::uuid for update;
    insert into public.order_items (
      order_id, product_id, shop_id, quantity, unit_price_usd, commission_rate, commission_amount_usd,
      ambassador_id, ambassador_commission_rate, ambassador_commission_amount_usd
    ) select new_order.id, product_row.id, product_row.shop_id, qty, product_row.price_usd,
      c.commission_rate, product_row.price_usd * qty * c.commission_rate,
      s.ambassador_id,
      case when s.ambassador_id is null then 0 else coalesce(ambassador.ambassador_commission_rate, 0) end,
      case when s.ambassador_id is null then 0 else product_row.price_usd * qty * coalesce(ambassador.ambassador_commission_rate, 0) end
      from public.categories c
      join public.shops s on s.id = product_row.shop_id
      left join public.profiles ambassador on ambassador.id = s.ambassador_id
      where c.id = product_row.category_id;
    update public.products set stock_qty = stock_qty - qty,
      is_available = (stock_qty - qty > 0) where id = product_row.id;
  end loop;
  return jsonb_build_object('id', new_order.id, 'order_number', new_order.order_number);
end;
$$;
