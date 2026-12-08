import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowDownToLine, PackagePlus, Store, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { categories as demoCategories, demoProducts, demoShops } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, PageTitle, StatusPill } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import { getShopPath } from '../../utils/shops.js';

function storagePathFromPublicUrl(url) {
  const marker = '/storage/v1/object/public/product-images/';
  const markerIndex = url.indexOf(marker);
  if (markerIndex < 0) return null;
  return decodeURIComponent(url.slice(markerIndex + marker.length).split('?')[0]);
}

async function loadVendor(profile) {
  if (!supabase || profile?.id?.startsWith('demo-')) {
    const shop = demoShops[0];
    return { shop, products: demoProducts.filter((product) => product.shop_id === shop.id), orders: [] };
  }
  const { data: shops, error: shopError } = await supabase.from('shops').select('*').eq('owner_id', profile.id).limit(1);
  if (shopError) throw shopError;
  const shop = shops?.[0] || null;
  if (!shop) return { shop: null, products: [], orders: [] };
  const [productsResponse, ordersResponse, categoriesResponse] = await Promise.all([
    supabase.from('products').select('*, category:categories(*)').eq('shop_id', shop.id).order('created_at', { ascending: false }),
    supabase.from('orders').select('id,order_number,client_name,client_phone,delivery_landmark,status,subtotal_usd,created_at,order_items!inner(id,shop_id,quantity,product:products(name))').eq('order_items.shop_id', shop.id).order('created_at', { ascending: false }),
    supabase.from('categories').select('*').order('name')
  ]);
  if (productsResponse.error) throw productsResponse.error;
  if (ordersResponse.error) throw ordersResponse.error;
  if (categoriesResponse.error) throw categoriesResponse.error;
  return { shop, products: productsResponse.data || [], orders: ordersResponse.data || [], categories: categoriesResponse.data || [] };
}

