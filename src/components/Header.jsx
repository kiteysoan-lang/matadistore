import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Download, MapPin, Menu, Moon, ShoppingBag, Sun, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

function isStandaloneApp() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export default function Header() {
  const { currency, setCurrency, theme, setTheme, cart, profile, signOut } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(isStandaloneApp);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const navigate = useNavigate();
  const links = [
    { to: '/', label: 'Accueil' },
    { to: '/commandes', label: 'Mes commandes' },
    ...(profile ? [{ to: profile.role === 'client' ? '/mon-espace' : `/${profile.role}`, label: 'Mon espace' }] : [])
  ];
  async function logout() {
    try { await signOut(); navigate('/'); }
    catch (error) { window.alert(error.message); }
  }
  useEffect(() => {
    function handleInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }
    function handleAppInstalled() {
      setIsInstalled(true);
      setInstallPrompt(null);
      setInstallHelpOpen(false);
    }
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);
  async function installApp() {
    setMenuOpen(false);
    if (!installPrompt) {
      setInstallHelpOpen(true);
      return;
    }
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === 'accepted') setIsInstalled(true);
    } catch (error) {
      window.alert(`Impossible de démarrer l’installation : ${error.message}`);
    }
  }
  const installButton = (mobile = false) => (
    <button
      type="button"
      onClick={installApp}
      aria-label="Installer Matadi Store"
      title="Installer Matadi Store"
      className={mobile
        ? 'rounded-xl bg-brand-50 p-2 text-brand-900'
        : 'inline-flex items-center gap-2 rounded-xl border border-brand-100 px-3 py-2 text-sm font-bold text-brand-900 hover:bg-brand-50'}
    >
      <Download size={mobile ? 18 : 16} />
      {!mobile && <span>Installer</span>}
    </button>
  );
  const themeButton = (mobile = false) => {
    const DarkIcon = theme === 'dark' ? Sun : Moon;
    return <button
      type="button"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label={`Activer le mode ${theme === 'dark' ? 'clair' : 'sombre'}`}
      aria-pressed={theme === 'dark'}
      title={`Mode ${theme === 'dark' ? 'clair' : 'sombre'}`}
      className={mobile
        ? 'inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-slate-700 dark:text-slate-200'
        : 'inline-flex items-center gap-2 border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}
    >
      <DarkIcon size={mobile ? 18 : 16} />
      {mobile ? (theme === 'dark' ? 'Mode clair' : 'Mode sombre') : null}
    </button>;
  };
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
          {themeButton()}
          {!isInstalled && installButton()}
          <Link to="/panier" className="relative rounded-xl bg-brand-50 p-2.5 text-brand-900"><ShoppingBag size={19} />{cart.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</Link>
          {profile ? <button onClick={logout} className="text-sm font-semibold text-slate-500 hover:text-rose-600">Quitter</button> : <Link to="/connexion" className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-bold text-white"><UserRound size={16} />Connexion</Link>}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          {!isInstalled && installButton(true)}
          <Link to="/panier" className="relative rounded-xl bg-brand-50 p-2 text-brand-900"><ShoppingBag size={18} />{cart.length > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-emerald-600 px-1 text-[9px] text-white">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</Link>
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Ouvrir le menu" className="rounded-xl p-2 text-slate-700">{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </div>
      {menuOpen && <div className="border-t bg-white px-4 py-4 md:hidden">
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500"><MapPin size={14} />Matadi, RDC
          <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="ml-auto rounded-lg border px-2 py-1 text-slate-700"><option>USD</option><option>CDF</option></select>
        </div>
        <div className="mb-3">{themeButton(true)}</div>
        <nav className="grid gap-3">{links.map((link) => <Link onClick={() => setMenuOpen(false)} key={link.to} to={link.to} className="py-1 text-sm font-semibold text-slate-700">{link.label}</Link>)}
          {!isInstalled && <button type="button" onClick={installApp} className="inline-flex items-center gap-2 py-1 text-left text-sm font-semibold text-brand-900"><Download size={16} />Installer l’application</button>}
          {profile ? <button onClick={logout} className="py-1 text-left text-sm font-semibold text-rose-600">Déconnexion</button> : <Link onClick={() => setMenuOpen(false)} to="/connexion" className="py-1 text-sm font-semibold text-brand-900">Se connecter</Link>}
        </nav>
      </div>}
      {installHelpOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={() => setInstallHelpOpen(false)}>
        <section role="dialog" aria-modal="true" aria-labelledby="install-help-title" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="install-help-title" className="text-lg font-black text-brand-900">Installer Matadi Store</h2>
              <p className="mt-1 text-sm text-slate-600">Ajoutez l’application à votre écran d’accueil pour y accéder rapidement.</p>
            </div>
            <button type="button" onClick={() => setInstallHelpOpen(false)} aria-label="Fermer" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
          </div>
          <ol className="mt-5 grid gap-3 text-sm text-slate-700">
            <li><strong>Android ou ordinateur :</strong> ouvrez le menu du navigateur, puis choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».</li>
            <li><strong>iPhone ou iPad :</strong> dans Safari, touchez Partager, puis « Sur l’écran d’accueil » et « Ajouter ».</li>
          </ol>
          <button type="button" onClick={() => setInstallHelpOpen(false)} className="mt-5 w-full rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-bold text-white">Compris</button>
        </section>
      </div>}
    </header>
  );
}
