-- Données de démonstration uniquement. Utilisez sur un projet Supabase de développement.
-- Connexions démo : local-admin@matadistore.test, local-vendor@matadistore.test,
-- local-driver@matadistore.test et local-client@matadistore.test
-- Comptes boutique supplémentaires : local-vendor-2@matadistore.test à local-vendor-5@matadistore.test
-- Mot de passe de démonstration (tous les comptes) : MatadiDemo2026!

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous
) values
  ('00000000-0000-4000-8000-000000000001', null, 'authenticated', 'authenticated', 'local-admin@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Administrateur démo","phone":"+243810000010","neighborhood":"Ville Basse"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000002', null, 'authenticated', 'authenticated', 'local-vendor@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Maman Sifa","phone":"+243810000001","neighborhood":"Kinkanda"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000003', null, 'authenticated', 'authenticated', 'local-driver@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Livreur démo","phone":"+243810000011","neighborhood":"Nzanza"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000004', null, 'authenticated', 'authenticated', 'local-client@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Client démo","phone":"+243810000012","neighborhood":"Ville Basse"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000005', null, 'authenticated', 'authenticated', 'local-vendor-2@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Pharmacie du Port","phone":"+243810000002","neighborhood":"Ville Basse"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000006', null, 'authenticated', 'authenticated', 'local-vendor-3@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Style Nzanza","phone":"+243810000003","neighborhood":"Nzanza"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000007', null, 'authenticated', 'authenticated', 'local-vendor-4@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tech Soyo","phone":"+243810000004","neighborhood":"Soyo"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000008', null, 'authenticated', 'authenticated', 'local-vendor-5@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Maison Mpozo","phone":"+243810000005","neighborhood":"Mpozo"}', now(), now(), false, false),
  ('00000000-0000-4000-8000-000000000009', null, 'authenticated', 'authenticated', 'local-ambassador@matadistore.test', extensions.crypt('MatadiDemo2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ambassadeur démo","phone":"+243810000009","neighborhood":"Kinkanda"}', now(), now(), false, false)
on conflict (id) do nothing;

insert into auth.identities (user_id, provider_id, identity_data, provider, created_at, updated_at)
select u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email', now(), now()
from auth.users u
where u.email in (
  'local-admin@matadistore.test',
  'local-vendor@matadistore.test',
  'local-vendor-2@matadistore.test',
  'local-vendor-3@matadistore.test',
  'local-vendor-4@matadistore.test',
  'local-vendor-5@matadistore.test',
  'local-ambassador@matadistore.test',
  'local-driver@matadistore.test',
  'local-client@matadistore.test'
)
on conflict (provider_id, provider) do nothing;

update public.profiles set role = 'admin', is_approved = true
where id = '00000000-0000-4000-8000-000000000001';
update public.profiles set role = 'vendor', is_approved = true
where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set role = 'driver', is_approved = true
where id = '00000000-0000-4000-8000-000000000003';
update public.profiles set role = 'client', is_approved = true
where id = '00000000-0000-4000-8000-000000000004';
update public.profiles set role = 'vendor', is_approved = true
where id in (
  '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000006',
  '00000000-0000-4000-8000-000000000007',
  '00000000-0000-4000-8000-000000000008'
);
update public.profiles set role = 'ambassador', is_approved = true, ambassador_commission_rate = 0.02
where id = '00000000-0000-4000-8000-000000000009';

insert into public.shops (id, owner_id, name, description, neighborhood, zone, phone, whatsapp, is_active, is_premium, ambassador_id)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Marché Maman Sifa', 'Produits frais et essentiels du marché local.', 'Kinkanda', 'A', '+243810000001', '+243810000001', true, true, '00000000-0000-4000-8000-000000000009'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005', 'Pharmacie du Port', 'Conseils et produits de santé au cœur de Matadi.', 'Ville Basse', 'A', '+243810000002', '+243810000002', true, true, '00000000-0000-4000-8000-000000000009'),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000006', 'Style Nzanza', 'Mode et accessoires pour toute la famille.', 'Nzanza', 'A', '+243810000003', '+243810000003', true, false, null),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000007', 'Tech Soyo', 'Accessoires électroniques et équipement mobile.', 'Soyo', 'B', '+243810000004', '+243810000004', true, false, null),
  ('10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000008', 'Maison Mpozo', 'Les essentiels pour votre foyer.', 'Mpozo', 'C', '+243810000005', '+243810000005', true, false, null)
on conflict (id) do update set name = excluded.name, neighborhood = excluded.neighborhood,
  zone = excluded.zone, is_active = excluded.is_active, is_premium = excluded.is_premium,
  ambassador_id = excluded.ambassador_id;

insert into public.products (
  id, shop_id, category_id, name, description, price_usd, stock_qty, is_available, image_url
)
select seed.id, seed.shop_id, c.id, seed.name, seed.description, seed.price_usd, seed.stock_qty,
  seed.stock_qty > 0, seed.image_url
from (values
  ('20000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'alimentation', 'Riz parfumé — 5 kg', 'Riz parfumé de qualité, sac de 5 kg.', 8.50::numeric, 22, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'alimentation', 'Huile de palme — 1 L', 'Huile de palme locale, fraîche et naturelle.', 3.20::numeric, 14, 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000003'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'alimentation', 'Bananes plantain — régime', 'Plantains mûrs, sélectionnés au marché.', 4.00::numeric, 18, 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000004'::uuid, '10000000-0000-4000-8000-000000000002'::uuid, 'pharmacie', 'Trousse premiers soins', 'Essentiels pour les petits soins du quotidien.', 12.00::numeric, 7, 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000005'::uuid, '10000000-0000-4000-8000-000000000003'::uuid, 'mode', 'Chemise wax homme', 'Chemise en tissu wax, disponible en plusieurs tailles.', 18.00::numeric, 9, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000006'::uuid, '10000000-0000-4000-8000-000000000003'::uuid, 'beaute', 'Beurre de karité', 'Soin nourrissant naturel pour peau et cheveux.', 6.50::numeric, 11, 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000007'::uuid, '10000000-0000-4000-8000-000000000004'::uuid, 'electronique', 'Écouteurs Bluetooth', 'Écouteurs sans fil avec boîtier de recharge.', 15.00::numeric, 5, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=75'),
  ('20000000-0000-4000-8000-000000000008'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'maison', 'Lampe rechargeable', 'Éclairage LED pratique en cas de coupure.', 11.50::numeric, 0, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=75')
) as seed(id, shop_id, category_slug, name, description, price_usd, stock_qty, image_url)
join public.categories c on c.slug = seed.category_slug
on conflict (id) do update set price_usd = excluded.price_usd, stock_qty = excluded.stock_qty,
  is_available = excluded.is_available, image_url = excluded.image_url;
