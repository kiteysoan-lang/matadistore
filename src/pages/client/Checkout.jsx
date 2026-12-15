import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { useApp } from '../../context/AppContext.jsx';
import { formatMoney } from '../../utils/currency.js';
import { Button } from '../../components/UI.jsx';

const paymentOptions = [
  ['cash', 'Cash à la livraison'], ['mpesa', 'M-Pesa'], ['orange_money', 'Orange Money'],
  ['airtel_money', 'Airtel Money'], ['illicocash', 'Illicocash']
];

export default function Checkout() {
  const { cart, setCart, profile, isAuthenticated, settings, currency, isSupabaseConfigured } = useApp();
  const [form, setForm] = useState({ client_name: profile?.full_name || '', client_phone: profile?.phone || '', zone_id: '', landmark: '', payment_method: 'cash' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price_usd) * item.quantity, 0);
  const zone = useMemo(() => settings.delivery_zones.find((item) => item.id === form.zone_id), [settings.delivery_zones, form.zone_id]);
  const shopId = cart[0]?.shop_id;
  const { data: shopPayment, isLoading: isLoadingShopPayment, error: shopPaymentError } = useQuery({
    queryKey: ['checkout-shop-payment', shopId],
    enabled: Boolean(shopId),
    queryFn: async () => {
      if (!supabase) return { accepts_online_payment: cart[0]?.shop?.accepts_online_payment !== false };
      const { data, error: shopError } = await supabase.from('shops')
        .select('id,accepts_online_payment')
        .eq('id', shopId)
        .single();
      if (shopError) throw shopError;
      return data;
    }
  });
  const acceptsOnlinePayment = shopPayment?.accepts_online_payment === true;
  const availablePaymentOptions = acceptsOnlinePayment ? paymentOptions : paymentOptions.slice(0, 1);
  const patch = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!acceptsOnlinePayment && form.payment_method !== 'cash') {
      setForm((current) => ({ ...current, payment_method: 'cash' }));
    }
  }, [acceptsOnlinePayment, form.payment_method]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!cart.length) return setError('Votre panier est vide.');
    if (new Set(cart.map((item) => item.shop_id)).size > 1) return setError('Pour cette première version, chaque commande doit provenir d’une seule boutique. Retirez les autres boutiques de votre panier et passez une commande séparée.');
    if (isSupabaseConfigured && !isAuthenticated) return setError('Connectez-vous pour confirmer votre commande.');
    setSubmitting(true);
    try {
      if (supabase) {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!authData.user) throw new Error('Votre session a expiré. Reconnectez-vous.');
        const { data: order, error: orderError } = await supabase.rpc('create_order', {
          p_client_name: form.client_name.trim(),
          p_client_phone: form.client_phone.trim(),
          p_delivery_zone_id: zone.id,
          p_delivery_landmark: form.landmark.trim(),
          p_payment_method: form.payment_method,
          p_items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity }))
        });
        if (orderError) throw orderError;
        setCart([]);
        navigate('/commandes', { state: { confirmation: order.order_number } });
      } else {
        const order = { id: `demo-${Date.now()}`, order_number: `MAT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, status: 'pending_shop', client_name: form.client_name, client_phone: form.client_phone, delivery_landmark: form.landmark, payment_method: form.payment_method, subtotal_usd: subtotal, delivery_fee_usd: Number(zone.fee_usd), otp_code: String(Math.floor(Math.random() * 10000)).padStart(4, '0'), created_at: new Date().toISOString(), items: cart };
        const orders = JSON.parse(localStorage.getItem('matadi-demo-orders') || '[]');
        localStorage.setItem('matadi-demo-orders', JSON.stringify([order, ...orders]));
        setCart([]);
        navigate('/commandes', { state: { confirmation: order.order_number } });
      }
    } catch (submitError) {
      setError(submitError.message || 'La commande n’a pas pu être enregistrée.');
    } finally { setSubmitting(false); }
  }

  if (!cart.length) return <main className="mx-auto max-w-3xl px-4 py-10 text-center"><h1 className="text-2xl font-black">Votre panier est vide</h1><Link to="/" className="mt-3 inline-block text-brand-700">Retour au catalogue</Link></main>;
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <h1 className="mb-1 text-2xl font-black text-slate-900">Finaliser la commande</h1>
    <p className="mb-6 text-sm text-slate-500">Quelques détails et vos commerçants préparent votre commande.</p>
    {isSupabaseConfigured && !isAuthenticated && <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Pour finaliser votre commande, <Link to="/connexion" className="font-bold underline">connectez-vous</Link> ou créez un compte.</div>}
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Vos coordonnées</h2><div className="grid gap-4 sm:grid-cols-2">
          <label className="field-label">Nom complet<input required minLength="2" value={form.client_name} onChange={(e) => patch('client_name', e.target.value)} placeholder="Ex. Marie Lufungula" className="field-input" /></label>
          <label className="field-label">Téléphone<input required minLength="8" maxLength="20" type="tel" value={form.client_phone} onChange={(e) => patch('client_phone', e.target.value)} placeholder="+243 8…" className="field-input" /></label>
        </div></section>
        <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Lieu de livraison</h2><div className="grid gap-4 sm:grid-cols-2">
          <label className="field-label">Votre zone<select required value={form.zone_id} onChange={(e) => patch('zone_id', e.target.value)} className="field-input"><option value="">Choisir un quartier</option>{settings.delivery_zones.map((item) => <optgroup key={item.id} label={`${item.name} — ${item.neighborhoods_list.join(', ')}`}><option value={item.id}>{item.name} ({item.neighborhoods_list.join(', ')})</option></optgroup>)}</select></label>
          <label className="field-label">Repère précis<input required minLength="4" value={form.landmark} onChange={(e) => patch('landmark', e.target.value)} placeholder="Avenue, école ou point connu…" className="field-input" /></label>
        </div></section>
        <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-3 font-bold">Mode de paiement</h2><div className="grid gap-2 sm:grid-cols-2">{availablePaymentOptions.map(([value, label]) => <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${form.payment_method === value ? 'border-brand-700 bg-brand-50' : 'border-slate-200'}`}><input type="radio" name="payment" value={value} checked={form.payment_method === value} onChange={(e) => patch('payment_method', e.target.value)} />{label}</label>)}</div>{isLoadingShopPayment && <p className="mt-2 text-xs text-slate-500">Vérification des moyens de paiement de la boutique…</p>}{shopPaymentError && <p role="alert" className="mt-2 text-xs text-rose-700">Impossible de vérifier les paiements en ligne. Seul le cash est proposé : {shopPaymentError.message}</p>}{shopPayment && !acceptsOnlinePayment && <p className="mt-2 text-xs text-slate-500">Cette boutique n’accepte pas encore les paiements en ligne.</p>}</section>
      </div>
      <aside className="h-fit rounded-2xl bg-white p-5 shadow-card"><h2 className="font-bold">Résumé</h2><div className="mt-4 space-y-3 text-sm text-slate-600"><div className="flex justify-between"><span>Articles ({cart.length})</span><span>{formatMoney(subtotal, currency, settings.usd_to_cdf_rate)}</span></div><div className="flex justify-between"><span>Livraison {zone ? `(${zone.name})` : ''}</span><span>{zone ? formatMoney(Number(zone.fee_usd), currency, settings.usd_to_cdf_rate) : 'À définir'}</span></div></div><div className="my-4 border-t" /><div className="flex justify-between font-extrabold"><span>Total estimé</span><span>{formatMoney(subtotal + Number(zone?.fee_usd || 0), currency, settings.usd_to_cdf_rate)}</span></div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <Button type="submit" disabled={submitting || (isSupabaseConfigured && !isAuthenticated)} className="mt-5 w-full">{submitting ? 'Confirmation…' : 'Confirmer ma commande'}</Button>
        <p className="mt-3 text-center text-xs text-slate-400">La livraison est payable à réception pour le cash.</p>
      </aside>
    </form>
  </main>;
}
