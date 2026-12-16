create extension if not exists pgcrypto;

create type public.user_role as enum ('client', 'vendor', 'driver', 'ambassador', 'admin');
create type public.order_status as enum ('pending_shop', 'preparing', 'out_for_delivery', 'delivered', 'cancelled');
create type public.payment_method as enum ('cash', 'mpesa', 'orange_money', 'airtel_money', 'illicocash');
create type public.payment_state as enum ('pending', 'paid', 'failed');
create type public.dispute_status as enum ('open', 'reviewing', 'resolved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role public.user_role not null default 'client',
  neighborhood text,
  is_approved boolean not null default false,
  ambassador_commission_rate numeric(5,4) not null default 0.02 check (ambassador_commission_rate between 0 and 1),
  created_at timestamptz not null default now()
);

create table public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  requested_role public.user_role not null check (requested_role in ('vendor', 'ambassador')),
  message text not null default '' check (char_length(message) <= 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '' check (char_length(review_note) <= 1500),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index partner_applications_one_pending_per_role
  on public.partner_applications(applicant_id, requested_role) where status = 'pending';

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  neighborhood text not null,
  zone text not null check (zone in ('A', 'B', 'C')),
  phone text not null default '',
  whatsapp text not null default '',
  slug text not null unique,
  logo_url text,
  banner_url text,
  ambassador_id uuid references public.profiles(id) on delete set null,
  is_premium boolean not null default false,
  accepts_online_payment boolean not null default true,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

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

create trigger shops_set_slug
before insert or update of slug on public.shops
for each row execute function public.set_shop_slug();

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  commission_rate numeric(5,4) not null default 0.1 check (commission_rate between 0 and 1),
  icon text not null default 'shopping-bag'
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  category_id uuid not null references public.categories(id),
  name text not null,
  description text not null default '',
  price_usd numeric(10,2) not null check (price_usd >= 0),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  is_available boolean not null default true,
  image_url text,
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint product_availability_matches_stock check (stock_qty > 0 or is_available = false)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  neighborhoods_list text[] not null default '{}',
  fee_usd numeric(10,2) not null check (fee_usd >= 0),
  driver_share_usd numeric(10,2) not null check (driver_share_usd >= 0),
  platform_share_usd numeric(10,2) not null check (platform_share_usd >= 0),
  constraint delivery_fee_split check (driver_share_usd + platform_share_usd = fee_usd)
);

create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  usd_to_cdf_rate numeric(12,2) not null default 2850 check (usd_to_cdf_rate > 0),
  homepage_banner_url text,
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('MAT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  client_id uuid references public.profiles(id),
  client_name text not null,
  client_phone text not null,
  delivery_zone_id uuid not null references public.delivery_zones(id),
  delivery_landmark text not null,
  payment_method public.payment_method not null,
  payment_status public.payment_state not null default 'pending',
  status public.order_status not null default 'pending_shop',
  subtotal_usd numeric(10,2) not null check (subtotal_usd >= 0),
  delivery_fee_usd numeric(10,2) not null check (delivery_fee_usd >= 0),
  commission_total_usd numeric(10,2) not null default 0 check (commission_total_usd >= 0),
  driver_id uuid references public.profiles(id),
  otp_code char(4) not null default lpad(floor(random() * 10000)::integer::text, 4, '0'),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  shop_id uuid not null references public.shops(id),
  quantity integer not null check (quantity > 0),
  unit_price_usd numeric(10,2) not null check (unit_price_usd >= 0),
  commission_rate numeric(5,4) not null check (commission_rate between 0 and 1),
  commission_amount_usd numeric(10,2) not null check (commission_amount_usd >= 0),
  ambassador_id uuid references public.profiles(id) on delete set null,
  ambassador_commission_rate numeric(5,4) not null default 0 check (ambassador_commission_rate between 0 and 1),
  ambassador_commission_amount_usd numeric(10,2) not null default 0 check (ambassador_commission_amount_usd >= 0)
);

create table public.order_disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  reported_by uuid not null references public.profiles(id),
  description text not null check (length(trim(description)) between 10 and 1500),
  status public.dispute_status not null default 'open',
  admin_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index products_shop_id_idx on public.products(shop_id);
