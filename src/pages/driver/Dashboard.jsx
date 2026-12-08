import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Phone, MessageCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, PageTitle, StatusPill } from '../../components/UI.jsx';
import { demoShops } from '../../data/demo.js';
import { formatPhone } from '../../utils/format.js';
import { getShopPath } from '../../utils/shops.js';
import { Link } from 'react-router-dom';

async function loadDriver(profile) {
  if (!supabase || profile?.id?.startsWith('demo-')) {
    const demoOrders = JSON.parse(localStorage.getItem('matadi-demo-orders') || '[]');
    return demoOrders.map((order) => ({ ...order, delivery_zone: { name: 'Zone A' }, order_items: [{ shop: demoShops[0] }] }));
  }
  const { data, error } = await supabase.from('orders')
    .select('id,order_number,client_name,client_phone,delivery_landmark,payment_method,payment_status,status,created_at,driver_id,delivery_zone:delivery_zones(name),order_items(id,shop:shops(name,slug,neighborhood,phone,whatsapp))')
    .or(`driver_id.eq.${profile.id},and(driver_id.is.null,status.eq.preparing)`).in('status', ['preparing', 'out_for_delivery']).order('created_at');
  if (error) throw error;
  return data || [];
}

export default function DriverDashboard() {
  const { profile } = useApp();
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading, error } = useQuery({ queryKey: ['driver', profile?.id], queryFn: () => loadDriver(profile), enabled: Boolean(profile), refetchInterval: supabase ? 20000 : false });
  const [codes, setCodes] = useState({});
  const [cashConfirmed, setCashConfirmed] = useState({});
  const [message, setMessage] = useState('');
  async function complete(order) {
    setMessage('');
    if (!supabase || profile?.id?.startsWith('demo-')) { setMessage('Cette course est une démonstration. La validation réelle nécessite Supabase.'); return; }
    const { error: updateError } = await supabase.rpc('confirm_delivery', {
      target_order_id: order.id,
      submitted_otp: codes[order.id] || '',
      cash_collected: Boolean(cashConfirmed[order.id])
    });
    if (updateError) setMessage(updateError.message);
    else { setMessage(`Commande ${order.order_number} livrée.`); queryClient.invalidateQueries({ queryKey: ['driver', profile.id] }); }
  }
  if (!supabase && !profile?.is_approved) return <main className="mx-auto max-w-4xl px-4 py-12"><div className="rounded-2xl bg-amber-50 p-6"><h1 className="text-xl font-bold">Espace livreur démo</h1><p className="mt-2 text-sm">La liste de courses et le code OTP sont accessibles aux livreurs approuvés dans la version connectée.</p></div></main>;
  if (isLoading) return <p className="py-16 text-center text-slate-500">Chargement des courses…</p>;
  if (error) return <p role="alert" className="p-8 text-rose-700">Impossible de charger les courses : {error.message}</p>;
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <PageTitle eyebrow="Réseau de livraison" title="Mes courses" description="Récupérez les commandes et confirmez la remise au client avec son code OTP." />
    {!profile?.is_approved && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Votre compte livreur est en attente d’approbation.</p>}
    {message && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{message}</p>}
    {orders.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center shadow-card"><MapPin className="mx-auto text-slate-300" /><p className="mt-3 font-bold">Aucune course assignée</p><p className="mt-1 text-sm text-slate-500">Les nouvelles affectations apparaîtront ici.</p></div> : <div className="space-y-4">{orders.map((order) => {
      const shop = order.order_items?.[0]?.shop || demoShops[0];
      return <article key={order.id} className="rounded-2xl bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-lg font-black">{order.order_number}</p><p className="text-xs text-slate-500">{order.delivery_zone?.name || 'Zone de Matadi'}</p></div><StatusPill status={order.status} /></div>
        <div className="my-4 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-xs font-bold uppercase text-slate-400">À récupérer</p><Link to={getShopPath(shop)} className="mt-1 inline-block font-bold text-brand-900">{shop.name}</Link><p className="text-sm text-slate-500">{shop.neighborhood}</p><ContactLinks phone={shop.phone} whatsapp={shop.whatsapp} /></div><div><p className="text-xs font-bold uppercase text-slate-400">À livrer</p><p className="mt-1 font-bold">{order.client_name}</p><p className="text-sm text-slate-500">{order.delivery_landmark}</p><ContactLinks phone={order.client_phone} whatsapp={order.client_phone} /></div></div>
        {order.status === 'preparing' && !order.driver_id && <Button onClick={async () => {
          const { error: claimError } = await supabase.rpc('claim_order', { target_order_id: order.id });
          if (claimError) setMessage(claimError.message); else queryClient.invalidateQueries({ queryKey: ['driver', profile.id] });
        }}>Prendre cette course</Button>}
        {order.status === 'preparing' && order.driver_id === profile?.id && <Button onClick={async () => {
          if (!supabase || profile?.id?.startsWith('demo-')) { setMessage('Action disponible après configuration Supabase.'); return; }
          const { error: updateError } = await supabase.rpc('start_delivery', { target_order_id: order.id });
          if (updateError) setMessage(updateError.message); else queryClient.invalidateQueries({ queryKey: ['driver', profile.id] });
        }}>J’ai récupéré la commande</Button>}
        {order.status === 'out_for_delivery' && <div className="flex flex-wrap items-end gap-3"><label className="field-label">Code OTP du client<input inputMode="numeric" pattern="[0-9]{4}" maxLength="4" value={codes[order.id] || ''} onChange={(e) => setCodes({ ...codes, [order.id]: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="0000" className="field-input w-32 text-center text-xl tracking-[.3em]" /></label>{order.payment_method === 'cash' && <label className="flex items-center gap-2 pb-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={Boolean(cashConfirmed[order.id])} onChange={(e) => setCashConfirmed({ ...cashConfirmed, [order.id]: e.target.checked })} />Espèces encaissées</label>}<Button disabled={order.payment_method === 'cash' && !cashConfirmed[order.id]} onClick={() => complete(order)}><CheckCircle2 size={16} />Confirmer la livraison</Button></div>}
      </article>;
    })}</div>}
  </main>;
}

function ContactLinks({ phone, whatsapp }) {
  const cleanPhone = formatPhone(phone);
  const cleanWhatsapp = String(whatsapp || phone || '').replace(/\D/g, '');
  if (!cleanPhone) return null;
  return <div className="mt-2 flex gap-3"><a className="inline-flex items-center gap-1 text-xs font-bold text-brand-700" href={`tel:${cleanPhone}`}><Phone size={13} />Appeler</a>{cleanWhatsapp && <a className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700" href={`https://wa.me/${cleanWhatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={13} />WhatsApp</a>}</div>;
}
