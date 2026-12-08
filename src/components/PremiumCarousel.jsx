import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react';
import { ProductCard } from './UI.jsx';

export default function PremiumCarousel({ products, onAdd }) {
  const slider = useRef(null);
  const featured = products.filter((product) => product.shop?.is_premium);
  if (!featured.length) return null;
  function scroll(direction) {
    slider.current?.scrollBy({ left: direction * slider.current.clientWidth * 0.85, behavior: 'smooth' });
  }
  return <section aria-label="Produits des boutiques premium" className="my-5 py-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-amber-700"><Crown size={15} />Sélection premium</p><h2 className="mt-1 text-xl font-black text-slate-900">À la une à Matadi</h2></div>
      <div className="flex gap-2"><button type="button" onClick={() => scroll(-1)} aria-label="Produits précédents" className="border border-slate-200 bg-white p-2 text-brand-900"><ChevronLeft size={18} /></button><button type="button" onClick={() => scroll(1)} aria-label="Produits suivants" className="border border-slate-200 bg-white p-2 text-brand-900"><ChevronRight size={18} /></button></div>
    </div>
    <div ref={slider} className="grid auto-cols-[72%] grid-flow-col gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 sm:auto-cols-[38%] lg:auto-cols-[24%]">
      {featured.map((product) => <div key={product.id} className="snap-start"><ProductCard product={product} onAdd={onAdd} /></div>)}
    </div>
  </section>;
}