create index products_category_id_idx on public.products(category_id);
create index orders_client_created_idx on public.orders(client_id, created_at desc);
create index orders_driver_status_idx on public.orders(driver_id, status);
create index order_items_order_id_idx on public.order_items(order_id);
create index order_items_shop_id_idx on public.order_items(shop_id);
create index order_disputes_order_id_idx on public.order_disputes(order_id);
create index order_disputes_status_idx on public.order_disputes(status, created_at desc);

create or replace function public.get_related_products(p_product_id uuid, p_limit integer default 8)
returns table (product_id uuid, purchases_together bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select related.product_id, count(distinct related.order_id)::bigint as purchases_together
  from public.order_items target
  join public.orders target_order on target_order.id = target.order_id
  join public.order_items related on related.order_id = target.order_id
  join public.products product on product.id = related.product_id
  where target.product_id = p_product_id
    and related.product_id <> p_product_id
    and target_order.status = 'delivered'::public.order_status
    and product.is_available
    and product.stock_qty > 0
  group by related.product_id
  order by purchases_together desc, related.product_id
  limit greatest(1, least(coalesce(p_limit, 8), 12));
$$;

revoke all on function public.get_related_products(uuid, integer) from public;
grant execute on function public.get_related_products(uuid, integer) to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger app_settings_updated_at before update on public.app_settings
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, neighborhood, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'neighborhood', ''),
    case
      when new.raw_user_meta_data ->> 'requested_role' in ('vendor', 'driver')
        then (new.raw_user_meta_data ->> 'requested_role')::public.user_role
      else 'client'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.current_role()
