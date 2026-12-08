import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Crown, Store, TrendingUp } from 'lucide-react';
import { Button, PageTitle } from '../../components/UI.jsx';
import { demoShops, neighborhoods } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { formatMoney } from '../../utils/currency.js';
import { getShopPath } from '../../utils/shops.js';

async function loadAmbassador(profile) {
  if (!supabase || profile.id.startsWith('demo-')) {
    return {
      shops: demoShops.filter((shop) => shop.ambassador_id === profile.id),
      items: []
    };
  }
  const [shopsResponse, itemsResponse] = await Promise.all([
    supabase.from('shops').select('*').eq('ambassador_id', profile.id).order('created_at', { ascending: false }),
    supabase.from('order_items').select('quantity,unit_price_usd,ambassador_commission_amount_usd,order:orders!inner(status)').eq('ambassador_id', profile.id).eq('order.status', 'delivered')
  ]);
  if (shopsResponse.error) throw shopsResponse.error;
  if (itemsResponse.error) throw itemsResponse.error;
  return { shops: shopsResponse.data || [], items: itemsResponse.data || [] };
}

const emptyShop = { id: null, name: '', description: '', neighborhood: 'Kinkanda', zone: 'A', phone: '', whatsapp: '' };

export default function AmbassadorDashboard() {
  const { profile, settings } = useApp();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['ambassador', profile.id], queryFn: () => loadAmbassador(profile) });
  const [draft, setDraft] = useState(emptyShop);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const demo = !supabase || profile.id.startsWith('demo-');

  async function saveShop(event) {
    event.preventDefault();
    setNotice('');
    if (demo) { setNotice('La gestion des boutiques nécessite une connexion Supabase.'); return; }
    if (!profile.is_approved) { setNotice('Votre compte doit être approuvé avant de créer une boutique.'); return; }
    const changes = {
      name: draft.name.trim(), description: draft.description.trim(),
      neighborhood: draft.neighborhood, zone: draft.zone,
      phone: draft.phone.trim(), whatsapp: draft.whatsapp.trim()
    };
    const response = draft.id
      ? await supabase.from('shops').update(changes).eq('id', draft.id)
      : await supabase.from('shops').insert({ ...changes, owner_id: profile.id, ambassador_id: profile.id, is_active: false });
    if (response.error) setNotice(response.error.message);
    else {
      setNotice(draft.id ? 'Boutique mise à jour.' : 'Boutique envoyée à l’approbation.');
      setDraft(emptyShop);
      setEditing(false);
      await queryClient.invalidateQueries({ queryKey: ['ambassador', profile.id] });
    }
  }

  if (isLoading) return <p className="py-16 text-center text-slate-500">Chargement de votre espace…</p>;
  if (error) return <p role="alert" className="p-8 text-rose-700">Erreur de chargement : {error.message}</p>;
  const sales = data.items.reduce((sum, item) => sum + Number(item.unit_price_usd) * Number(item.quantity), 0);
  const commissions = data.items.reduce((sum, item) => sum + Number(item.ambassador_commission_amount_usd), 0);
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <PageTitle eyebrow="Réseau Matadi Store" title="Espace ambassadeur" description="Gérez vos boutiques et suivez les commissions sur les commandes livrées." />
    {!profile.is_approved && <p className="mb-4 bg-amber-50 p-3 text-sm text-amber-900">Votre compte attend l’approbation d’un administrateur.</p>}
    {notice && <p role="status" className="mb-4 bg-brand-50 p-3 text-sm text-brand-900">{notice}</p>}
    <div className="mb-6 grid gap-3 sm:grid-cols-3">
      <Metric icon={Store} label="Mes boutiques" value={data.shops.length} />
      <Metric icon={TrendingUp} label="Ventes livrées" value={formatMoney(sales, 'USD', settings.usd_to_cdf_rate)} />
      <Metric icon={Crown} label="Commissions acquises" value={formatMoney(commissions, 'USD', settings.usd_to_cdf_rate)} />
    </div>
    {!demo && profile.is_approved && <section className="mb-6 bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">{draft.id ? 'Modifier une boutique' : 'Ajouter une boutique'}</h2><button type="button" onClick={() => { setEditing(!editing); setDraft(emptyShop); }} className="text-sm font-bold text-brand-700">{editing ? 'Fermer' : 'Nouvelle boutique'}</button></div>
      {editing && <form onSubmit={saveShop} className="grid gap-3 sm:grid-cols-2">
        <label className="field-label">Nom de la boutique<input required minLength="2" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="field-input" /></label>
        <label className="field-label">Quartier<select value={draft.neighborhood} onChange={(event) => setDraft({ ...draft, neighborhood: event.target.value })} className="field-input">{neighborhoods.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="field-label">Zone<select value={draft.zone} onChange={(event) => setDraft({ ...draft, zone: event.target.value })} className="field-input"><option>A</option><option>B</option><option>C</option></select></label>
        <label className="field-label">Téléphone<input required type="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="field-input" /></label>
        <label className="field-label">WhatsApp<input value={draft.whatsapp} onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })} className="field-input" /></label>
        <label className="field-label sm:col-span-2">Description<textarea rows="2" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="field-input" /></label>
        <div className="flex gap-2 sm:col-span-2"><Button type="submit">{draft.id ? 'Enregistrer' : 'Soumettre la boutique'}</Button><Button type="button" variant="secondary" onClick={() => { setEditing(false); setDraft(emptyShop); }}>Annuler</Button></div>
      </form>}
    </section>}
    <section className="bg-white p-5 shadow-card">
      <h2 className="mb-4 font-bold">Mes boutiques</h2>
      {data.shops.length === 0 ? <p className="text-sm text-slate-500">Aucune boutique ne vous est encore attribuée.</p> : <div className="divide-y">{data.shops.map((shop) => <article key={shop.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div><p className="font-bold text-brand-900">{shop.is_active ? <Link to={getShopPath(shop)} className="hover:text-brand-700">{shop.name}</Link> : shop.name}</p><p className="mt-1 text-sm text-slate-500">{shop.neighborhood} · Zone {shop.zone}</p><p className="mt-1 text-xs font-semibold">{shop.is_active ? 'Active' : 'En attente d’approbation'}{shop.is_premium ? ' · Premium' : ''}</p></div>
        {!demo && <Button type="button" variant="secondary" onClick={() => { setDraft({ id: shop.id, name: shop.name, description: shop.description || '', neighborhood: shop.neighborhood, zone: shop.zone, phone: shop.phone, whatsapp: shop.whatsapp || '' }); setEditing(true); }}>Modifier</Button>}
      </article>)}</div>}
    </section>
  </main>;
}

function Metric({ icon: Icon, label, value }) {
  return <div className="bg-white p-4 shadow-card"><Icon className="text-brand-700" size={18} /><p className="mt-3 text-xs text-slate-500">{label}</p><p className="mt-1 text-xl font-black text-slate-900">{value}</p></div>;
}
