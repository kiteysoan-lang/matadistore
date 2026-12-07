import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AlertTriangle, BadgeCheck, CircleDollarSign, PackageCheck, Truck } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { categories as demoCategories, defaultSettings, demoShops } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, PageTitle, StatusPill } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import CategoryIcon from '../../components/CategoryIcon.jsx';

async function loadAdmin() {
  if (!supabase) return { shops: demoShops, drivers: [], vendors: [], categories: demoCategories, orders: [], disputes: [] };
  const [shops, drivers, vendors, cats, orders, disputes] = await Promise.all([
    supabase.from('shops').select('*, owner:profiles!shops_owner_id_fkey(full_name, phone, is_approved)').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'driver').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'vendor').order('created_at', { ascending: false }),
    supabase.from('categories').select('*').order('name'),
    supabase.from('orders').select('id,order_number,client_name,client_phone,delivery_landmark,status,subtotal_usd,delivery_fee_usd,driver_id,created_at,delivery_zone:delivery_zones(platform_share_usd),order_items(quantity,unit_price_usd,commission_amount_usd)').order('created_at', { ascending: false }),
    supabase.from('order_disputes').select('id,order_id,description,status,admin_note,created_at,order:orders(order_number,client_name)').order('created_at', { ascending: false })
  ]);
  for (const response of [shops, drivers, vendors, cats, orders, disputes]) if (response.error) throw response.error;
  return { shops: shops.data || [], drivers: drivers.data || [], vendors: vendors.data || [], categories: cats.data || [], orders: orders.data || [], disputes: disputes.data || [] };
}