returns public.user_role
language sql stable security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.review_partner_application(
  target_application_id uuid,
  approve_request boolean,
  review_note_text text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application_row public.partner_applications%rowtype;
begin
  if (select public.current_role()) is distinct from 'admin'::public.user_role then
    raise exception 'Seul un administrateur peut traiter les demandes de partenariat';
  end if;

  select * into application_row
  from public.partner_applications
  where id = target_application_id and status = 'pending'
  for update;
  if not found then raise exception 'Cette demande n’est plus en attente'; end if;

  if approve_request then
    update public.profiles
    set role = application_row.requested_role, is_approved = true
    where id = application_row.applicant_id and role = 'client';
    if not found then raise exception 'Le compte client ne peut plus être promu'; end if;
  end if;

  update public.partner_applications
  set status = case when approve_request then 'approved' else 'rejected' end,
      review_note = left(coalesce(review_note_text, ''), 1500),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = application_row.id;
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

  if p_payment_method <> 'cash' and not exists (
    select 1 from public.shops
    where id = first_shop_id and accepts_online_payment
  ) then
    raise exception 'Cette boutique n’accepte pas le paiement en ligne';
  end if;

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

create or replace function public.respond_to_order(target_order_id uuid, accept_order boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select public.current_role()) <> 'vendor'
     or not exists (select 1 from public.profiles where id = auth.uid() and is_approved)
     or not exists (
       select 1 from public.order_items oi join public.shops s on s.id = oi.shop_id
       where oi.order_id = target_order_id and s.owner_id = auth.uid() and s.is_active
     ) then
    raise exception 'Cette commande ne vous appartient pas';
  end if;
  update public.orders set status = case when accept_order then 'preparing'::public.order_status else 'cancelled'::public.order_status end
  where id = target_order_id and status = 'pending_shop';
  if not found then raise exception 'Cette commande n’est plus en attente'; end if;
end;
$$;

create or replace function public.request_order_cancellation(target_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled'
  where id = target_order_id and client_id = auth.uid()
    and status = 'pending_shop' and (select public.current_role()) = 'client';
  if not found then raise exception 'Cette commande ne peut plus être annulée depuis votre espace'; end if;
end;
$$;

create or replace function public.claim_order(target_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select public.current_role()) <> 'driver'
     or not exists (select 1 from public.profiles where id = auth.uid() and is_approved) then
    raise exception 'Un compte livreur approuvé est requis';
  end if;
  update public.orders set driver_id = auth.uid()
  where id = target_order_id and status = 'preparing' and driver_id is null;
  if not found then raise exception 'Cette course n’est plus disponible'; end if;
end;
$$;

create or replace function public.confirm_delivery(target_order_id uuid, submitted_otp text, cash_collected boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'delivered',
    payment_status = case when payment_method = 'cash' and cash_collected then 'paid'::public.payment_state else payment_status end
  where id = target_order_id and driver_id = auth.uid() and status = 'out_for_delivery'
    and otp_code = submitted_otp and (select public.current_role()) = 'driver'
    and (payment_method <> 'cash' or cash_collected)
    and exists (select 1 from public.profiles where id = auth.uid() and is_approved);
  if not found then raise exception 'Code OTP invalide, encaissement cash non confirmé ou commande non assignée'; end if;
end;
$$;

create or replace function public.start_delivery(target_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'out_for_delivery'
  where id = target_order_id and driver_id = auth.uid()
    and status = 'preparing' and (select public.current_role()) = 'driver'
    and exists (select 1 from public.profiles where id = auth.uid() and is_approved);
  if not found then raise exception 'Cette course ne vous est pas assignée'; end if;
end;
$$;

create or replace function public.get_client_order_otp(target_order_id uuid)
returns char(4) language sql stable security definer set search_path = '' as $$
  select otp_code from public.orders where id = target_order_id
    and client_id = auth.uid() and (select public.current_role()) = 'client'
$$;

create or replace function public.create_order_dispute(target_order_id uuid, dispute_description text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  dispute_id uuid;
begin
  if (select public.current_role()) <> 'client'
     or length(trim(coalesce(dispute_description, ''))) not between 10 and 1500
     or not exists (
       select 1 from public.orders where id = target_order_id
         and client_id = auth.uid()
         and status in ('out_for_delivery', 'delivered', 'cancelled')
     ) then
    raise exception 'Cette commande ne peut pas faire l’objet d’un signalement';
  end if;
  insert into public.order_disputes (order_id, reported_by, description)
  values (target_order_id, auth.uid(), trim(dispute_description))
  returning id into dispute_id;
  return dispute_id;
end;
$$;

create or replace function public.guard_profile_privileges()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.is_approved is distinct from old.is_approved)
     and (select public.current_role()) <> 'admin' then
    raise exception 'Seul un administrateur peut modifier l’approbation';
  end if;
  if new.ambassador_commission_rate is distinct from old.ambassador_commission_rate
     and (select public.current_role()) <> 'admin' then
    raise exception 'Seul un administrateur peut modifier le taux de commission ambassadeur';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_privileges before update on public.profiles
for each row execute function public.guard_profile_privileges();

create or replace function public.disable_vendor_shops_on_suspension()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role in ('vendor', 'ambassador') and old.is_approved and not new.is_approved then
    update public.shops set is_active = false where owner_id = new.id and is_active;
  end if;
  return new;
end;
$$;
create trigger profiles_suspend_vendor_shops after update on public.profiles
for each row execute function public.disable_vendor_shops_on_suspension();

create or replace function public.guard_shop_approval()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select public.current_role()) <> 'admin'
     and (new.is_active is distinct from old.is_active or new.owner_id is distinct from old.owner_id) then
    raise exception 'Seul un administrateur peut approuver ou transférer une boutique';
  end if;
  if new.is_active and not exists (
    select 1 from public.profiles where id = new.owner_id and role in ('vendor', 'ambassador') and is_approved
  ) then
    raise exception 'Le compte vendeur ou ambassadeur doit être approuvé avant sa boutique';
  end if;
  if (new.ambassador_id is distinct from old.ambassador_id
      or new.is_premium is distinct from old.is_premium
      or new.accepts_online_payment is distinct from old.accepts_online_payment)
     and (select public.current_role()) <> 'admin' then
    raise exception 'Seul un administrateur peut gérer les paramètres ambassadeur, premium et paiement en ligne';
  end if;
  return new;
end;
$$;
create trigger shops_guard_approval before update on public.shops
for each row execute function public.guard_shop_approval();

create or replace function public.guard_order_item_online_payment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  order_payment public.payment_method;
begin
  select payment_method into order_payment
  from public.orders where id = new.order_id;
  if order_payment is not null
     and order_payment <> 'cash'
     and not exists (
       select 1 from public.shops
       where id = new.shop_id and accepts_online_payment
     ) then
    raise exception 'Cette boutique n’accepte pas le paiement en ligne';
  end if;
  return new;
end;
$$;
create trigger order_items_guard_online_payment
before insert on public.order_items
for each row execute function public.guard_order_item_online_payment();
revoke all on function public.guard_order_item_online_payment() from public;

create or replace function public.restore_order_stock_on_cancel()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p
    set stock_qty = p.stock_qty + oi.quantity, is_available = true
    from public.order_items oi
    where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end;
$$;
create trigger orders_restore_stock_on_cancel after update of status on public.orders
for each row execute function public.restore_order_stock_on_cancel();

revoke all on function public.create_order(text, text, uuid, text, public.payment_method, jsonb) from public;
revoke all on function public.respond_to_order(uuid, boolean) from public;
revoke all on function public.request_order_cancellation(uuid) from public;
revoke all on function public.claim_order(uuid) from public;
revoke all on function public.confirm_delivery(uuid, text, boolean) from public;
revoke all on function public.start_delivery(uuid) from public;
revoke all on function public.get_client_order_otp(uuid) from public;
revoke all on function public.create_order_dispute(uuid, text) from public;
revoke all on function public.review_partner_application(uuid, boolean, text) from public;
grant execute on function public.current_role() to anon, authenticated;
grant execute on function public.review_partner_application(uuid, boolean, text) to authenticated;

alter table public.profiles enable row level security;
alter table public.partner_applications enable row level security;
alter table public.shops enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.app_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_disputes enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.shops, public.products, public.delivery_zones, public.app_settings to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.partner_applications to authenticated;
grant insert (applicant_id, requested_role, message) on public.partner_applications to authenticated;
grant insert, update on public.shops to authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update, delete on public.categories, public.delivery_zones, public.app_settings to authenticated;
grant select on public.order_items to authenticated;
grant select, update on public.order_disputes to authenticated;
revoke insert, delete on public.order_disputes from anon, authenticated;

create policy "Profiles are visible to their owner and admins" on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select public.current_role()) = 'admin');
create policy "Users update their own non-role profile fields" on public.profiles
for update to authenticated using (id = (select auth.uid()) or (select public.current_role()) = 'admin')
with check (
  (id = (select auth.uid()) and role = (select public.current_role()))
  or (select public.current_role()) = 'admin'
);

create policy "Users and admins read partner applications" on public.partner_applications
for select to authenticated using (applicant_id = (select auth.uid()) or (select public.current_role()) = 'admin');
create policy "Clients submit partner applications" on public.partner_applications
for insert to authenticated with check (
  applicant_id = (select auth.uid())
  and (select public.current_role()) = 'client'
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
);

create policy "Active shops are public" on public.shops
for select to anon, authenticated using (is_active or owner_id = (select auth.uid()) or ambassador_id = (select auth.uid()) or (select public.current_role()) = 'admin');
create policy "Vendors and ambassadors create own shops" on public.shops
for insert to authenticated with check (
  owner_id = (select auth.uid())
  and (select public.current_role()) in ('vendor', 'ambassador')
  and is_active = false
  and (ambassador_id is null or ambassador_id = (select auth.uid()))
);
create policy "Owners and admins manage shops" on public.shops
for update to authenticated using (owner_id = (select auth.uid()) or ambassador_id = (select auth.uid()) or (select public.current_role()) = 'admin')
with check (owner_id = (select auth.uid()) or ambassador_id = (select auth.uid()) or (select public.current_role()) = 'admin');

create policy "Categories are public" on public.categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories
for all to authenticated using ((select public.current_role()) = 'admin')
with check ((select public.current_role()) = 'admin');

create policy "Available products are public" on public.products
for select to anon, authenticated using (
  (is_available and stock_qty > 0 and exists (select 1 from public.shops s where s.id = shop_id and s.is_active))
  or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid()))
  or (select public.current_role()) = 'admin'
);
create policy "Vendors manage products in own shops" on public.products
for all to authenticated using (
  exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid()))
  or (select public.current_role()) = 'admin'
)
with check (
  exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid()))
  or (select public.current_role()) = 'admin'
);