export default function VendorDashboard() {
  const { profile } = useApp();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['vendor', profile?.id], queryFn: () => loadVendor(profile), enabled: Boolean(profile), refetchInterval: supabase ? 20000 : false });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState({ id: null, name: '', description: '', category_id: '', price_usd: '', stock_qty: '1', photos: [] });
  const previewUrls = useRef(new Set());
  const demo = !supabase || profile?.id?.startsWith('demo-');
  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function resetProductDraft() {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
    setDraft({ id: null, name: '', description: '', category_id: '', price_usd: '', stock_qty: '1', photos: [] });
  }

  async function saveProduct(event) {
    event.preventDefault(); setNotice(''); setSaving(true);
    const uploadedPaths = [];
    try {
      if (demo) throw new Error('La création de produits est désactivée en mode démonstration. Configurez Supabase pour enregistrer vos produits.');
      if (!data.shop || !profile.is_approved) throw new Error('Votre profil vendeur ou votre boutique doit être approuvé avant la publication.');
      const imageUrls = [];
      for (const photo of draft.photos) {
        if (!photo.file) {
          imageUrls.push(photo.url);
          continue;
        }
        const path = `${profile.id}/${crypto.randomUUID()}-${photo.file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const { error: uploadError } = await supabase.storage.from('product-images').upload(path, photo.file, { upsert: false, contentType: photo.file.type });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        imageUrls.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl);
      }
      const productChanges = {
        shop_id: data.shop.id, category_id: draft.category_id, name: draft.name.trim(),
        description: draft.description.trim(), price_usd: Number(draft.price_usd),
        stock_qty: Number(draft.stock_qty), is_available: Number(draft.stock_qty) > 0,
        image_url: imageUrls[0] || null, image_urls: imageUrls
      };
      const result = draft.id
        ? await supabase.from('products').update(productChanges).eq('id', draft.id)
        : await supabase.from('products').insert(productChanges);
      if (result.error) throw result.error;
      const oldPhotos = data.products.find((product) => product.id === draft.id);
      const removedPaths = [...new Set([...(oldPhotos?.image_urls || []), oldPhotos?.image_url].filter((url) => url && !imageUrls.includes(url)).map(storagePathFromPublicUrl).filter(Boolean))];
      let cleanupWarning = '';
      if (removedPaths.length) {
        const { error: cleanupError } = await supabase.storage.from('product-images').remove(removedPaths);
        if (cleanupError) cleanupWarning = ` Les anciennes photos n’ont pas pu être supprimées du stockage : ${cleanupError.message}`;
      }
      resetProductDraft();
      setShowForm(false); setNotice(`Produit enregistré au catalogue.${cleanupWarning}`);
      await queryClient.invalidateQueries({ queryKey: ['vendor', profile.id] });
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (saveError) {
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage.from('product-images').remove(uploadedPaths);
        if (cleanupError) setNotice(`${saveError.message} Les fichiers téléversés n’ont pas pu être nettoyés : ${cleanupError.message}`);
        else setNotice(saveError.message);
      } else setNotice(saveError.message);
    }
    finally { setSaving(false); }
  }

  async function toggleStock(product) {
    if (demo) { setNotice('Le mode démo est en lecture seule.'); return; }
    const available = !product.is_available;
    const { error: updateError } = await supabase.from('products').update({ is_available: available, stock_qty: available ? Math.max(product.stock_qty, 1) : 0 }).eq('id', product.id);
    if (updateError) setNotice(updateError.message);
    else queryClient.invalidateQueries({ queryKey: ['vendor', profile.id] });
  }

  function editProduct(product) {
    resetProductDraft();
    setDraft({
      id: product.id,
      name: product.name,
      description: product.description || '',
      category_id: product.category_id,
      price_usd: String(product.price_usd),
      stock_qty: String(product.stock_qty),
      photos: [...new Set([...(product.image_urls || []), product.image_url].filter(Boolean))].map((url) => ({ url, file: null }))
    });
    setShowForm(true);
  }

  function addPhotos(files) {
    const selected = [...files];
    if (draft.photos.length + selected.length > 8) { setNotice('Un produit peut contenir au maximum 8 photos.'); return; }
    const oversized = selected.find((file) => file.size > 5 * 1024 * 1024);
    if (oversized) { setNotice(`La photo « ${oversized.name} » dépasse la limite de 5 Mo.`); return; }
    setNotice('');
    const newPhotos = selected.map((file) => {
      const url = URL.createObjectURL(file);
      previewUrls.current.add(url);
      return { url, file };
    });
    setDraft((current) => ({ ...current, photos: [...current.photos, ...newPhotos] }));
  }

  async function deleteProduct(product) {
    if (demo) { setNotice('Le mode démo est en lecture seule.'); return; }
    if (!window.confirm(`Supprimer « ${product.name} » du catalogue ?`)) return;
    const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id);
    if (deleteError) setNotice(deleteError.message);
    else {
      const paths = [...new Set([...(product.image_urls || []), product.image_url].filter(Boolean).map(storagePathFromPublicUrl).filter(Boolean))];
      const { error: cleanupError } = paths.length ? await supabase.storage.from('product-images').remove(paths) : { error: null };
      setNotice(cleanupError ? `Produit supprimé, mais les photos restent dans le stockage : ${cleanupError.message}` : 'Produit supprimé.');
      await queryClient.invalidateQueries({ queryKey: ['vendor', profile.id] });
    }
  }

  async function updateOrder(order, status) {
    if (demo) { setNotice('Les commandes démo sont en lecture seule.'); return; }
    const { error: updateError } = await supabase.rpc('respond_to_order', { target_order_id: order.id, accept_order: status === 'preparing' });
    if (updateError) setNotice(updateError.message);
    else queryClient.invalidateQueries({ queryKey: ['vendor', profile.id] });
  }

  if (isLoading) return <div className="p-10 text-center text-slate-500">Chargement de la boutique…</div>;
  if (error) return <div className="mx-auto max-w-4xl px-4 py-10 text-rose-700">Erreur de chargement : {error.message}</div>;
  if (!data.shop) return <ShopSetup profile={profile} queryClient={queryClient} />;
  if (!demo && !profile.is_approved) return <main className="mx-auto max-w-4xl px-4 py-12"><div className="rounded-2xl bg-amber-50 p-6 text-amber-950"><h1 className="text-xl font-black">Compte vendeur en attente d’approbation</h1><p className="mt-2 text-sm">L’équipe Matadi Store vérifiera votre boutique avant l’ouverture des ventes.</p></div></main>;
  const categories = demo ? demoCategories : data.categories;
  const items = data.orders.flatMap((order) => order.order_items || []);
  const gross = items.reduce((sum, item) => sum + Number(item.unit_price_usd) * item.quantity, 0);
  const commission = items.reduce((sum, item) => sum + Number(item.commission_amount_usd), 0);
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <PageTitle eyebrow="Espace partenaire" title={data.shop.name} description={`${data.shop.neighborhood} · Gérez votre catalogue et vos commandes`} action={<div className="flex flex-wrap gap-2">{data.shop.is_active && <Link to={getShopPath(data.shop)} className="inline-flex items-center gap-2 border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Voir ma vitrine</Link>}<Button onClick={() => { resetProductDraft(); setShowForm(!showForm); }}><PackagePlus size={16} />Ajouter un produit</Button></div>} />
    {!demo && !profile.is_approved && <div className="mb-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Compte en attente d’approbation.</div>}
    {notice && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{notice}</p>}
    <div className="mb-6 grid gap-3 sm:grid-cols-3">
      {[['Chiffre d’affaires brut', formatMoney(gross, 'USD'), TrendingUp], ['Commission Matadi Store', formatMoney(commission, 'USD'), ArrowDownToLine], ['Net à percevoir', formatMoney(gross - commission, 'USD'), Store]].map(([label, amount, Icon]) => <div key={label} className="rounded-2xl bg-white p-4 shadow-card"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><Icon size={17} className="text-brand-700" /></div><p className="mt-2 text-2xl font-black text-slate-900">{amount}</p></div>)}
    </div>
    {showForm && <form onSubmit={saveProduct} className="mb-6 rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">{draft.id ? 'Modifier le produit' : 'Nouveau produit'}</h2><div className="grid gap-3 sm:grid-cols-2">
      <label className="field-label">Nom<input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="field-input" /></label>
      <label className="field-label">Catégorie<select required value={draft.category_id} onChange={(e) => setDraft({ ...draft, category_id: e.target.value })} className="field-input"><option value="">Choisir</option>{(demo ? demoCategories : categories).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select></label>
      <label className="field-label">Prix USD<input required min="0.01" step="0.01" type="number" value={draft.price_usd} onChange={(e) => setDraft({ ...draft, price_usd: e.target.value })} className="field-input" /></label>
      <label className="field-label">Quantité en stock<input required min="0" step="1" type="number" value={draft.stock_qty} onChange={(e) => setDraft({ ...draft, stock_qty: e.target.value })} className="field-input" /></label>
      <label className="field-label sm:col-span-2">Description<textarea rows="2" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="field-input" /></label>
      <div className="field-label sm:col-span-2"><span>Photos du produit (8 maximum, 5 Mo chacune)</span><input aria-label="Ajouter des photos du produit" accept="image/png,image/jpeg,image/webp" multiple type="file" onChange={(e) => { addPhotos(e.target.files || []); e.target.value = ''; }} className="field-input" /><div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{draft.photos.map((photo, index) => <div key={`${photo.url}-${index}`} className="relative"><img src={photo.url} alt={`Photo ${index + 1} de ${draft.name || 'l’article'}`} className="aspect-square w-full border object-cover" /><button type="button" onClick={() => { if (photo.file) { URL.revokeObjectURL(photo.url); previewUrls.current.delete(photo.url); } setDraft((current) => ({ ...current, photos: current.photos.filter((_, photoIndex) => photoIndex !== index) })); }} aria-label={`Supprimer la photo ${index + 1}`} className="absolute right-1 top-1 bg-rose-700 px-2 py-1 text-xs font-bold text-white">Retirer</button>{index === 0 && <span className="absolute bottom-1 left-1 bg-brand-900 px-2 py-1 text-[10px] font-bold text-white">Principale</span>}</div>)}</div></div>
    </div><div className="mt-4 flex gap-2"><Button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button><Button type="button" variant="secondary" onClick={() => { resetProductDraft(); setShowForm(false); }}>Annuler</Button></div></form>}
    <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Mes produits <span className="text-sm font-medium text-slate-400">({data.products.length})</span></h2>{data.products.length === 0 ? <p className="text-sm text-slate-500">Votre catalogue est vide.</p> : <div className="divide-y">{data.products.map((product) => <div key={product.id} className="flex flex-wrap items-center gap-3 py-3"><img src={product.image_url || '/logo.png'} alt="" className="h-12 w-12 rounded-lg bg-slate-100 object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{product.name}</p><p className="text-xs text-slate-500">${Number(product.price_usd).toFixed(2)} · Stock {product.stock_qty}</p></div><button onClick={() => toggleStock(product)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${product.is_available ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{product.is_available ? 'En stock' : 'Rupture'}</button><button onClick={() => editProduct(product)} className="text-xs font-bold text-brand-700">Modifier</button><button onClick={() => deleteProduct(product)} className="text-xs font-bold text-rose-700">Supprimer</button></div>)}</div>}</section>
      <section className="rounded-2xl bg-white p-5 shadow-card"><h2 className="mb-4 font-bold">Commandes entrantes</h2>{data.orders.length === 0 ? <p className="text-sm text-slate-500">Aucune commande pour le moment.</p> : <div className="space-y-3">{data.orders.map((order) => <div key={order.id} className="rounded-xl border border-slate-100 p-3"><div className="flex items-center justify-between gap-2"><p className="font-bold">{order.order_number}</p><StatusPill status={order.status} /></div><p className="mt-2 text-xs text-slate-500">{order.client_name} · {order.client_phone}</p><p className="mt-1 text-xs text-slate-500">{(order.order_items || []).map((item) => `${item.quantity} × ${item.product?.name}`).join(', ')}</p>{order.status === 'pending_shop' && <div className="mt-3 flex gap-2"><Button onClick={() => updateOrder(order, 'preparing')} className="px-3 py-2 text-xs">Accepter</Button><Button onClick={() => updateOrder(order, 'cancelled')} variant="danger" className="px-3 py-2 text-xs">Refuser / Rupture</Button></div>}</div>)}</div>}</section>
    </div>
  </main>;
}

function ShopSetup({ profile, queryClient }) {
  const [form, setForm] = useState({ name: '', description: '', neighborhood: 'Kinkanda', zone: 'A', phone: '', whatsapp: '' });
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState('');
  async function createShop(event) {
    event.preventDefault();
    let logoUrl = null;
    if (logo) {
      const path = `${profile.id}/shops/${crypto.randomUUID()}-${logo.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
      const { error: uploadError } = await supabase.storage.from('product-images').upload(path, logo, { contentType: logo.type });
      if (uploadError) { setError(uploadError.message); return; }
      logoUrl = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
    }
    const { error: insertError } = await supabase.from('shops').insert({ ...form, logo_url: logoUrl, owner_id: profile.id, is_active: false });
    if (insertError) setError(insertError.message);
    else queryClient.invalidateQueries({ queryKey: ['vendor', profile.id] });
  }
  return <main className="mx-auto max-w-2xl px-4 py-10"><div className="rounded-2xl bg-white p-6 shadow-card"><h1 className="text-2xl font-black">Créer ma boutique</h1><p className="mt-1 text-sm text-slate-500">Votre boutique sera soumise à l’approbation de l’équipe.</p><form onSubmit={createShop} className="mt-5 grid gap-3">
    <label className="field-label">Nom de la boutique<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field-input" /></label>
    <label className="field-label">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field-input" /></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="field-label">Quartier<input required value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} className="field-input" /></label><label className="field-label">Zone<select value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="field-input"><option>A</option><option>B</option><option>C</option></select></label></div>
    <label className="field-label">Téléphone<input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field-input" /></label>
    <label className="field-label">WhatsApp<input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="field-input" /></label>
    <label className="field-label">Logo de la boutique<input accept="image/png,image/jpeg,image/webp" type="file" onChange={(e) => setLogo(e.target.files?.[0] || null)} className="field-input" /></label>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}<Button type="submit">Soumettre ma boutique</Button>
  </form></div></main>;
}
