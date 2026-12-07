import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, SlidersHorizontal, Truck, ShieldCheck, Store } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { categories as demoCategories, demoProducts, demoShops } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, LoadingState, ProductCard } from '../../components/UI.jsx';
import CategoryIcon from '../../components/CategoryIcon.jsx';

async function loadCatalog() {
  if (!supabase) return { products: demoProducts, categories: demoCategories, shops: demoShops };
  try {
    const [productResponse, categoryResponse, shopResponse] = await Promise.all([
      supabase.from('products').select('*, category:categories(*), shop:shops(*)').eq('is_available', true).gt('stock_qty', 0).limit(100),
      supabase.from('categories').select('*').order('name'),
      supabase.from('shops').select('id,name,neighborhood,zone').eq('is_active', true)
    ]);
    if (productResponse.error) throw productResponse.error;
    if (categoryResponse.error) throw categoryResponse.error;
    if (shopResponse.error) throw shopResponse.error;
    const result = { products: productResponse.data || [], categories: categoryResponse.data || [], shops: shopResponse.data || [] };
    try { localStorage.setItem('matadi-public-catalog', JSON.stringify({ saved_at: Date.now(), ...result })); }
    catch (storageError) { console.warn('Le catalogue ne peut pas être conservé hors ligne:', storageError); }
    return result;
  } catch (error) {
    const cached = localStorage.getItem('matadi-public-catalog');
    if (cached) {
      const saved = JSON.parse(cached);
      if (Date.now() - saved.saved_at < 7 * 24 * 60 * 60 * 1000) return { ...saved, offline: true };
    }
    throw error;
  }
}

export default function Catalog() {
  const { addToCart } = useApp();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [neighborhood, setNeighborhood] = useState('all');
  const { data, isLoading, error } = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase.channel('public-catalogue')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => queryClient.invalidateQueries({ queryKey: ['catalog'] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);
  const products = useMemo(() => (data?.products || []).filter((product) => {
    const shop = product.shop || data.shops.find((item) => item.id === product.shop_id);
    const searchMatch = `${product.name} ${product.description} ${shop?.name || ''}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'));
    return searchMatch && (category === 'all' || (product.category_id === category || product.category?.slug === category))
      && (neighborhood === 'all' || shop?.neighborhood === neighborhood);
  }), [data, search, category, neighborhood]);

  if (isLoading) return <LoadingState />;
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-[#164e86] to-[#1d6997] text-white">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[1.2fr_.8fr] md:py-20">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><span className="h-2 w-2 rounded-full bg-emerald-400" />Vos commerces de proximité, en ligne</div>
            <h1 className="max-w-2xl text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl">Matadi fait ses courses.<br /><span className="text-emerald-300">On vous livre.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">Découvrez les boutiques de votre quartier et recevez vos essentiels à domicile, simplement et en toute confiance.</p>
            <a href="#catalogue" className="mt-7 inline-flex items-center rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-400">Explorer les produits</a>
          </div>
          <div className="hidden justify-self-end md:block"><img src="/logo.png" alt="" className="h-64 w-64 rounded-[2rem] bg-white/95 p-3 object-contain shadow-2xl" /></div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-3 gap-3 py-5 sm:gap-5 sm:py-7">
          {[{ icon: Store, label: 'Boutiques locales' }, { icon: Truck, label: 'Livraison quartier' }, { icon: ShieldCheck, label: 'Paiement à la livraison' }].map(({ icon: Icon, label }) => <div key={label} className="flex items-center justify-center gap-2 rounded-xl bg-white p-3 text-center text-[11px] font-bold text-slate-700 shadow-card sm:justify-start sm:gap-3 sm:px-4 sm:text-sm"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon size={17} /></span>{label}</div>)}
        </div>
        <section id="catalogue" className="scroll-mt-24 py-3 pb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Le marché de Matadi</p><h2 className="mt-1 text-2xl font-black text-slate-900">Trouvez votre bonheur</h2></div>
            <p className="text-sm text-slate-500">{products.length} produit{products.length === 1 ? '' : 's'} disponible{products.length === 1 ? '' : 's'}</p>
          </div>
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3"><Search size={18} className="text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un produit, une boutique…" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" /></label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3"><SlidersHorizontal size={15} className="text-slate-500" /><select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full bg-transparent py-3 text-sm outline-none"><option value="all">Toutes catégories</option>{data.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <select value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none"><option value="all">Tous les quartiers</option>{[...new Set(data.shops.map((shop) => shop.neighborhood))].map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setCategory('all')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${category === 'all' ? 'bg-brand-900 text-white' : 'bg-white text-slate-600'}`}>Tout voir</button>
            {data.categories.map((item) => <button key={item.id} onClick={() => setCategory(item.id)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${category === item.id ? 'bg-brand-900 text-white' : 'bg-white text-slate-600'}`}><CategoryIcon name={item.icon} size={15} />{item.name}</button>)}
          </div>
          {data.offline && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Mode hors ligne : catalogue enregistré le {new Date(data.saved_at).toLocaleDateString('fr-FR')}. Vérifiez la disponibilité à la reconnexion.</p>}
          {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Le catalogue n’a pas pu être chargé : {error.message}</p>}
          {products.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} />)}</div>
            : <div className="rounded-2xl bg-white py-14 text-center text-sm text-slate-500">Aucun produit ne correspond à ces filtres.</div>}
          <div className="mt-8 rounded-2xl bg-emerald-50 px-5 py-5 sm:flex sm:items-center sm:justify-between"><div><p className="font-bold text-emerald-950">Vous avez une boutique à Matadi ?</p><p className="mt-1 text-sm text-emerald-800">Rejoignez le réseau et vendez dans toute la ville.</p></div><Button onClick={() => window.location.assign('/connexion') } variant="secondary" className="mt-4 sm:mt-0">Devenir partenaire</Button></div>
        </section>
      </div>
    </div>
  );
}
