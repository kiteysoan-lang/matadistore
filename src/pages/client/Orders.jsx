import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageCircle, PackageCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, EmptyState, StatusPill } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import { orderStatusLabel } from '../../utils/format.js';
import { getShopPath } from '../../utils/shops.js';

async function loadOrders(profile) {
  if (!supabase) {
    try { return JSON.parse(localStorage.getItem('matadi-demo-orders') || '[]'); }
    catch (error) {
      console.warn('Impossible de lire les commandes de démonstration:', error);
      return [];
    }
  }
  if (!profile) return [];
  const { data, error } = await supabase.from('orders')
    .select('id,order_number,client_name,client_phone,delivery_landmark,payment_method,payment_status,status,subtotal_usd,delivery_fee_usd,created_at,delivery_zone:delivery_zones(name),order_items(id,quantity,product:products(name,image_url),shop:shops(name,slug,phone,whatsapp)),disputes:order_disputes(id,status)')
    .eq('client_id', profile.id).order('created_at', { ascending: false });
  if (error) throw error;
  return Promise.all((data || []).map(async (order) => {
    if (['delivered', 'cancelled'].includes(order.status)) return order;
    const { data: otp, error: otpError } = await supabase.rpc('get_client_order_otp', { target_order_id: order.id });
    if (otpError) throw otpError;
    return { ...order, otp_code: otp };
  }));
}

