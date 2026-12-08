import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { demoProducts } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, LoadingState } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import { getShopPath } from '../../utils/shops.js';

async function getProduct(id) {
  if (!supabase) return demoProducts.find((item) => item.id === id) || null;
  const { data, error } = await supabase.from('products').select('*, category:categories(*), shop:shops(*)').eq('id', id).single();
  if (error) throw error;
  return data;
}

export default function ProductDetail() {
  const { id } = useParams();
  const { data: product, isLoading, error } = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) });
  const { currency, settings, addToCart } = useApp();
  const [activeImage, setActiveImage] = useState(0);
  if (isLoading) return <LoadingState label="Chargement du produit…" variant="product" />;
  if (error || !product) return <div className="mx-auto max-w-5xl px-4 py-12"><p className="text-rose-700">Produit introuvable ou indisponible.</p><Link className="mt-4 inline-block text-brand-700" to="/">Retour au catalogue</Link></div>;
  const images = [...new Set([...(product.image_urls || []), product.image_url].filter(Boolean))];
  const selectedImage = images[activeImage] || '/logo.png';
  return <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
    <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-900"><ArrowLeft size={16} />Retour au catalogue</Link>
    <div className="grid gap-7 bg-white p-4 shadow-card sm:p-7 md:grid-cols-2">
      <div>
        <div className="relative overflow-hidden bg-slate-100">
          <img src={selectedImage} alt={`${product.name} — photo ${activeImage + 1}`} className="aspect-square w-full object-cover" />
          {images.length > 1 && <>
            <button type="button" onClick={() => setActiveImage((activeImage - 1 + images.length) % images.length)} aria-label="Photo précédente" className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 text-brand-900"><ChevronLeft size={20} /></button>
            <button type="button" onClick={() => setActiveImage((activeImage + 1) % images.length)} aria-label="Photo suivante" className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 text-brand-900"><ChevronRight size={20} /></button>
          </>}
        </div>
        {images.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{images.map((image, index) => <button key={image} type="button" onClick={() => setActiveImage(index)} aria-label={`Afficher la photo ${index + 1}`} aria-current={activeImage === index} className={`shrink-0 border-2 ${activeImage === index ? 'border-brand-700' : 'border-transparent'}`}><img src={image} alt="" className="h-16 w-16 object-cover" /></button>)}</div>}
      </div>
      <div className="flex flex-col justify-center py-2">
        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{product.category?.name || 'Produit local'}</span>
        <h1 className="mt-4 text-3xl font-black text-slate-900">{product.name}</h1>
        <p className="mt-3 leading-7 text-slate-600">{product.description || 'Un produit proposé par votre commerce de proximité à Matadi.'}</p>
        <p className="mt-5 text-3xl font-black text-brand-900">{formatMoney(Number(product.price_usd), currency, settings.usd_to_cdf_rate)}</p>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500"><MapPin size={16} />{product.shop ? <Link to={getShopPath(product.shop)} className="font-semibold text-brand-700 hover:text-brand-900">{product.shop.name}</Link> : 'Commerce partenaire'} · {product.shop?.neighborhood || 'Matadi'}</div>
        <p className={`mt-4 text-sm font-semibold ${product.is_available && product.stock_qty > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{product.is_available && product.stock_qty > 0 ? `${product.stock_qty} en stock` : 'Rupture de stock'}</p>
        <Button onClick={() => addToCart(product)} disabled={!product.is_available || product.stock_qty < 1} className="mt-6 w-full sm:w-fit"><ShoppingBag size={17} />Ajouter au panier</Button>
      </div>
    </div>
  </main>;
}
