const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=75`;
const slugify = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const neighborhoods = ['Ville Basse', 'Kinkanda', 'Nzanza', 'Ville Haute', 'Soyo', 'Camp Molayi', 'Mpozo', 'Vuzi', 'Luangu'];
export const categories = [
  { id: 'food', name: 'Alimentation', slug: 'alimentation', icon: 'apple', commission_rate: 0.08 },
  { id: 'pharmacy', name: 'Pharmacie', slug: 'pharmacie', icon: 'pill', commission_rate: 0.06 },
  { id: 'fashion', name: 'Mode', slug: 'mode', icon: 'shirt', commission_rate: 0.12 },
  { id: 'beauty', name: 'Beauté', slug: 'beaute', icon: 'sparkles', commission_rate: 0.12 },
  { id: 'electronics', name: 'Électronique', slug: 'electronique', icon: 'headphones', commission_rate: 0.15 },
  { id: 'home', name: 'Maison', slug: 'maison', icon: 'house', commission_rate: 0.1 }
];
export const demoShops = [
  { id: 'shop-1', name: 'Marché Maman Sifa', neighborhood: 'Kinkanda', zone: 'A', description: 'Le meilleur du marché local', is_active: true, is_premium: true, accepts_online_payment: true, ambassador_id: 'demo-ambassador', phone: '+243810000001', whatsapp: '+243810000001' },
  { id: 'shop-2', name: 'Pharmacie du Port', neighborhood: 'Ville Basse', zone: 'A', description: 'Conseils et produits de santé', is_active: true, is_premium: true, accepts_online_payment: false, ambassador_id: 'demo-ambassador', phone: '+243810000002', whatsapp: '+243810000002' },
  { id: 'shop-3', name: 'Style Nzanza', neighborhood: 'Nzanza', zone: 'A', description: 'Mode pour toute la famille', is_active: true, accepts_online_payment: true, phone: '+243810000003', whatsapp: '+243810000003' },
  { id: 'shop-4', name: 'Tech Soyo', neighborhood: 'Soyo', zone: 'B', description: 'Accessoires et électronique', is_active: true, accepts_online_payment: false, phone: '+243810000004', whatsapp: '+243810000004' },
  { id: 'shop-5', name: 'Maison Mpozo', neighborhood: 'Mpozo', zone: 'C', description: 'Les essentiels de la maison', is_active: true, accepts_online_payment: true, phone: '+243810000005', whatsapp: '+243810000005' }
].map((shop) => ({ ...shop, slug: slugify(shop.name) }));
export const demoProducts = [
  { id: 'p1', shop_id: 'shop-1', category_id: 'food', name: 'Riz parfumé — 5 kg', description: 'Riz parfumé de qualité, sac de 5 kg.', price_usd: 8.5, stock_qty: 22, is_available: true, image_url: image('photo-1586201375761-83865001e31c'), category: categories[0] },
  { id: 'p2', shop_id: 'shop-1', category_id: 'food', name: 'Huile de palme — 1 L', description: 'Huile de palme locale, fraîche et naturelle.', price_usd: 3.2, stock_qty: 14, is_available: true, image_url: image('photo-1474979266404-7eaacbcd87c5'), category: categories[0] },
  { id: 'p3', shop_id: 'shop-2', category_id: 'pharmacy', name: 'Trousse premiers soins', description: 'Essentiels pour les petits soins du quotidien.', price_usd: 12, stock_qty: 7, is_available: true, image_url: image('photo-1603398938378-e54eab446dde'), category: categories[1] },
  { id: 'p4', shop_id: 'shop-3', category_id: 'fashion', name: 'Chemise wax homme', description: 'Chemise en tissu wax, disponible en plusieurs tailles.', price_usd: 18, stock_qty: 9, is_available: true, image_url: image('photo-1598033129183-c4f50c736f10'), category: categories[2] },
  { id: 'p5', shop_id: 'shop-4', category_id: 'electronics', name: 'Écouteurs Bluetooth', description: 'Écouteurs sans fil avec boîtier de recharge.', price_usd: 15, stock_qty: 5, is_available: true, image_url: image('photo-1505740420928-5e560c06d30e'), category: categories[4] },
  { id: 'p6', shop_id: 'shop-5', category_id: 'home', name: 'Lampe rechargeable', description: 'Éclairage LED pratique en cas de coupure.', price_usd: 11.5, stock_qty: 0, is_available: false, image_url: image('photo-1507473885765-e6ed057f782c'), category: categories[5] },
  { id: 'p7', shop_id: 'shop-1', category_id: 'food', name: 'Bananes plantain — régime', description: 'Plantains mûrs, sélectionnés au marché.', price_usd: 4, stock_qty: 18, is_available: true, image_url: image('photo-1603833665858-e61d17a86224'), category: categories[0] },
  { id: 'p8', shop_id: 'shop-3', category_id: 'beauty', name: 'Beurre de karité', description: 'Soin nourrissant naturel pour peau et cheveux.', price_usd: 6.5, stock_qty: 11, is_available: true, image_url: image('photo-1608248543803-ba4f8c70ae0b'), category: categories[3] }
].map((product) => ({ ...product, image_urls: [product.image_url], shop: demoShops.find((shop) => shop.id === product.shop_id) }));

export const defaultSettings = {
  usd_to_cdf_rate: 2850,
  homepage_banner_url: '/images/ms-banner.jpeg',
  delivery_zones: [
    { id: 'zone-a', name: 'Zone A', neighborhoods_list: ['Ville Basse', 'Kinkanda', 'Nzanza'], fee_usd: 1.5, driver_share_usd: 1.2, platform_share_usd: 0.3 },
    { id: 'zone-b', name: 'Zone B', neighborhoods_list: ['Ville Haute', 'Soyo', 'Camp Molayi'], fee_usd: 2.5, driver_share_usd: 2, platform_share_usd: 0.5 },
    { id: 'zone-c', name: 'Zone C', neighborhoods_list: ['Mpozo', 'Vuzi', 'Luangu'], fee_usd: 4, driver_share_usd: 3.2, platform_share_usd: 0.8 }
  ]
};
