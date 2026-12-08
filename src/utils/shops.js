export function slugifyShopName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getShopSlug(shop) {
  return shop?.slug || slugifyShopName(shop?.name);
}

export function getShopPath(shop) {
  const slug = getShopSlug(shop);
  return slug ? `/${encodeURIComponent(slug)}` : '/';
}