export default function Orders() {
  const { profile, settings, currency, isAuthenticated } = useApp();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [disputeOrderId, setDisputeOrderId] = useState('');
  const [disputeDescription, setDisputeDescription] = useState('');
  const [disputeMessage, setDisputeMessage] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);
  const { data: orders = [], isLoading, error } = useQuery({ queryKey: ['orders', profile?.id], queryFn: () => loadOrders(profile), enabled: !supabase || Boolean(profile), refetchInterval: supabase ? 20000 : false });
  async function submitDispute(event) {
    event.preventDefault();
    if (!supabase || !disputeOrderId) { setDisputeMessage('Le signalement nécessite un compte connecté.'); return; }
    setSubmittingDispute(true); setDisputeMessage('');
    const { error: disputeError } = await supabase.rpc('create_order_dispute', { target_order_id: disputeOrderId, dispute_description: disputeDescription });
    if (disputeError) setDisputeMessage(disputeError.message);
    else {
      setDisputeMessage('Votre signalement a été transmis à Matadi Store.');
      setDisputeOrderId(''); setDisputeDescription('');
      queryClient.invalidateQueries({ queryKey: ['orders', profile.id] });
    }
    setSubmittingDispute(false);
  }

  async function cancelOrder(orderId) {
    if (!window.confirm('Annuler cette commande ?')) return;
    if (!window.confirm('Annuler cette commande ?')) return;
    if (!supabase) {
      const demoOrders = JSON.parse(localStorage.getItem('matadi-demo-orders') || '[]');
      localStorage.setItem('matadi-demo-orders', JSON.stringify(demoOrders.map((order) => order.id === orderId ? { ...order, status: 'cancelled' } : order)));
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      return;
    }
    const { error: cancelError } = await supabase.rpc('request_order_cancellation', { target_order_id: orderId });
    if (cancelError) setDisputeMessage(cancelError.message);
    else queryClient.invalidateQueries({ queryKey: ['orders', profile.id] });
  }
  useEffect(() => {
    if (!supabase || !profile) return undefined;
    const channel = supabase.channel(`orders-${profile.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `client_id=eq.${profile.id}` }, () => queryClient.invalidateQueries({ queryKey: ['orders', profile.id] })).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profile, queryClient]);
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    {location.state?.confirmation && <div role="status" className="mb-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900"><CheckCircle2 /><div><p className="font-bold">Commande confirmée</p><p className="text-sm">Référence {location.state.confirmation}</p></div></div>}
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Votre activité</p><h1 className="mt-1 text-2xl font-black text-slate-900">Mes commandes</h1></div>{profile?.role === 'client' && <Link to="/partenariat" className="text-sm font-bold text-brand-700 hover:text-brand-900">Devenir partenaire ou ambassadeur →</Link>}</div>
    {!isAuthenticated && supabase && <div className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Connectez-vous pour retrouver vos commandes.<Link className="ml-1 font-bold underline" to="/connexion">Connexion</Link></div>}
    {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Impossible de charger vos commandes : {error.message}</p>}
    {isLoading ? <p className="py-10 text-center text-slate-500">Chargement…</p> : orders.length === 0 ? <EmptyState title="Pas encore de commande" message="Vos achats récents apparaîtront ici." /> : <div className="space-y-4">{orders.map((order) => {
      const items = order.order_items || order.items || [];
      const shops = [...new Map(items.filter((item) => item.shop).map((item) => [item.shop.id || item.shop.name, item.shop])).values()];
      const shopNames = [...new Set(items.filter((item) => !item.shop).map((item) => item.shop_name).filter(Boolean))];
      const whatsappNumber = (items[0]?.shop?.whatsapp || items[0]?.shop?.phone || '').replace(/\D/g, '');
      return <article key={order.id} className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-extrabold text-slate-900">{order.order_number}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.created_at).toLocaleString('fr-FR')}</p></div><StatusPill status={order.status} /></div>
        <div className="my-4 border-t" />
        <div className="flex flex-wrap justify-between gap-3 text-sm"><div><p className="font-semibold text-slate-800">{items.map((item) => `${item.quantity} × ${item.product?.name || item.name}`).join(', ')}</p><p className="mt-1 flex flex-wrap gap-x-1 text-xs text-slate-500">{shops.length ? shops.map((shop, index) => <span key={shop.id || shop.name}>{index > 0 && ', '}<Link to={getShopPath(shop)} className="font-semibold text-brand-700">{shop.name}</Link></span>) : shopNames.join(', ') || 'Boutique locale'} · {order.delivery_zone?.name || 'Livraison locale'}</p><p className="mt-1 text-xs text-slate-500">Repère : {order.delivery_landmark}</p></div><div className="text-right"><p className="font-extrabold text-brand-900">{formatMoney(Number(order.subtotal_usd) + Number(order.delivery_fee_usd), currency, settings.usd_to_cdf_rate)}</p><p className="text-xs text-slate-500">{orderStatusLabel(order.status)}</p></div></div>
        {order.otp_code && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">Code à communiquer au livreur : <strong className="ml-1 font-mono text-lg tracking-[.2em]">{order.otp_code}</strong></p>}
        <div className="mt-4 flex flex-wrap gap-2">{whatsappNumber && <a href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Bonjour, je contacte au sujet de la commande ${order.order_number}`)}`} target="_blank" rel="noreferrer"><Button variant="secondary"><MessageCircle size={16} />Contacter la boutique</Button></a>}
          {order.status === 'pending_shop' && <Button variant="danger" onClick={() => cancelOrder(order.id)}>Annuler ma commande</Button>}
          {['out_for_delivery', 'delivered', 'cancelled'].includes(order.status) && <Button variant="secondary" onClick={() => setDisputeOrderId(disputeOrderId === order.id ? '' : order.id)}>{order.disputes?.length ? `Signalement ${order.disputes[0].status}` : 'Signaler un problème'}</Button>}
          {order.status === 'delivered' && <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 text-sm font-bold text-emerald-800"><PackageCheck size={16} />Livraison terminée</span>}</div>
        {disputeOrderId === order.id && !order.disputes?.length && <form onSubmit={submitDispute} className="mt-4 rounded-xl bg-slate-50 p-3"><label className="field-label">Décrivez le problème (10 à 1 500 caractères)<textarea required minLength="10" maxLength="1500" value={disputeDescription} onChange={(event) => setDisputeDescription(event.target.value)} className="field-input" rows="3" /></label><Button type="submit" disabled={submittingDispute} className="mt-3">{submittingDispute ? 'Envoi…' : 'Transmettre le signalement'}</Button></form>}
      </article>;
    })}</div>}
    {disputeMessage && <p role="status" className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{disputeMessage}</p>}
  </main>;
}
