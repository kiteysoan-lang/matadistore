import { Link } from 'react-router-dom';
import { ArrowRight, Handshake, PackageCheck, UserRound } from 'lucide-react';
import { PageTitle } from '../../components/UI.jsx';
import { useApp } from '../../context/AppContext.jsx';

export default function ClientSpace() {
  const { profile } = useApp();

  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <PageTitle eyebrow="Votre compte Matadi Store" title="Mon espace" description="Retrouvez vos achats et gérez votre participation au réseau local." />
    <section className="mb-5 flex items-center gap-3 border border-slate-200 bg-white p-4">
      <UserRound className="shrink-0 text-brand-700" size={22} />
      <div className="min-w-0">
        <p className="font-bold text-slate-900">{profile?.full_name || 'Client Matadi Store'}</p>
        <p className="text-sm text-slate-500">{[profile?.phone, profile?.neighborhood].filter(Boolean).join(' · ') || 'Compte client'}</p>
      </div>
    </section>
    <div className="grid gap-4 sm:grid-cols-2">
      <Link to="/commandes" className="group border border-slate-200 bg-white p-5 transition hover:border-brand-700">
        <PackageCheck className="text-brand-700" size={24} />
        <h2 className="mt-4 font-bold text-slate-900">Mes commandes</h2>
        <p className="mt-1 text-sm text-slate-500">Consultez le suivi et l’historique de vos achats.</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-700">Voir mes commandes<ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
      </Link>
      <Link to="/partenariat" className="group border border-slate-200 bg-white p-5 transition hover:border-brand-700">
        <Handshake className="text-emerald-700" size={24} />
        <h2 className="mt-4 font-bold text-slate-900">Devenir partenaire ou ambassadeur</h2>
        <p className="mt-1 text-sm text-slate-500">Envoyez une demande pour rejoindre le réseau Matadi Store.</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-700">Découvrir les options<ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
      </Link>
    </div>
  </main>;
}
