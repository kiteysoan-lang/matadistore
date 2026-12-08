import { NavLink } from 'react-router-dom';
import { House, Search, ShoppingBag, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function MobileNavigation() {
  const { profile, cart } = useApp();
  const accountPath = profile?.role === 'client' ? '/mon-espace' : profile ? `/${profile.role}` : '/connexion';
  const accountLabel = profile ? 'Espace' : 'Profil';
  const links = [
    { to: '/', label: 'Accueil', icon: House, end: true },
    { to: '/search', label: 'Recherche', icon: Search },
    { to: '/panier', label: 'Panier', icon: ShoppingBag, badge: cart.reduce((sum, item) => sum + item.quantity, 0) },
    { to: accountPath, label: accountLabel, icon: UserRound }
  ];
  return <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
    {links.map(({ to, label, icon: Icon, end, badge }) => <NavLink key={label} to={to} end={end} className={({ isActive }) => `relative flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-brand-900' : 'text-slate-500'}`}>
      <span className="relative"><Icon size={20} />{badge > 0 && <span className="absolute -right-2 -top-2 min-w-4 bg-emerald-600 px-1 text-center text-[9px] leading-4 text-white">{badge}</span>}</span>
      <span>{label}</span>
    </NavLink>)}
  </nav>;
}
