import { Link } from 'react-router-dom';
import { ArrowRight, LoaderCircle, MapPin, ShoppingBag, Star } from 'lucide-react';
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

export function LoadingState({ label = 'Chargement…' }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18} />{label}</div>;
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
