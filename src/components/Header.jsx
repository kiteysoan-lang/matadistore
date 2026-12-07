import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MapPin, Menu, ShoppingBag, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Header() {
  const { currency, setCurrency, cart, profile, signOut } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const links = [
    { to: '/', label: 'Accueil' },
    { to: '/commandes', label: 'Mes commandes' },
    ...(profile ? [{ to: profile.role === 'client' ? '/' : `/${profile.role}`, label: 'Mon espace' }] : [])
  ];
  async function logout() {
    try { await signOut(); navigate('/'); }
    catch (error) { window.alert(error.message); }
  }
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Matadi Store" className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-lg font-black tracking-tight text-brand-900">Matadi<span className="text-emerald-600">Store</span></span>
        </Link>
        <div className="hidden items-center gap-7 md:flex">
          <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={14} />Matadi, RDC</span>
          <nav className="flex items-center gap-5">
            {links.map((link) => <NavLink key={link.to} to={link.to} className={({ isActive }) => `text-sm font-semibold ${isActive ? 'text-brand-900' : 'text-slate-500 hover:text-brand-900'}`}>{link.label}</NavLink>)}
          </nav>
          <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-bold">
            {['USD', 'CDF'].map((value) => <button key={value} onClick={() => setCurrency(value)} className={`rounded-md px-2.5 py-1.5 ${currency === value ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-500'}`}>{value}</button>)}
          </div>
          <Link to="/panier" className="relative rounded-xl bg-brand-50 p-2.5 text-brand-900"><ShoppingBag size={19} />{cart.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</Link>
          {profile ? <button onClick={logout} className="text-sm font-semibold text-slate-500 hover:text-rose-600">Quitter</button> : <Link to="/connexion" className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-bold text-white"><UserRound size={16} />Connexion</Link>}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <Link to="/panier" className="relative rounded-xl bg-brand-50 p-2 text-brand-900"><ShoppingBag size={18} />{cart.length > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-emerald-600 px-1 text-[9px] text-white">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</Link>
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Ouvrir le menu" className="rounded-xl p-2 text-slate-700">{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </div>
      {menuOpen && <div className="border-t bg-white px-4 py-4 md:hidden">
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500"><MapPin size={14} />Matadi, RDC
          <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="ml-auto rounded-lg border px-2 py-1 text-slate-700"><option>USD</option><option>CDF</option></select>
        </div>
        <nav className="grid gap-3">{links.map((link) => <Link onClick={() => setMenuOpen(false)} key={link.to} to={link.to} className="py-1 text-sm font-semibold text-slate-700">{link.label}</Link>)}
          {profile ? <button onClick={logout} className="py-1 text-left text-sm font-semibold text-rose-600">Déconnexion</button> : <Link onClick={() => setMenuOpen(false)} to="/connexion" className="py-1 text-sm font-semibold text-brand-900">Se connecter</Link>}
        </nav>
      </div>}
    </header>
  );
}
