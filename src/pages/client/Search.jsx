import { useMemo, useState } from 'react';
import { Search as SearchIcon, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { useCatalog } from '../../hooks/useCatalog.js';
import { LoadingState, ProductCard } from '../../components/UI.jsx';
import CategoryIcon from '../../components/CategoryIcon.jsx';

export default function Search() {
  const { addToCart } = useApp();
  const { data, isLoading, error } = useCatalog();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [shopId, setShopId] = useState('all');
  const [neighborhood, setNeighborhood] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const products = useMemo(() => (data?.products || []).filter((product) => {
    const shop = product.shop || data.shops.find((item) => item.id === product.shop_id);
    const searchMatch = `${product.name} ${product.description || ''} ${shop?.name || ''}`.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'));
    const categoryMatch = category === 'all' || product.category_id === category || product.category?.slug === category;
    const price = Number(product.price_usd);
    return searchMatch && categoryMatch && (shopId === 'all' || product.shop_id === shopId)
      && (neighborhood === 'all' || shop?.neighborhood === neighborhood)
      && (!minPrice || price >= Number(minPrice)) && (!maxPrice || price <= Number(maxPrice));
  }), [data, query, category, shopId, neighborhood, minPrice, maxPrice]);
  if (isLoading) return <LoadingState />;
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-emerald-700"><SlidersHorizontal size={15} />Explorer les commerces</p>
    <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">Recherche</h1>
    <div className="mt-5 grid gap-3 bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex items-center gap-2 border border-slate-200 px-3"><SearchIcon size={17} className="shrink-0 text-slate-400" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Produit ou boutique…" className="min-w-0 flex-1 py-3 text-sm outline-none" /></label>
      <label className="flex items-center gap-2 border border-slate-200 px-3"><CategoryIcon name={data.categories.find((item) => item.id === category)?.icon} size={16} /><select aria-label="Catégorie" value={category} onChange={(event) => setCategory(event.target.value)} className="w-full bg-white py-3 text-sm outline-none"><option value="all">Toutes les catégories</option>{data.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <select aria-label="Boutique" value={shopId} onChange={(event) => setShopId(event.target.value)} className="border border-slate-200 bg-white px-3 py-3 text-sm"><option value="all">Toutes les boutiques</option>{data.shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}</option>)}</select>
      <select aria-label="Quartier" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} className="border border-slate-200 bg-white px-3 py-3 text-sm"><option value="all">Tous les quartiers</option>{[...new Set(data.shops.map((shop) => shop.neighborhood))].map((item) => <option key={item}>{item}</option>)}</select>
      <label className="flex items-center gap-2 border border-slate-200 px-3 py-2 text-xs text-slate-500">Prix min. $<input aria-label="Prix minimum en USD" type="number" min="0" step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} className="w-full py-1 text-sm text-slate-900 outline-none" /></label>
      <label className="flex items-center gap-2 border border-slate-200 px-3 py-2 text-xs text-slate-500">Prix max. $<input aria-label="Prix maximum en USD" type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} className="w-full py-1 text-sm text-slate-900 outline-none" /></label>
    </div>
    {error && <p role="alert" className="mt-4 bg-rose-50 p-3 text-sm text-rose-700">La recherche a échoué : {error.message}</p>}
    <div className="my-5 flex items-center justify-between"><h2 className="font-bold text-slate-900">Résultats</h2><p className="text-sm text-slate-500">{products.length} produit{products.length === 1 ? '' : 's'}</p></div>
    {products.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} />)}</div>
      : <p className="bg-white py-14 text-center text-sm text-slate-500">Aucun produit ne correspond à ces critères.</p>}
  </main>;
}
