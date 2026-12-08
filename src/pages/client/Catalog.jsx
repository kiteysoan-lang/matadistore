import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Store, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { useCatalog } from '../../hooks/useCatalog.js';
import { Button, LoadingState, ProductCard } from '../../components/UI.jsx';
import PremiumCarousel from '../../components/PremiumCarousel.jsx';

export default function Catalog() {
  const { addToCart, settings } = useApp();
  const { data, isLoading, error } = useCatalog();
  if (isLoading) return <LoadingState />;
  const products = data?.products || [];
  return <div>
    <section className="relative isolate overflow-hidden bg-cover bg-center text-white" style={{ backgroundImage: `url("${settings.homepage_banner_url || '/images/ms-banner.jpeg'}")` }}>
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-brand-900/65 to-brand-900/35" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 md:py-20">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 text-xs font-semibold"><span className="h-2 w-2 bg-emerald-400" />Vos commerces de proximité, en ligne</div>
          <h1 className="max-w-2xl text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl">Matadi fait ses courses.<br /><span className="text-emerald-300">On vous livre.</span></h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">Découvrez les boutiques de votre quartier et recevez vos essentiels à domicile, simplement et en toute confiance.</p>
          <Link to="/search" className="mt-7 flex max-w-xl items-center gap-3 border border-white/30 bg-white px-4 py-3 text-left text-sm text-slate-500 hover:bg-slate-50">
            <Search size={18} /><span className="flex-1">Rechercher un produit ou une boutique…</span><span className="bg-brand-900 px-4 py-2 font-bold text-white">Rechercher</span>
          </Link>
        </div>
      </div>
    </section>
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid grid-cols-3 gap-3 py-5 sm:gap-5 sm:py-7">
        {[{ icon: Store, label: 'Boutiques locales' }, { icon: Truck, label: 'Livraison quartier' }, { icon: ShieldCheck, label: 'Paiement à la livraison' }].map(({ icon: Icon, label }) => <div key={label} className="flex items-center justify-center gap-2 bg-white p-3 text-center text-[11px] font-bold text-slate-700 shadow-card sm:justify-start sm:gap-3 sm:px-4 sm:text-sm"><span className="grid h-8 w-8 shrink-0 place-items-center bg-brand-50 text-brand-700"><Icon size={17} /></span>{label}</div>)}
      </div>
      {error && <p role="alert" className="mb-4 bg-rose-50 p-3 text-sm text-rose-700">Le catalogue n’a pas pu être chargé : {error.message}</p>}
      {data?.offline && <p role="status" className="mb-4 bg-amber-50 p-3 text-xs text-amber-900">Mode hors ligne : les données affichées sont enregistrées localement.</p>}
      <PremiumCarousel products={products} onAdd={addToCart} />
      <section className="py-7 pb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Le marché de Matadi</p><h2 className="mt-1 text-2xl font-black text-slate-900">À découvrir</h2></div>
          <Link to="/search" className="text-sm font-bold text-brand-700">Parcourir les {products.length} produits</Link>
        </div>
        {products.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.slice(0, 8).map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} />)}</div>
          : <p className="bg-white py-10 text-center text-sm text-slate-500">Aucun produit disponible pour le moment.</p>}
        <div className="mt-8 bg-emerald-50 px-5 py-5 sm:flex sm:items-center sm:justify-between"><div><p className="font-bold text-emerald-950">Vous avez une boutique à Matadi ?</p><p className="mt-1 text-sm text-emerald-800">Rejoignez le réseau et vendez dans toute la ville.</p></div><Button onClick={() => window.location.assign('/connexion')} variant="secondary" className="mt-4 sm:mt-0">Devenir partenaire</Button></div>
      </section>
    </div>
  </div>;
}
