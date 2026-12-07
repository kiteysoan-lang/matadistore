import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { formatMoney } from '../../utils/currency.js';
import { Button, EmptyState } from '../../components/UI.jsx';

export default function Cart() {
  const { cart, updateQuantity, currency, settings } = useApp();
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price_usd) * item.quantity, 0);
  if (!cart.length) return <main className="mx-auto max-w-5xl px-4 py-10"><EmptyState title="Votre panier est vide" message="Parcourez le catalogue et ajoutez vos trouvailles." /></main>;
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <h1 className="mb-6 text-2xl font-black text-slate-900">Votre panier <span className="text-base font-medium text-slate-400">({cart.reduce((n, item) => n + item.quantity, 0)})</span></h1>
    <div className="grid gap-5 md:grid-cols-[1fr_320px]">
      <div className="space-y-3">{cart.map((item) => <article key={item.id} className="flex gap-3 rounded-2xl bg-white p-3 shadow-card sm:gap-4 sm:p-4">
        <img src={item.image_url || '/logo.png'} alt="" className="h-24 w-24 rounded-xl bg-slate-100 object-cover" />
        <div className="min-w-0 flex-1"><h2 className="truncate font-bold text-slate-900">{item.name}</h2><p className="mt-1 text-sm text-slate-500">{formatMoney(Number(item.price_usd), currency, settings.usd_to_cdf_rate)}</p>
          <div className="mt-3 flex items-center gap-2"><button aria-label="Diminuer quantité" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="rounded-lg border p-1.5"><Minus size={14} /></button><span className="w-6 text-center text-sm font-bold">{item.quantity}</span><button aria-label="Augmenter quantité" disabled={item.quantity >= item.stock_qty} onClick={() => updateQuantity(item.id, item.quantity + 1)} className="rounded-lg border p-1.5 disabled:opacity-40"><Plus size={14} /></button></div>
        </div><button aria-label={`Supprimer ${item.name}`} onClick={() => updateQuantity(item.id, 0)} className="self-start rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={17} /></button>
      </article>)}</div>
      <aside className="h-fit rounded-2xl bg-white p-5 shadow-card"><h2 className="font-bold text-slate-900">Récapitulatif</h2><div className="mt-4 flex justify-between text-sm text-slate-600"><span>Sous-total</span><span>{formatMoney(subtotal, currency, settings.usd_to_cdf_rate)}</span></div><p className="mt-2 text-xs leading-5 text-slate-400">Les frais de livraison seront calculés selon votre quartier à l’étape suivante.</p><div className="my-4 border-t" /><div className="flex justify-between font-extrabold text-slate-900"><span>Total articles</span><span>{formatMoney(subtotal, currency, settings.usd_to_cdf_rate)}</span></div><Link to="/commande"><Button className="mt-5 w-full">Continuer la commande</Button></Link><Link to="/" className="mt-3 block text-center text-sm font-semibold text-brand-700">Continuer mes achats</Link></aside>
    </div>
  </main>;
}