create policy "Delivery zones are public" on public.delivery_zones
for select to anon, authenticated using (true);
create policy "Admins manage delivery zones" on public.delivery_zones
for all to authenticated using ((select public.current_role()) = 'admin')
with check ((select public.current_role()) = 'admin');

create policy "Settings are public" on public.app_settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.app_settings
for update to authenticated using ((select public.current_role()) = 'admin')
with check ((select public.current_role()) = 'admin');

create policy "Clients vendors drivers and admins read relevant orders" on public.orders
for select to authenticated using (
  client_id = (select auth.uid())
  or driver_id = (select auth.uid())
  or (select public.current_role()) = 'admin'
  or public.owns_shop_order(id)
  or (
    (select public.current_role()) = 'driver'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_approved)
    and status = 'preparing' and driver_id is null
  )
);
create policy "Admins update orders" on public.orders
for update to authenticated using ((select public.current_role()) = 'admin')
with check ((select public.current_role()) = 'admin');

create policy "Order items visible with their order or to admins" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (
    o.client_id = (select auth.uid()) or o.driver_id = (select auth.uid())
  ))
  or exists (select 1 from public.shops s where s.id = shop_id and (s.owner_id = (select auth.uid()) or s.ambassador_id = (select auth.uid())))
  or (select public.current_role()) = 'admin'
);
create policy "Clients and admins read reported disputes" on public.order_disputes
for select to authenticated using (reported_by = (select auth.uid()) or (select public.current_role()) = 'admin');
create policy "Admins update dispute resolutions" on public.order_disputes
for update to authenticated using ((select public.current_role()) = 'admin')
with check ((select public.current_role()) = 'admin');
revoke select, insert, update, delete on public.orders from public, anon, authenticated;
grant select (
  id, order_number, client_id, client_name, client_phone, delivery_zone_id,
  delivery_landmark, payment_method, payment_status, status, subtotal_usd,
  delivery_fee_usd, commission_total_usd, driver_id, created_at
) on public.orders to authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
grant update (status, driver_id, payment_status) on public.orders to authenticated;
grant execute on function public.create_order(text, text, uuid, text, public.payment_method, jsonb) to authenticated;
grant execute on function public.respond_to_order(uuid, boolean) to authenticated;
grant execute on function public.request_order_cancellation(uuid) to authenticated;
grant execute on function public.claim_order(uuid) to authenticated;
grant execute on function public.confirm_delivery(uuid, text, boolean) to authenticated;
grant execute on function public.start_delivery(uuid) to authenticated;
grant execute on function public.get_client_order_otp(uuid) to authenticated;
grant execute on function public.create_order_dispute(uuid, text) to authenticated;

