import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, ShoppingBag } from 'lucide-react';
import { useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { demoProducts } from '../../data/demo.js';
import { useApp } from '../../context/AppContext.jsx';
import { Button, LoadingState, ProductCard } from '../../components/UI.jsx';
import { formatMoney } from '../../utils/currency.js';
import { getShopPath } from '../../utils/shops.js';

async function getProduct(id) {
  if (!supabase) return demoProducts.find((item) => item.id === id) || null;
  const { data, error } = await supabase.from('products').select('*, category:categories(*), shop:shops(*)').eq('id', id).single();
  if (error) throw error;
  return data;
}

async function getRecommendations(product) {
  const fallbackProducts = demoProducts
    .filter((item) => item.id !== product.id && item.category_id === product.category_id && item.is_available && item.stock_qty > 0)
    .slice(0, 8);
  if (!supabase) return { products: fallbackProducts, boughtTogether: false };

  const { data: relatedItems, error: relatedError } = await supabase.rpc('get_related_products', {
    p_product_id: product.id,
    p_limit: 8
  });
  if (relatedError) throw relatedError;

  if (relatedItems?.length) {
    const productIds = relatedItems.map((item) => item.product_id);
    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(*), shop:shops(*)')
      .in('id', productIds)
      .eq('is_available', true)
      .gt('stock_qty', 0);
    if (error) throw error;
    const productsById = new Map((data || []).map((item) => [item.id, item]));
    return {
      products: productIds.map((id) => productsById.get(id)).filter(Boolean),
      boughtTogether: true
    };
  }

  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), shop:shops(*)')
    .eq('category_id', product.category_id)
    .neq('id', product.id)
    .eq('is_available', true)
    .gt('stock_qty', 0)
    .limit(8);
  if (error) throw error;
  return { products: data || [], boughtTogether: false };
}