export default function AdminDashboard() {
  const { settings, setSettings, currency } = useApp();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['admin'], queryFn: loadAdmin, refetchInterval: supabase ? 20000 : false });
  const [notice, setNotice] = useState('');
  const [zoneDraft, setZoneDraft] = useState(null);
  const [disputeNotes, setDisputeNotes] = useState({});
  const demo = !supabase;

  async function saveSetting(rate) {
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed <= 0) { setNotice('Le taux de change doit être supérieur à zéro.'); return; }
    if (demo) {
      setSettings((current) => ({ ...current, usd_to_cdf_rate: parsed }));
      setNotice('Taux de change mis à jour en mode démo.');
      return;
    }
    const { error: updateError } = await supabase.from('app_settings').update({ usd_to_cdf_rate: parsed }).eq('id', 1);
    if (updateError) setNotice(updateError.message);
    else { setSettings((current) => ({ ...current, usd_to_cdf_rate: parsed })); setNotice('Taux de change enregistré.'); }
  }

  async function setApproved(table, id, approved) {
    if (demo) { setNotice('Les modifications administrateur nécessitent une connexion Supabase.'); return; }
    const { error: updateError } = await supabase.from(table).update(table === 'shops' ? { is_active: approved } : { is_approved: approved }).eq('id', id);
    if (updateError) setNotice(updateError.message);
    else { setNotice(approved ? 'Approbation enregistrée.' : 'Suspension enregistrée.'); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function saveCommission(category, rate) {
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) { setNotice('Le taux doit être compris entre 0 et 100 %.'); return; }
    if (demo) { setNotice('Les commissions modifiables sont disponibles avec Supabase.'); return; }
    const { error: updateError } = await supabase.from('categories').update({ commission_rate: parsed }).eq('id', category.id);
    if (updateError) setNotice(updateError.message);
    else { setNotice(`Commission « ${category.name} » mise à jour.`); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function saveZone(zone) {
    const fee = Number(zone.fee_usd);
    const driverShare = Number(zone.driver_share_usd);
    if (![fee, driverShare].every((value) => Number.isFinite(value) && value >= 0) || driverShare > fee) { setNotice('Tarif invalide : la part livreur doit être entre zéro et le total.'); return; }
    if (demo) { setSettings((current) => ({ ...current, delivery_zones: current.delivery_zones.map((item) => item.id === zone.id ? { ...item, fee_usd: fee, driver_share_usd: driverShare, platform_share_usd: fee - driverShare } : item) })); setNotice('Tarif de zone modifié en démo.'); setZoneDraft(null); return; }
    const { error: updateError } = await supabase.from('delivery_zones').update({ fee_usd: fee, driver_share_usd: driverShare, platform_share_usd: fee - driverShare }).eq('id', zone.id);
    if (updateError) setNotice(updateError.message);
    else {
      setSettings((current) => ({ ...current, delivery_zones: current.delivery_zones.map((item) => item.id === zone.id ? { ...item, fee_usd: fee, driver_share_usd: driverShare, platform_share_usd: fee - driverShare } : item) }));
      setNotice('Tarif de livraison enregistré.');
      setZoneDraft(null);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    }
  }

  async function assignDriver(orderId, driverId) {
    if (!driverId || demo) { setNotice('Choisissez un livreur approuvé dans le panneau connecté.'); return; }
    const { error: updateError } = await supabase.from('orders').update({ driver_id: driverId }).eq('id', orderId).eq('status', 'preparing');
    if (updateError) setNotice(updateError.message);
    else { setNotice('Course assignée.'); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function resolveDispute(dispute, status) {
    if (demo) { setNotice('La gestion des litiges nécessite Supabase.'); return; }
    const { error: updateError } = await supabase.from('order_disputes').update({
      status,
      admin_note: disputeNotes[dispute.id] ?? dispute.admin_note,
      resolved_at: ['resolved', 'rejected'].includes(status) ? new Date().toISOString() : null
    }).eq('id', dispute.id);
    if (updateError) setNotice(updateError.message);
    else { setNotice('Dossier mis à jour.'); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  if (isLoading) return <p className="py-16 text-center text-slate-500">Chargement du tableau de bord…</p>;
  if (error) return <p role="alert" className="p-8 text-rose-700">Erreur administrateur : {error.message}</p>;
  const activeOrders = data.orders.filter((order) => ['pending_shop', 'preparing', 'out_for_delivery'].includes(order.status));
  const gmv = data.orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + Number(order.subtotal_usd), 0);
  const commissions = data.orders.reduce((sum, order) => sum + (order.order_items || []).reduce((total, item) => total + Number(item.commission_amount_usd), 0), 0);
  const deliveryRevenue = data.orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + Number(order.delivery_zone?.platform_share_usd || 0), 0);
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <PageTitle eyebrow="Pilotage de la plateforme" title="Administration" description="Suivez l’activité et ajustez les paramètres de Matadi Store." />
    {notice && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{notice}</p>}
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[['GMV', formatMoney(gmv, currency, settings.usd_to_cdf_rate), CircleDollarSign], ['Commissions générées', formatMoney(commissions, currency, settings.usd_to_cdf_rate), BadgeCheck], ['Revenus livraison', formatMoney(deliveryRevenue, currency, settings.usd_to_cdf_rate), Truck], ['Commandes actives', activeOrders.length, PackageCheck]].map(([label, amount, Icon]) => <div key={label} className="rounded-2xl bg-white p-4 shadow-card"><Icon className="text-brand-700" size={18} /><p className="mt-3 text-xs text-slate-500">{label}</p><p className="mt-1 text-xl font-black text-slate-900">{amount}</p></div>)}</div>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Paramètres financiers</h2>
        <RateEditor rate={settings.usd_to_cdf_rate} onSave={saveSetting} />
        <h3 className="mb-2 mt-6 text-sm font-bold text-slate-700">Commissions par catégorie</h3>
        <div className="divide-y">{data.categories.map((cat) => <CommissionRow key={cat.id} category={cat} onSave={saveCommission} />)}</div>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Tarifs de livraison par zone</h2><div className="space-y-3">{settings.delivery_zones.map((zone) => <ZoneRow key={zone.id} zone={zone} editing={zoneDraft?.id === zone.id} onEdit={() => setZoneDraft({ ...zone })} onChange={(changes) => setZoneDraft((current) => ({ ...current, ...changes }))} onSave={() => saveZone(zoneDraft)} />)}</div></section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Boutiques <span className="text-sm font-medium text-slate-400">({data.shops.length})</span></h2>{data.shops.length === 0 ? <p className="text-sm text-slate-500">Aucune boutique inscrite.</p> : <div className="space-y-3">{data.shops.map((shop) => <div key={shop.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{shop.name}</p><p className="text-xs text-slate-500">{shop.neighborhood} · {shop.owner?.full_name || 'Démonstration'}</p></div><Button onClick={() => setApproved('shops', shop.id, !shop.is_active)} variant={shop.is_active ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{shop.is_active ? 'Suspendre' : 'Approuver'}</Button></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Comptes vendeurs</h2>{data.vendors.length === 0 ? <p className="text-sm text-slate-500">Aucune demande vendeur.</p> : <div className="space-y-3">{data.vendors.map((vendor) => <div key={vendor.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{vendor.full_name}</p><p className="text-xs text-slate-500">{vendor.phone} · {vendor.neighborhood}</p></div><Button onClick={() => setApproved('profiles', vendor.id, !vendor.is_approved)} variant={vendor.is_approved ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{vendor.is_approved ? 'Suspendre' : 'Approuver'}</Button></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Livreurs</h2>{data.drivers.length === 0 ? <p className="text-sm text-slate-500">Aucun livreur inscrit.</p> : <div className="space-y-3">{data.drivers.map((driver) => <div key={driver.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{driver.full_name}</p><p className="text-xs text-slate-500">{driver.phone} · {driver.neighborhood}</p></div><Button onClick={() => setApproved('profiles', driver.id, !driver.is_approved)} variant={driver.is_approved ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{driver.is_approved ? 'Suspendre' : 'Approuver'}</Button></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-2"><h2 className="mb-4 font-bold">Commandes & affectations</h2>{data.orders.length === 0 ? <p className="text-sm text-slate-500">Aucune commande enregistrée.</p> : <div className="space-y-2">{data.orders.map((order) => <div key={order.id} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_auto_auto] sm:items-center"><div><p className="text-sm font-bold">{order.order_number} · {order.client_name}</p><p className="text-xs text-slate-500">{order.client_phone} · {order.delivery_landmark}</p></div><StatusPill status={order.status} />{order.status === 'preparing' && <select aria-label={`Affecter un livreur à ${order.order_number}`} value={order.driver_id || ''} onChange={(e) => assignDriver(order.id, e.target.value)} className="rounded-lg border px-3 py-2 text-xs"><option value="">Affecter un livreur</option>{data.drivers.filter((driver) => driver.is_approved).map((driver) => <option key={driver.id} value={driver.id}>{driver.full_name}</option>)}</select>}{['pending_shop', 'preparing', 'out_for_delivery'].includes(order.status) && <button onClick={async () => {
          if (demo) { setNotice('Gestion des litiges nécessite Supabase.'); return; }
          const { error: cancelError } = await supabase.from('orders').update({ status: 'cancelled' }).eq('id', order.id);
          if (cancelError) setNotice(cancelError.message); else { setNotice(`Commande ${order.order_number} annulée.`); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
        }} className="inline-flex items-center gap-1 text-xs font-bold text-rose-700"><AlertTriangle size={14} />Annuler</button>}</div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-2"><h2 className="mb-4 font-bold">Litiges & signalements <span className="text-sm font-medium text-slate-400">({data.disputes.length})</span></h2>{data.disputes.length === 0 ? <p className="text-sm text-slate-500">Aucun signalement client.</p> : <div className="space-y-3">{data.disputes.map((dispute) => <article key={dispute.id} className="rounded-xl border p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-bold">{dispute.order?.order_number} · {dispute.order?.client_name}</p><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">{dispute.status}</span></div><p className="mt-2 text-sm text-slate-700">{dispute.description}</p><label className="field-label mt-3">Note de traitement<textarea rows="2" value={disputeNotes[dispute.id] ?? dispute.admin_note ?? ''} onChange={(e) => setDisputeNotes({ ...disputeNotes, [dispute.id]: e.target.value })} className="field-input" /></label><div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => resolveDispute(dispute, 'reviewing')} variant="secondary" className="px-3 py-2 text-xs">En cours d’examen</Button><Button onClick={() => resolveDispute(dispute, 'resolved')} className="px-3 py-2 text-xs">Résolu</Button><Button onClick={() => resolveDispute(dispute, 'rejected')} variant="danger" className="px-3 py-2 text-xs">Rejeter</Button></div></article>)}</div>}</section>
    </div>
  </main>;
}

function RateEditor({ rate, onSave }) {
  const [value, setValue] = useState(String(rate));
  useEffect(() => setValue(String(rate)), [rate]);
  return <div className="flex items-end gap-3"><label className="field-label flex-1">Taux USD → CDF<input type="number" min="1" step="1" value={value} onChange={(e) => setValue(e.target.value)} className="field-input" /></label><Button onClick={() => onSave(value)} className="mb-0.5">Enregistrer</Button></div>;
}

function CommissionRow({ category, onSave }) {
  const [value, setValue] = useState((Number(category.commission_rate) * 100).toFixed(0));
  useEffect(() => setValue((Number(category.commission_rate) * 100).toFixed(0)), [category.commission_rate]);
  return <div className="flex items-center gap-3 py-2"><CategoryIcon name={category.icon} size={16} className="text-brand-700" /><span className="flex-1 text-sm">{category.name}</span><input aria-label={`Commission ${category.name} en pourcentage`} type="number" min="0" max="100" step="1" value={value} onChange={(e) => setValue(e.target.value)} className="w-20 rounded-lg border px-2 py-1.5 text-sm" /><span className="text-sm">%</span><button onClick={() => onSave(category, Number(value) / 100)} className="text-xs font-bold text-brand-700">Enregistrer</button></div>;
}

function ZoneRow({ zone, editing, onEdit, onChange, onSave }) {
  if (editing) return <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3"><p className="text-sm font-bold">{zone.name} · {zone.neighborhoods_list.join(', ')}</p><div className="mt-2 grid grid-cols-2 gap-2"><label className="text-xs">Tarif total USD<input type="number" min="0" step=".1" value={zone.fee_usd} onChange={(e) => onChange({ fee_usd: e.target.value })} className="field-input" /></label><label className="text-xs">Part livreur USD<input type="number" min="0" step=".1" value={zone.driver_share_usd} onChange={(e) => onChange({ driver_share_usd: e.target.value })} className="field-input" /></label></div><div className="mt-2 flex gap-2"><Button onClick={onSave} className="px-3 py-1.5 text-xs">Enregistrer</Button><Button onClick={onEdit} variant="secondary" className="px-3 py-1.5 text-xs">Annuler</Button></div></div>;
  return <div className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{zone.name} · {formatMoney(Number(zone.fee_usd), 'USD')}</p><p className="text-xs text-slate-500">{zone.neighborhoods_list.join(', ')} · Livreur ${Number(zone.driver_share_usd).toFixed(2)} / Plateforme ${Number(zone.platform_share_usd).toFixed(2)}</p></div><button onClick={onEdit} className="text-xs font-bold text-brand-700">Modifier</button></div>;
}