insert into public.categories (name, slug, commission_rate, icon) values
  ('Alimentation', 'alimentation', 0.08, 'apple'),
  ('Pharmacie', 'pharmacie', 0.06, 'pill'),
  ('Mode', 'mode', 0.12, 'shirt'),
  ('Beauté', 'beaute', 0.12, 'sparkles'),
  ('Électronique', 'electronique', 0.15, 'headphones'),
  ('Maison', 'maison', 0.10, 'house')
on conflict (slug) do update set commission_rate = excluded.commission_rate, icon = excluded.icon;

insert into public.delivery_zones (name, neighborhoods_list, fee_usd, driver_share_usd, platform_share_usd) values
  ('Zone A', array['Ville Basse', 'Kinkanda', 'Nzanza'], 1.50, 1.20, 0.30),
  ('Zone B', array['Ville Haute', 'Soyo', 'Camp Molayi'], 2.50, 2.00, 0.50),
  ('Zone C', array['Mpozo', 'Vuzi', 'Luangu'], 4.00, 3.20, 0.80)
on conflict (name) do update set neighborhoods_list = excluded.neighborhoods_list,
  fee_usd = excluded.fee_usd, driver_share_usd = excluded.driver_share_usd,
  platform_share_usd = excluded.platform_share_usd;

insert into public.app_settings (id, usd_to_cdf_rate) values (1, 2850)
on conflict (id) do nothing;

-- Démo : créez d'abord les comptes de ces boutiques dans Auth et remplacez les UUID ci-dessous.
-- Les boutiques de démonstration sont créées par le frontend en mode local; aucun faux compte Auth n'est ajouté ici.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Vendors upload product images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (select public.current_role()) in ('vendor', 'ambassador')
);
create policy "Vendors update their product images" on storage.objects
for update to authenticated using (
  bucket_id = 'product-images' and owner_id = (select auth.uid())::text
)
with check (bucket_id = 'product-images' and owner_id = (select auth.uid())::text);
create policy "Vendors delete their product images" on storage.objects
for delete to authenticated using (
  bucket_id = 'product-images' and owner_id = (select auth.uid())::text
);
create policy "Admins delete product images" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and (select public.current_role()) = 'admin');
create policy "Admins upload carousel banners" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (select public.current_role()) = 'admin'
  and (storage.foldername(name))[1] = 'admin'
  and (storage.foldername(name))[2] = 'banners'
);

alter publication supabase_realtime add table public.products;
alter publication supabase_realtime add table public.shops;
alter publication supabase_realtime add table public.categories;
alter publication supabase_realtime add table public.orders;
