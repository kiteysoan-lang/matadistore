import { Apple, Headphones, House, Pill, Shirt, ShoppingBag, Sparkles } from 'lucide-react';

const icons = {
  apple: Apple,
  headphones: Headphones,
  house: House,
  pill: Pill,
  shirt: Shirt,
  sparkles: Sparkles,
  'shopping-bag': ShoppingBag
};

export default function CategoryIcon({ name, size = 16, className = '' }) {
  const Icon = icons[name] || ShoppingBag;
  return <Icon size={size} aria-hidden="true" className={className} />;
}
