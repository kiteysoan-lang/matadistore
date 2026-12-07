import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Minus, Plus, ShoppingBag } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { demoProducts } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, LoadingState } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';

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
  if (isLoading) return <LoadingState />;
  if (error || !product) return <div className="mx-auto max-w-5xl px-4 py-12"><p className="text-rose-700">Produit introuvable ou indisponible.</p><Link className="mt-4 inline-block text-brand-700" to="/">Retour au catalogue</Link></div>;
  return <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
    <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-900"><ArrowLeft size={16} />Retour au catalogue</Link>
    <div className="grid gap-7 rounded-3xl bg-white p-4 shadow-card sm:p-7 md:grid-cols-2">
      <div className="overflow-hidden rounded-2xl bg-slate-100"><img src={product.image_url || '/logo.png'} alt={product.name} className="aspect-square w-full object-cover" /></div>
      <div className="flex flex-col justify-center py-2">
        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{product.category?.name || 'Produit local'}</span>
        <h1 className="mt-4 text-3xl font-black text-slate-900">{product.name}</h1>
        <p className="mt-3 leading-7 text-slate-600">{product.description || 'Un produit proposé par votre commerce de proximité à Matadi.'}</p>
        <p className="mt-5 text-3xl font-black text-brand-900">{formatMoney(Number(product.price_usd), currency, settings.usd_to_cdf_rate)}</p>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500"><MapPin size={16} />{product.shop?.name || 'Commerce partenaire'} · {product.shop?.neighborhood || 'Matadi'}</div>
        <p className={`mt-4 text-sm font-semibold ${product.is_available && product.stock_qty > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{product.is_available && product.stock_qty > 0 ? `${product.stock_qty} en stock` : 'Rupture de stock'}</p>
        <Button onClick={() => addToCart(product)} disabled={!product.is_available || product.stock_qty < 1} className="mt-6 w-full sm:w-fit"><ShoppingBag size={17} />Ajouter au panier</Button>
      </div>
    </div>
  </main>;
}