export default function ProductDetail() {
  const { id } = useParams();
  const { data: product, isLoading, error } = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) });
  const { currency, settings, addToCart } = useApp();
  const recommendationsQuery = useQuery({
    queryKey: ['product-recommendations', id],
    queryFn: () => getRecommendations(product),
    enabled: Boolean(product)
  });
  const [activeImage, setActiveImage] = useState(0);
  const touchStartX = useRef(null);
  if (isLoading) return <LoadingState label="Chargement du produit…" variant="product" />;
  if (error || !product) return <div className="mx-auto max-w-5xl px-4 py-12"><p className="text-rose-700">Produit introuvable ou indisponible.</p><Link className="mt-4 inline-block text-brand-700" to="/">Retour au catalogue</Link></div>;
  const images = [...new Set([product.image_url, ...(product.image_urls || [])].filter(Boolean))];
  const selectedImage = images[activeImage] || '/logo.png';
  const available = product.is_available && product.stock_qty > 0;
  function showPreviousImage() {
    setActiveImage((current) => (current - 1 + images.length) % images.length);
  }
  function showNextImage() {
    setActiveImage((current) => (current + 1) % images.length);
  }
  function handleTouchStart(event) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }
  function handleTouchEnd(event) {
    if (touchStartX.current === null || images.length < 2) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distance) > 45) distance > 0 ? showPreviousImage() : showNextImage();
    touchStartX.current = null;
  }
  return <main className="mx-auto max-w-6xl pb-8 sm:px-6 sm:py-8 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] md:gap-x-8 md:gap-y-4">
    <Link to="/" className="mb-1 hidden items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-900 md:col-span-2 md:flex"><ArrowLeft size={16} />Retour au catalogue</Link>
    <div className="h-[min(82vw,460px)] max-h-[50svh] w-full bg-slate-100 dark:bg-slate-950 md:col-start-1 md:row-start-2 md:aspect-square md:h-auto md:max-h-[620px]">
      <div className="relative h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-950 md:aspect-square md:max-h-[620px]">
        <img
          src={selectedImage}
          alt={`${product.name} — photo ${activeImage + 1}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="h-full w-full select-none object-contain"
        />
        <Link to="/" aria-label="Retour au catalogue" className="absolute left-4 top-4 grid h-10 w-10 place-items-center bg-black/55 text-white backdrop-blur-sm md:hidden"><ArrowLeft size={20} /></Link>
        {images.length > 1 && <>
          <span className="absolute right-4 top-4 bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm md:hidden">{activeImage + 1} / {images.length}</span>
          <button type="button" onClick={showPreviousImage} aria-label="Photo précédente" className="absolute left-3 top-1/2 hidden -translate-y-1/2 bg-white/90 p-2 text-brand-900 shadow md:block"><ChevronLeft size={20} /></button>
          <button type="button" onClick={showNextImage} aria-label="Photo suivante" className="absolute right-3 top-1/2 hidden -translate-y-1/2 bg-white/90 p-2 text-brand-900 shadow md:block"><ChevronRight size={20} /></button>
          <span className="absolute bottom-3 right-3 hidden bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 md:block">{activeImage + 1} / {images.length}</span>
        </>}
      </div>
    </div>
    {images.length > 0 && <div aria-label="Photos du produit" className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 sm:px-0 md:col-start-1 md:row-start-3 md:border-0 md:bg-transparent md:py-4">
      {images.map((image, index) => <button key={image} type="button" onClick={() => setActiveImage(index)} aria-label={`Afficher la photo ${index + 1}`} aria-current={activeImage === index} className={`shrink-0 border-2 p-0.5 ${activeImage === index ? 'border-brand-700' : 'border-transparent'}`}>
        <img src={image} alt="" loading="lazy" className="h-16 w-16 object-cover sm:h-[4.5rem] sm:w-[4.5rem]" />
      </button>)}
    </div>}
    <section className="mx-auto mt-0 max-w-6xl bg-white px-4 py-5 dark:bg-slate-900 sm:mt-4 sm:px-6 sm:py-6 md:col-start-2 md:row-start-2 md:row-span-2 md:mt-0 md:mx-0 md:block md:w-full md:self-start">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">{product.category?.name || 'Produit local'}</span>
          <span className={`shrink-0 text-xs font-semibold ${available ? 'text-emerald-700' : 'text-rose-600'}`}>{available ? `${product.stock_qty} en stock` : 'Rupture de stock'}</span>
        </div>
        <h1 className="mt-3 text-[1.35rem] font-semibold leading-7 tracking-tight text-slate-900 sm:text-2xl sm:leading-8">{product.name}</h1>
        <p className="mt-3 text-[1.65rem] font-bold leading-tight tracking-tight text-rose-600 sm:text-3xl">{formatMoney(Number(product.price_usd), currency, settings.usd_to_cdf_rate)}</p>
        <div className="mt-3 flex items-center gap-1.5 text-[13px] text-slate-500"><MapPin size={15} className="shrink-0" />{product.shop ? <Link to={getShopPath(product.shop)} className="font-semibold text-brand-700 hover:underline">{product.shop.name}</Link> : 'Commerce partenaire'}<span>· {product.shop?.neighborhood || 'Matadi'}</span></div>
        <p className="mt-5 whitespace-pre-line text-sm leading-6 text-slate-600">{product.description || 'Un produit proposé par votre commerce de proximité à Matadi.'}</p>
        <Button onClick={() => addToCart(product)} disabled={!available} className="mt-6 min-h-12 w-full bg-rose-600 text-base font-bold hover:bg-rose-700 md:w-fit"><ShoppingBag size={18} />Ajouter au panier</Button>
      </div>
    </section>
    <section className="mt-6 px-4 sm:px-0 md:col-span-2" aria-labelledby="recommendations-title">
      <h2 id="recommendations-title" className="mb-4 text-lg font-bold text-slate-900">
        {recommendationsQuery.data?.boughtTogether ? 'Souvent achetés ensemble' : 'À découvrir également'}
      </h2>
      {recommendationsQuery.isLoading && <div className="h-48 animate-pulse bg-slate-100 dark:bg-slate-800" aria-label="Chargement des suggestions" />}
      {recommendationsQuery.error && <p className="text-sm text-rose-600">Les suggestions ne sont pas disponibles pour le moment.</p>}
      {recommendationsQuery.data?.products.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {recommendationsQuery.data.products.map((item) => <ProductCard key={item.id} product={item} onAdd={addToCart} />)}
      </div>}
      {!recommendationsQuery.isLoading && !recommendationsQuery.error && recommendationsQuery.data?.products.length === 0 && (
        <p className="text-sm text-slate-500">Aucune suggestion pour le moment.</p>
      )}
    </section>
  </main>;
}
