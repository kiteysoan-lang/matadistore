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
