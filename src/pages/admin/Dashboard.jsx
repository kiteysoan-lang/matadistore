import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, CircleDollarSign, PackageCheck, Truck } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { categories as demoCategories, defaultSettings, demoShops } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, DashboardSkeleton, PageTitle, StatusPill } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import CategoryIcon from '../../components/CategoryIcon.jsx';
import { getShopPath } from '../../utils/shops.js';

async function loadAdmin() {
  if (!supabase) return { shops: demoShops, drivers: [], vendors: [], ambassadors: [], partnerApplications: [], categories: demoCategories, orders: [], disputes: [] };
  const [shops, drivers, vendors, ambassadors, partnerApplications, cats, orders, disputes] = await Promise.all([
    supabase.from('shops').select('*, owner:profiles!shops_owner_id_fkey(full_name, phone, is_approved)').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'driver').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'vendor').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'ambassador').order('created_at', { ascending: false }),
    supabase.from('partner_applications').select('*, applicant:profiles!partner_applications_applicant_id_fkey(full_name, phone, neighborhood)').order('created_at', { ascending: false }),
    supabase.from('categories').select('*').order('name'),
    supabase.from('orders').select('id,order_number,client_name,client_phone,delivery_landmark,status,subtotal_usd,delivery_fee_usd,driver_id,created_at,delivery_zone:delivery_zones(platform_share_usd),order_items(quantity,unit_price_usd,commission_amount_usd)').order('created_at', { ascending: false }),
    supabase.from('order_disputes').select('id,order_id,description,status,admin_note,created_at,order:orders(order_number,client_name)').order('created_at', { ascending: false })
  ]);
  for (const response of [shops, drivers, vendors, ambassadors, partnerApplications, cats, orders, disputes]) if (response.error) throw response.error;
  return { shops: shops.data || [], drivers: drivers.data || [], vendors: vendors.data || [], ambassadors: ambassadors.data || [], partnerApplications: partnerApplications.data || [], categories: cats.data || [], orders: orders.data || [], disputes: disputes.data || [] };
}

