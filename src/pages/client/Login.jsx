import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Store, Truck, UserRound, ShieldCheck, Crown } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { Button } from '../../components/UI.jsx';
import { neighborhoods } from '../../data/demo.js';

const demoRoles = [
  { role: 'client', title: 'Client', icon: UserRound, description: 'Commander et suivre mes achats' },
  { role: 'vendor', title: 'Boutique', icon: Store, description: 'Gérer mes produits et commandes' },
  { role: 'ambassador', title: 'Ambassadeur', icon: Crown, description: 'Suivre mes boutiques et commissions' },
  { role: 'driver', title: 'Livreur', icon: Truck, description: 'Voir mes livraisons' },
  { role: 'admin', title: 'Admin', icon: ShieldCheck, description: 'Ouvrir le tableau de bord' }
];

export default function Login() {
  const { signIn, signUp, setProfile, profile, isSupabaseConfigured } = useApp();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', full_name: '', phone: '', neighborhood: '', requested_role: 'client' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (profile) return <Navigate to={profile.role === 'client' ? '/' : `/${profile.role}`} replace />;
  function patch(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  async function submit(event) {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      if (mode === 'login') {
        const signedInProfile = await signIn(form);
        navigate(signedInProfile?.role && signedInProfile.role !== 'client' ? `/${signedInProfile.role}` : '/');
      }
      else {
        const result = await signUp(form);
        if (result.session) navigate('/');
        else setMessage('Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse avant de vous connecter.');
      }
    } catch (authError) { setError(authError.message || 'Connexion impossible.'); }
    finally { setBusy(false); }
  }
  function demoLogin(role) {
    const demoProfile = { id: `demo-${role}`, role, full_name: `Compte démo ${role}`, phone: '+243810000000', neighborhood: 'Kinkanda', is_approved: true, ambassador_commission_rate: 0.02 };
    setProfile(demoProfile);
    localStorage.setItem('matadi-demo-profile', JSON.stringify(demoProfile));
    navigate(role === 'client' ? '/' : `/${role}`);
  }
  return <main className="mx-auto grid min-h-[calc(100vh-68px)] max-w-6xl items-center gap-8 px-4 py-8 md:grid-cols-2 sm:px-6">
    <div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Bienvenue chez vous</p><h1 className="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Le commerce de Matadi, à portée de main.</h1><p className="mt-3 max-w-lg text-slate-500">Connectez-vous pour suivre vos commandes, gérer votre boutique ou rejoindre notre réseau de livraison.</p><img src="/logo.png" alt="Logo Matadi Store" className="mt-7 hidden h-40 w-40 rounded-3xl bg-white object-contain p-2 shadow-card md:block" /></div>
    <section className="rounded-3xl bg-white p-5 shadow-card sm:p-7">
      <div className="mb-5 flex rounded-xl bg-slate-100 p-1"><button onClick={() => setMode('login')} className={`flex-1 rounded-lg py-2.5 text-sm font-bold ${mode === 'login' ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-500'}`}>Connexion</button><button onClick={() => setMode('signup')} className={`flex-1 rounded-lg py-2.5 text-sm font-bold ${mode === 'signup' ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-500'}`}>Créer un compte</button></div>
      <form onSubmit={submit} className="space-y-3">
        {mode === 'signup' && <>
          <label className="field-label">Nom complet<input required minLength="2" value={form.full_name} onChange={(e) => patch('full_name', e.target.value)} className="field-input" placeholder="Votre nom" /></label>
          <label className="field-label">Téléphone<input required type="tel" value={form.phone} onChange={(e) => patch('phone', e.target.value)} className="field-input" placeholder="+243…" /></label>
          <label className="field-label">Quartier<select value={form.neighborhood} onChange={(e) => patch('neighborhood', e.target.value)} className="field-input"><option value="">Choisir un quartier</option>{neighborhoods.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field-label">Type de compte<select value={form.requested_role} onChange={(e) => patch('requested_role', e.target.value)} className="field-input"><option value="client">Client</option><option value="vendor">Vendeur — soumettre une boutique</option><option value="driver">Livreur partenaire</option></select><span className="text-xs font-normal text-slate-400">Les comptes vendeur et livreur doivent être approuvés par Matadi Store.</span></label>
        </>}
        <label className="field-label">Adresse e-mail<input required type="email" autoComplete="email" value={form.email} onChange={(e) => patch('email', e.target.value)} className="field-input" placeholder="vous@exemple.com" /></label>
        <label className="field-label">Mot de passe<input required minLength="6" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => patch('password', e.target.value)} className="field-input" placeholder="6 caractères minimum" /></label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte client'}</Button>
      </form>
      {!isSupabaseConfigured && <div className="mt-6 border-t pt-5"><p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Mode démonstration — accès rapide</p><div className="grid grid-cols-2 gap-2">{demoRoles.map(({ role, title, icon: Icon, description }) => <button key={role} onClick={() => demoLogin(role)} title={description} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-left hover:border-brand-600 hover:bg-brand-50"><Icon size={17} className="shrink-0 text-brand-700" /><span className="text-sm font-bold text-slate-800">{title}</span></button>)}</div></div>}
      <p className="mt-5 text-center text-xs text-slate-500"><Link to="/" className="font-semibold text-brand-700">← Retour à l’accueil</Link></p>
    </section>
  </main>;
}
