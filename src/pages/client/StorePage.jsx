import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, MessageCircle, Phone, Share2, Store as StoreIcon } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard, LoadingState } from '../../components/UI.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { demoProducts, demoShops } from '../../data/demo.js';
import { supabase } from '../../lib/supabase.js';
import { getShopSlug } from '../../utils/shops.js';

async function loadStore(slug) {
  if (!supabase) {
    const shop = demoShops.find((item) => getShopSlug(item) === slug);
    if (!shop) return null;
    return { shop, products: demoProducts.filter((product) => product.shop_id === shop.id && product.is_available && product.stock_qty > 0) };
  }

  const { data: shop, error: shopError } = await supabase.from('shops')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (shopError) throw shopError;
  if (!shop) return null;

  const { data: products, error: productsError } = await supabase.from('products')
    .select('*, category:categories(*)')
    .eq('shop_id', shop.id)
    .eq('is_available', true)
    .gt('stock_qty', 0)
    .order('created_at', { ascending: false });
  if (productsError) throw productsError;
  return { shop, products: products || [] };
}

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Le navigateur ne permet pas de copier le lien.');
}

export default function StorePage() {
  const { shopSlug } = useParams();
  const { addToCart } = useApp();
  const [shareMessage, setShareMessage] = useState('');
  const { data, isLoading, error } = useQuery({
    queryKey: ['store', shopSlug],
    queryFn: () => loadStore(shopSlug),
    enabled: Boolean(shopSlug)
  });
  const groups = useMemo(() => {
    const grouped = new Map();
    for (const product of data?.products || []) {
      const name = product.category?.name || 'Autres produits';
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name).push(product);
    }
    return [...grouped.entries()];
  }, [data?.products]);

  async function shareStore() {
    setShareMessage('');
    try {
      await copyToClipboard(`${window.location.origin}/${encodeURIComponent(shopSlug)}`);
      setShareMessage('Lien de la boutique copié.');
    } catch (copyError) {
      setShareMessage(copyError.message || 'Impossible de copier le lien.');
    }
  }

  if (isLoading) return <LoadingState label="Chargement de la boutique…" variant="store" />;
  if (error) return <main className="mx-auto max-w-3xl px-4 py-12"><p role="alert" className="bg-rose-50 p-4 text-rose-700">La boutique n’a pas pu être chargée : {error.message}</p><Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-700"><ArrowLeft size={16} />Retour à l’accueil</Link></main>;
  if (!data) return <main className="mx-auto max-w-3xl px-4 py-16 text-center"><div className="mx-auto grid h-14 w-14 place-items-center bg-slate-100 text-slate-500"><StoreIcon size={25} /></div><h1 className="mt-4 text-2xl font-black text-slate-900">Boutique introuvable</h1><p className="mt-2 text-sm text-slate-500">Cette boutique n’existe pas, n’est plus disponible ou son lien a changé.</p><Link to="/" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-700"><ArrowLeft size={16} />Retour à l’accueil</Link></main>;

  const { shop, products } = data;
  const phone = String(shop.phone || '').replace(/[^\d+]/g, '');
  const whatsapp = String(shop.whatsapp || shop.phone || '').replace(/\D/g, '');
  const banner = shop.banner_url || '/images/ms-banner.jpeg';
  return <main className="pb-8">
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-8">
      <Link to="/" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-900"><ArrowLeft size={16} />Toutes les boutiques</Link>
    </div>
    <header className="w-full overflow-hidden bg-white shadow-card">
      <div className="relative h-40 bg-slate-200 bg-cover bg-center sm:h-56 md:h-72" style={{ backgroundImage: `linear-gradient(90deg, rgb(15 23 42 / 72%), rgb(15 23 42 / 18%)), url("${banner}")` }}>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-4 sm:p-7">
          <img src={shop.logo_url || '/logo.png'} alt={`Logo ${shop.name}`} className="h-16 w-16 shrink-0 border-2 border-white bg-white object-contain p-1 sm:h-24 sm:w-24" />
          <div className="min-w-0 pb-1 text-white">
            <h1 className="text-2xl font-black sm:text-4xl">{shop.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/90"><MapPin size={15} />{shop.neighborhood}, Matadi · Zone {shop.zone}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <p className="text-sm leading-6 text-slate-600">{shop.description || 'Découvrez les produits proposés par cette boutique à Matadi.'}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {phone && <a href={`tel:${phone}`} className="inline-flex items-center gap-2 font-semibold text-brand-700"><Phone size={16} />{shop.phone}</a>}
            {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-emerald-700"><MessageCircle size={16} />WhatsApp</a>}
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <button type="button" onClick={shareStore} className="inline-flex items-center gap-2 bg-brand-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"><Share2 size={16} />Partager la boutique</button>
          {shareMessage && <p role="status" className={`text-xs ${shareMessage.includes('copié') ? 'text-emerald-700' : 'text-rose-700'}`}>{shareMessage}</p>}
        </div>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Catalogue boutique</p><h2 className="mt-1 text-2xl font-black text-slate-900">Nos produits</h2></div><p className="text-sm text-slate-500">{products.length} produit{products.length === 1 ? '' : 's'}</p></div>
      {groups.length === 0 ? <p className="bg-white p-8 text-center text-sm text-slate-500">Cette boutique n’a pas encore de produits disponibles.</p>
        : <div className="space-y-8">{groups.map(([category, items]) => <section key={category} aria-label={category}>
          <h3 className="mb-3 border-b border-slate-200 pb-2 text-lg font-bold text-slate-900">{category}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{items.map((product) => <ProductCard key={product.id} product={{ ...product, shop }} onAdd={addToCart} />)}</div>
        </section>)}</div>}
    </section>
  </main>;
}