export default function AdminDashboard() {
  const { settings, setSettings, currency } = useApp();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['admin'], queryFn: loadAdmin, refetchInterval: supabase ? 20000 : false });
  const [notice, setNotice] = useState('');
  const [zoneDraft, setZoneDraft] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [bannerSaving, setBannerSaving] = useState(false);
  const bannerPreviewRef = useRef('');
  const [disputeNotes, setDisputeNotes] = useState({});
  const demo = !supabase;
  useEffect(() => () => {
    if (bannerPreviewRef.current) URL.revokeObjectURL(bannerPreviewRef.current);
  }, []);

  function selectBannerFile(file) {
    if (bannerPreviewRef.current) URL.revokeObjectURL(bannerPreviewRef.current);
    bannerPreviewRef.current = file ? URL.createObjectURL(file) : '';
    setBannerFile(file);
    setBannerPreview(bannerPreviewRef.current);
  }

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

  async function saveCarouselBanner() {
    if (!bannerFile) { setNotice('Choisissez une image à téléverser.'); return; }
    if (bannerFile.size > 5 * 1024 * 1024) { setNotice('L’image doit peser moins de 5 Mo.'); return; }
    if (demo) { setNotice('La gestion de l’image de fond de l’accueil nécessite une connexion Supabase.'); return; }
    setBannerSaving(true);
    setNotice('');
    const path = `admin/banners/${crypto.randomUUID()}-${bannerFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
    try {
      const { error: uploadError } = await supabase.storage.from('product-images').upload(path, bannerFile, { upsert: false, contentType: bannerFile.type });
      if (uploadError) throw uploadError;
      const imageUrl = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
      const { error: updateError } = await supabase.from('app_settings').update({ homepage_banner_url: imageUrl }).eq('id', 1);
      if (updateError) {
        const { error: cleanupError } = await supabase.storage.from('product-images').remove([path]);
        if (cleanupError) throw new Error(`${updateError.message} Le fichier temporaire n’a pas pu être supprimé : ${cleanupError.message}`);
        throw updateError;
      }
      setSettings((current) => ({ ...current, homepage_banner_url: imageUrl }));
      selectBannerFile(null);
      setNotice('L’image de fond de l’accueil a été mise à jour.');
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (saveError) {
      setNotice(saveError.message || 'Impossible de mettre à jour l’image de fond de l’accueil.');
    } finally {
      setBannerSaving(false);
    }
  }

  async function resetCarouselBanner() {
    if (demo) {
      setSettings((current) => ({ ...current, homepage_banner_url: defaultSettings.homepage_banner_url }));
      selectBannerFile(null);
      setNotice('Image du carrousel réinitialisée.');
      return;
    }
    const { error: updateError } = await supabase.from('app_settings').update({ homepage_banner_url: null }).eq('id', 1);
    if (updateError) { setNotice(updateError.message); return; }
    setSettings((current) => ({ ...current, homepage_banner_url: defaultSettings.homepage_banner_url }));
    selectBannerFile(null);
    setNotice('L’image par défaut de l’accueil est rétablie.');
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
  }

  async function setApproved(table, id, approved) {
    if (demo) { setNotice('Les modifications administrateur nécessitent une connexion Supabase.'); return; }
    const { error: updateError } = await supabase.from(table).update(table === 'shops' ? { is_active: approved } : { is_approved: approved }).eq('id', id);
    if (updateError) setNotice(updateError.message);
    else { setNotice(approved ? 'Approbation enregistrée.' : 'Suspension enregistrée.'); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function reviewPartnerApplication(application, approved) {
    if (demo) { setNotice('Le traitement des demandes de partenariat nécessite une connexion Supabase.'); return; }
    const { error: reviewError } = await supabase.rpc('review_partner_application', {
      target_application_id: application.id,
      approve_request: approved,
      review_note_text: ''
    });
    if (reviewError) setNotice(reviewError.message);
    else {
      setNotice(approved ? 'Demande acceptée et rôle attribué.' : 'Demande refusée.');
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
    }
  }

  async function saveCommission(category, rate) {
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) { setNotice('Le taux doit être compris entre 0 et 100 %.'); return; }
    if (demo) { setNotice('Les commissions modifiables sont disponibles avec Supabase.'); return; }
    const { error: updateError } = await supabase.from('categories').update({ commission_rate: parsed }).eq('id', category.id);
    if (updateError) setNotice(updateError.message);
    else { setNotice(`Commission « ${category.name} » mise à jour.`); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function saveCategory(category) {
    const name = category.name.trim();
    const slug = category.slug.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const commissionRate = Number(category.commission_rate);
    if (!name || !slug || !Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 1) {
      setNotice('Renseignez un nom, un identifiant valide et une commission entre 0 et 100 %.');
      return;
    }
    if (demo) { setNotice('La gestion des catégories nécessite Supabase.'); return; }
    const changes = { name, slug, icon: category.icon, commission_rate: commissionRate };
    const response = category.id
      ? await supabase.from('categories').update(changes).eq('id', category.id)
      : await supabase.from('categories').insert(changes);
    if (response.error) setNotice(response.error.message);
    else {
      setCategoryDraft(null);
      setNotice(`Catégorie « ${name} » enregistrée.`);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    }
  }

  async function deleteCategory(category) {
    if (demo) { setNotice('La gestion des catégories nécessite Supabase.'); return; }
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ?`)) return;
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', category.id);
    if (deleteError) setNotice(deleteError.message);
    else {
      setNotice(`Catégorie « ${category.name} » supprimée.`);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    }
  }

  async function updateShopSettings(shop, changes) {
    if (demo) { setNotice('La configuration des boutiques nécessite Supabase.'); return; }
    const { error: updateError } = await supabase.from('shops').update(changes).eq('id', shop.id);
    if (updateError) setNotice(updateError.message);
    else { setNotice('Paramètres de boutique enregistrés.'); queryClient.invalidateQueries({ queryKey: ['admin'] }); queryClient.invalidateQueries({ queryKey: ['catalog'] }); }
  }

  async function updateAmbassadorRate(ambassador, rate) {
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) { setNotice('Le taux doit être compris entre 0 et 100 %.'); return; }
    if (demo) { setNotice('La gestion des ambassadeurs nécessite Supabase.'); return; }
    const { error: updateError } = await supabase.from('profiles').update({ ambassador_commission_rate: parsed }).eq('id', ambassador.id);
    if (updateError) setNotice(updateError.message);
    else { setNotice(`Commission de ${ambassador.full_name} enregistrée.`); queryClient.invalidateQueries({ queryKey: ['admin'] }); }
  }

  async function promoteAmbassador(vendor) {
    if (demo) { setNotice('La gestion des ambassadeurs nécessite Supabase.'); return; }
    if (!window.confirm(`Promouvoir ${vendor.full_name} au rôle ambassadeur ?`)) return;
    const { error: updateError } = await supabase.from('profiles').update({ role: 'ambassador', is_approved: true }).eq('id', vendor.id);
    if (updateError) setNotice(updateError.message);
    else {
      const { error: shopError } = await supabase.from('shops').update({ ambassador_id: vendor.id }).eq('owner_id', vendor.id);
      if (shopError) setNotice(`Rôle ambassadeur attribué, mais les boutiques existantes n’ont pas pu être liées : ${shopError.message}`);
      else setNotice(`${vendor.full_name} est maintenant ambassadeur; ses boutiques existantes lui sont liées.`);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    }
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

  if (isLoading) return <DashboardSkeleton label="Chargement du tableau de bord…" />;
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
        <h3 className="mb-2 mt-6 text-sm font-bold text-slate-700">Gestion des catégories</h3>
        <div className="space-y-2">{data.categories.map((category) => <div key={category.id} className="flex items-center justify-between gap-3 border-b py-2"><div className="flex min-w-0 items-center gap-2"><CategoryIcon name={category.icon} size={16} /><span className="truncate text-sm">{category.name}</span></div><div className="flex gap-3"><button type="button" onClick={() => setCategoryDraft({ ...category, commission_rate: String(category.commission_rate) })} className="text-xs font-bold text-brand-700">Modifier</button><button type="button" onClick={() => deleteCategory(category)} className="text-xs font-bold text-rose-700">Supprimer</button></div></div>)}</div>
        <Button type="button" onClick={() => setCategoryDraft({ id: null, name: '', slug: '', icon: 'shopping-bag', commission_rate: '0.1' })} className="mt-3">Ajouter une catégorie</Button>
        {categoryDraft && <CategoryEditor category={categoryDraft} onChange={(changes) => setCategoryDraft((current) => ({ ...current, ...changes }))} onSave={() => saveCategory(categoryDraft)} onCancel={() => setCategoryDraft(null)} />}
      </section>
      <section className="bg-white p-5 shadow-card">
        <h2 className="font-bold">Image de fond de la page d’accueil</h2>
        <p className="mt-1 text-sm text-slate-500">Choisissez l’image qui remplace le fond bleu de la bannière principale. Formats JPEG, PNG ou WebP, 5 Mo maximum.</p>
        <img src={bannerPreview || settings.homepage_banner_url || defaultSettings.homepage_banner_url} alt="Aperçu de l’image de fond de l’accueil" className="mt-4 aspect-[5/1] w-full bg-slate-100 object-cover" />
        <label className="field-label mt-4">Nouvelle image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
          const file = event.target.files?.[0] || null;
          if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setNotice('Format non accepté. Choisissez une image JPEG, PNG ou WebP.'); return; }
          selectBannerFile(file);
        }} className="field-input" /></label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" disabled={bannerSaving || !bannerFile} onClick={saveCarouselBanner}>{bannerSaving ? 'Téléversement…' : 'Enregistrer le fond'}</Button>
          <Button type="button" variant="secondary" disabled={bannerSaving} onClick={resetCarouselBanner}>Rétablir l’image par défaut</Button>
        </div>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Tarifs de livraison par zone</h2><div className="space-y-3">{settings.delivery_zones.map((zone) => <ZoneRow key={zone.id} zone={zone} editing={zoneDraft?.id === zone.id} onEdit={() => setZoneDraft({ ...zone })} onChange={(changes) => setZoneDraft((current) => ({ ...current, ...changes }))} onSave={() => saveZone(zoneDraft)} />)}</div></section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Boutiques <span className="text-sm font-medium text-slate-400">({data.shops.length})</span></h2>{data.shops.length === 0 ? <p className="text-sm text-slate-500">Aucune boutique inscrite.</p> : <div className="space-y-3">{data.shops.map((shop) => <div key={shop.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{shop.is_active ? <Link to={getShopPath(shop)} className="hover:text-brand-700">{shop.name}</Link> : shop.name}</p><p className="text-xs text-slate-500">{shop.neighborhood} · {shop.owner?.full_name || 'Démonstration'}</p><p className="text-xs text-slate-500">{shop.ambassador_id ? `Ambassadeur : ${data.ambassadors.find((person) => person.id === shop.ambassador_id)?.full_name || 'Attribué'}` : 'Sans ambassadeur'}</p><p className="text-xs text-slate-500">Paiement en ligne : {shop.accepts_online_payment ? 'Activé' : 'Désactivé'}</p></div><div className="flex flex-wrap gap-2"><Button onClick={() => updateShopSettings(shop, { accepts_online_payment: !shop.accepts_online_payment })} variant="secondary" className="px-3 py-2 text-xs">{shop.accepts_online_payment ? 'Désactiver paiement en ligne' : 'Activer paiement en ligne'}</Button><Button onClick={() => updateShopSettings(shop, { is_premium: !shop.is_premium })} variant="secondary" className="px-3 py-2 text-xs">{shop.is_premium ? 'Retirer Premium' : 'Marquer Premium'}</Button><Button onClick={() => setApproved('shops', shop.id, !shop.is_active)} variant={shop.is_active ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{shop.is_active ? 'Suspendre' : 'Approuver'}</Button></div></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-2"><h2 className="mb-4 font-bold">Demandes de partenariat <span className="text-sm font-medium text-slate-400">({data.partnerApplications.filter((application) => application.status === 'pending').length} en attente)</span></h2>{data.partnerApplications.length === 0 ? <p className="text-sm text-slate-500">Aucune demande reçue.</p> : <div className="space-y-3">{data.partnerApplications.map((application) => <article key={application.id} className="flex flex-wrap items-start justify-between gap-4 border border-slate-200 p-4"><div className="min-w-0"><p className="font-bold text-slate-900">{application.applicant?.full_name || 'Client'} · {application.requested_role === 'vendor' ? 'Boutique partenaire' : 'Ambassadeur'}</p><p className="text-xs text-slate-500">{application.applicant?.phone} · {application.applicant?.neighborhood} · {new Date(application.created_at).toLocaleDateString('fr-FR')}</p>{application.message && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{application.message}</p>}{application.review_note && <p className="mt-2 text-sm text-slate-500">Note : {application.review_note}</p>}<p className="mt-2 text-xs font-bold text-slate-600">{application.status === 'pending' ? 'En attente' : application.status === 'approved' ? 'Acceptée' : 'Refusée'}</p></div>{application.status === 'pending' && <div className="flex gap-2"><Button onClick={() => reviewPartnerApplication(application, true)} className="px-3 py-2 text-xs">Accepter</Button><Button onClick={() => reviewPartnerApplication(application, false)} variant="danger" className="px-3 py-2 text-xs">Refuser</Button></div>}</article>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Comptes vendeurs</h2>{data.vendors.length === 0 ? <p className="text-sm text-slate-500">Aucune demande vendeur.</p> : <div className="space-y-3">{data.vendors.map((vendor) => <div key={vendor.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{vendor.full_name}</p><p className="text-xs text-slate-500">{vendor.phone} · {vendor.neighborhood}</p></div><div className="flex gap-2"><Button onClick={() => promoteAmbassador(vendor)} variant="secondary" className="px-3 py-2 text-xs">Promouvoir ambassadeur</Button><Button onClick={() => setApproved('profiles', vendor.id, !vendor.is_approved)} variant={vendor.is_approved ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{vendor.is_approved ? 'Suspendre' : 'Approuver'}</Button></div></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Ambassadeurs</h2>{data.ambassadors.length === 0 ? <p className="text-sm text-slate-500">Aucun ambassadeur enregistré. Promouvez un compte vendeur pour commencer.</p> : <div className="space-y-3">{data.ambassadors.map((ambassador) => <AmbassadorRow key={ambassador.id} ambassador={ambassador} shopCount={data.shops.filter((shop) => shop.ambassador_id === ambassador.id).length} onSave={updateAmbassadorRate} onSuspend={() => setApproved('profiles', ambassador.id, !ambassador.is_approved)} />)}</div>}</section>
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

function CategoryEditor({ category, onChange, onSave, onCancel }) {
  return <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
    <label className="field-label">Nom<input required value={category.name} onChange={(event) => onChange({ name: event.target.value })} className="field-input" /></label>
    <label className="field-label">Identifiant URL<input required value={category.slug} onChange={(event) => onChange({ slug: event.target.value })} className="field-input" placeholder="ex. epicerie-fine" /></label>
    <label className="field-label">Icône Lucide<select value={category.icon} onChange={(event) => onChange({ icon: event.target.value })} className="field-input">{['apple', 'pill', 'shirt', 'sparkles', 'headphones', 'house', 'shopping-bag'].map((icon) => <option key={icon}>{icon}</option>)}</select></label>
    <label className="field-label">Commission (%)<input type="number" min="0" max="100" step="1" value={Number(category.commission_rate) * 100} onChange={(event) => onChange({ commission_rate: String(Number(event.target.value) / 100) })} className="field-input" /></label>
    <div className="flex gap-2 sm:col-span-2"><Button type="button" onClick={onSave}>Enregistrer</Button><Button type="button" variant="secondary" onClick={onCancel}>Annuler</Button></div>
  </div>;
}

function AmbassadorRow({ ambassador, shopCount, onSave, onSuspend }) {
  const [rate, setRate] = useState(String(Number(ambassador.ambassador_commission_rate) * 100));
  useEffect(() => setRate(String(Number(ambassador.ambassador_commission_rate) * 100)), [ambassador.ambassador_commission_rate]);
  return <div className="border border-slate-200 p-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-sm font-bold">{ambassador.full_name}</p><p className="text-xs text-slate-500">{ambassador.phone} · {shopCount} boutique{shopCount === 1 ? '' : 's'} · {ambassador.is_approved ? 'Approuvé' : 'Suspendu'}</p></div>
      <Button onClick={onSuspend} variant={ambassador.is_approved ? 'danger' : 'primary'} className="px-3 py-2 text-xs">{ambassador.is_approved ? 'Suspendre' : 'Approuver'}</Button>
    </div>
    <div className="mt-3 flex items-end gap-2"><label className="field-label flex-1">Commission ambassadeur (%)<input type="number" min="0" max="100" step="0.1" value={rate} onChange={(event) => setRate(event.target.value)} className="field-input" /></label><Button onClick={() => onSave(ambassador, Number(rate) / 100)} className="mb-0.5">Enregistrer</Button></div>
  </div>;
}

function ZoneRow({ zone, editing, onEdit, onChange, onSave }) {
  if (editing) return <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3"><p className="text-sm font-bold">{zone.name} · {zone.neighborhoods_list.join(', ')}</p><div className="mt-2 grid grid-cols-2 gap-2"><label className="text-xs">Tarif total USD<input type="number" min="0" step=".1" value={zone.fee_usd} onChange={(e) => onChange({ fee_usd: e.target.value })} className="field-input" /></label><label className="text-xs">Part livreur USD<input type="number" min="0" step=".1" value={zone.driver_share_usd} onChange={(e) => onChange({ driver_share_usd: e.target.value })} className="field-input" /></label></div><div className="mt-2 flex gap-2"><Button onClick={onSave} className="px-3 py-1.5 text-xs">Enregistrer</Button><Button onClick={onEdit} variant="secondary" className="px-3 py-1.5 text-xs">Annuler</Button></div></div>;
  return <div className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{zone.name} · {formatMoney(Number(zone.fee_usd), 'USD')}</p><p className="text-xs text-slate-500">{zone.neighborhoods_list.join(', ')} · Livreur ${Number(zone.driver_share_usd).toFixed(2)} / Plateforme ${Number(zone.platform_share_usd).toFixed(2)}</p></div><button onClick={onEdit} className="text-xs font-bold text-brand-700">Modifier</button></div>;
}
