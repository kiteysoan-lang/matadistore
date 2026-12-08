import { Link } from 'react-router-dom';

export default function LegalLayout({ title, intro, children }) {
  return <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
    <Link to="/" className="text-sm font-bold text-brand-700 hover:text-brand-900">Matadi Store</Link>
    <p className="mt-6 text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Informations légales</p>
    <h1 className="mt-2 text-3xl font-black text-slate-900">{title}</h1>
    <p className="mt-3 max-w-3xl text-sm text-slate-600">{intro}</p>
    <div className="mt-6 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <strong>À compléter avant la mise en production :</strong> l’exploitant doit publier son identité juridique, son adresse et un moyen de contact pour les demandes légales et relatives aux données personnelles.
    </div>
    <div className="mt-8 space-y-7 text-sm leading-6 text-slate-700">{children}</div>
    <p className="mt-8 text-xs text-slate-500">Dernière mise à jour : 8 décembre 2026.</p>
  </main>;
}
