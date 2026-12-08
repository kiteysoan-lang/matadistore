import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, ShoppingBag, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatMoney } from '../utils/currency.js';
import { demoShops } from '../data/demo.js';
import { getShopPath } from '../utils/shops.js';

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = variant === 'secondary'
    ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
    : variant === 'ghost'
      ? 'bg-transparent text-slate-600 hover:bg-slate-100'
      : variant === 'danger'
        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
        : 'bg-brand-900 text-white hover:bg-brand-700';
  return <button className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...props}>{children}</button>;
}

export function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-emerald-700">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ProductCard({ product, onAdd }) {
  const { currency, settings } = useApp();
  const shop = product.shop || demoShops.find((item) => item.id === product.shop_id);
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card transition hover:-translate-y-0.5">
      <Link to={`/produit/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <img src={product.image_url || '/logo.png'} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        {!product.is_available && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-500">Indisponible</span>}
      </Link>
      <div className="p-3.5">
        <p className="mb-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{shop?.neighborhood || 'Matadi'}</p>
        <Link to={`/produit/${product.id}`} className="line-clamp-1 font-bold text-slate-900 hover:text-brand-700">{product.name}</Link>
        {shop ? <Link to={getShopPath(shop)} className="mt-1 block truncate text-xs text-slate-500 hover:text-brand-700">{shop.name}</Link>
          : <p className="mt-1 text-xs text-slate-500">Boutique locale</p>}
        <div className="mt-3 flex items-center justify-between gap-2">
          <strong className="text-brand-900">{formatMoney(Number(product.price_usd), currency, settings.usd_to_cdf_rate)}</strong>
          <button onClick={() => onAdd(product)} disabled={!product.is_available || product.stock_qty < 1} aria-label={`Ajouter ${product.name} au panier`} className="rounded-xl bg-brand-50 p-2 text-brand-900 hover:bg-brand-100 disabled:opacity-40"><ShoppingBag size={17} /></button>
        </div>
      </div>
    </article>
  );
}

export function EmptyState({ title, message, to = '/', action = 'Explorer le catalogue' }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
    <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-900"><ShoppingBag /></div>
    <h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{message}</p>
    <Link to={to} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-700">{action}<ArrowRight size={15} /></Link>
  </div>;
}

export function SkeletonBlock({ className = '' }) {
  return <span aria-hidden="true" className={`block animate-pulse bg-slate-200 motion-reduce:animate-none ${className}`} />;
}

function ProductCardSkeleton() {
  return <div className="border border-slate-100 bg-white p-3">
    <SkeletonBlock className="aspect-[4/3] w-full" />
    <SkeletonBlock className="mt-3 h-3 w-1/3" />
    <SkeletonBlock className="mt-2 h-4 w-4/5" />
    <SkeletonBlock className="mt-4 h-5 w-2/5" />
  </div>;
}

export function ProductGridSkeleton({ count = 8 }) {
  return <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: count }, (_, index) => <ProductCardSkeleton key={index} />)}
  </div>;
}

export function ListSkeleton({ count = 3 }) {
  return <div role="status" className="space-y-3">
    <span className="sr-only">Chargement du contenu…</span>
    {Array.from({ length: count }, (_, index) => <div aria-hidden="true" key={index} className="border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-4">
        <SkeletonBlock className="h-4 w-2/5" />
        <SkeletonBlock className="h-5 w-20" />
      </div>
      <SkeletonBlock className="mt-3 h-3 w-3/5" />
      <SkeletonBlock className="mt-2 h-3 w-4/5" />
    </div>)}
  </div>;
}

export function DashboardSkeleton({ label = 'Chargement de votre espace…' }) {
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6" role="status">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true">
      <SkeletonBlock className="h-3 w-36" />
      <SkeletonBlock className="mt-3 h-8 w-64 max-w-full" />
      <SkeletonBlock className="mt-2 h-4 w-96 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="border border-slate-100 bg-white p-4">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="mt-4 h-7 w-2/3" />
        </div>)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="border border-slate-100 bg-white p-5">
          <SkeletonBlock className="h-5 w-2/5" />
          {Array.from({ length: 4 }, (_, row) => <SkeletonBlock key={row} className="mt-4 h-10 w-full" />)}
        </div>)}
      </div>
    </div>
  </main>;
}

export function PageLoadingSkeleton({ label = 'Chargement de la page…' }) {
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6" role="status">
    <span className="sr-only">{label}</span>
    <SkeletonBlock aria-hidden="true" className="h-8 w-64 max-w-full" />
    <SkeletonBlock aria-hidden="true" className="mt-3 h-4 w-96 max-w-full" />
    <div aria-hidden="true" className="mt-8 grid gap-5 md:grid-cols-2">
      <SkeletonBlock className="h-56 w-full" />
      <div><SkeletonBlock className="h-6 w-3/4" /><SkeletonBlock className="mt-4 h-4 w-full" /><SkeletonBlock className="mt-2 h-4 w-5/6" /><SkeletonBlock className="mt-8 h-11 w-40" /></div>
    </div>
  </main>;
}

export function LoadingState({ label = 'Chargement des produits…', variant = 'catalog' }) {
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6" role="status">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true">
      {variant === 'product' ? <>
        <SkeletonBlock className="mb-5 h-4 w-36" />
        <div className="grid gap-7 md:grid-cols-2">
          <SkeletonBlock className="aspect-square w-full" />
          <div><SkeletonBlock className="h-7 w-4/5" /><SkeletonBlock className="mt-4 h-4 w-2/5" /><SkeletonBlock className="mt-8 h-8 w-1/3" /><SkeletonBlock className="mt-5 h-20 w-full" /><SkeletonBlock className="mt-8 h-12 w-44" /></div>
        </div>
      </> : variant === 'store' ? <>
        <SkeletonBlock className="h-40 w-full sm:h-56" />
        <SkeletonBlock className="mt-6 h-7 w-64 max-w-full" />
        <div className="mt-5"><ProductGridSkeleton count={4} /></div>
      </> : <>
        <SkeletonBlock className="h-8 w-64 max-w-full" />
        <SkeletonBlock className="mt-3 h-4 w-96 max-w-full" />
        <div className="mt-8"><ProductGridSkeleton /></div>
      </>}
    </div>
  </main>;
}

export function StatusPill({ status }) {
  const colors = {
    pending_shop: 'bg-amber-50 text-amber-800',
    preparing: 'bg-sky-50 text-sky-800',
    out_for_delivery: 'bg-violet-50 text-violet-800',
    delivered: 'bg-emerald-50 text-emerald-800',
    cancelled: 'bg-rose-50 text-rose-800'
  };
  const labels = { pending_shop: 'À confirmer', preparing: 'En préparation', out_for_delivery: 'En livraison', delivered: 'Livrée', cancelled: 'Annulée' };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${colors[status] || 'bg-slate-100 text-slate-600'}`}>{labels[status] || status}</span>;
}

export function Rating() {
  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600"><Star size={13} fill="currentColor" />4,8</span>;
}
