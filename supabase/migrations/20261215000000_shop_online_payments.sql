alter table public.shops
  add column if not exists accepts_online_payment boolean not null default true;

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

drop trigger if exists order_items_guard_online_payment on public.order_items;
create trigger order_items_guard_online_payment
before insert on public.order_items
for each row execute function public.guard_order_item_online_payment();
revoke all on function public.guard_order_item_online_payment() from public;
