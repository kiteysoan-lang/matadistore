import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTitle } from '../../components/UI.jsx';
import { defaultCookiePreferences, readCookiePreferences, saveCookiePreferences } from '../../utils/cookiePreferences.js';

export default function CookiePreferences() {
  const [preferences, setPreferences] = useState(() => readCookiePreferences() || defaultCookiePreferences);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function update(key, value) {
    setPreferences((current) => ({ ...current, [key]: value, necessary: true }));
    setNotice('');
  }

  function save(event) {
    event.preventDefault();
    setError('');
    try {
      const saved = saveCookiePreferences(preferences);
      setPreferences(saved);
      setNotice('Vos préférences ont été enregistrées sur cet appareil.');
    } catch (saveError) {
      setError(saveError.message || 'Impossible d’enregistrer les préférences.');
    }
  }

  return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
    <Link to="/" className="text-sm font-bold text-brand-700 hover:text-brand-900">Matadi Store</Link>
    <div className="mt-6"><PageTitle eyebrow="Confidentialité" title="Préférences des cookies" description="Choisissez les stockages facultatifs que vous autorisez sur cet appareil. Les stockages strictement nécessaires restent actifs pour faire fonctionner le service." /></div>
    <form onSubmit={save} className="space-y-3">
      <PreferenceRow title="Stockages nécessaires" description="Session de connexion, panier, devise, mémorisation de ce choix et ressources techniques de la PWA. Ils sont indispensables aux fonctions demandées." checked disabled />
      <PreferenceRow title="Mesure d’audience" description="Aucun outil de mesure d’audience n’est actuellement intégré. Votre choix sera mémorisé et devra être respecté avant toute intégration future." checked={preferences.analytics} onChange={(value) => update('analytics', value)} />
      <PreferenceRow title="Publicité et personnalisation" description="Aucun traceur publicitaire n’est actuellement intégré. Votre choix sera mémorisé et devra être respecté avant toute intégration future." checked={preferences.marketing} onChange={(value) => update('marketing', value)} />
      <p className="border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600">Les préférences facultatives ne déclenchent actuellement aucun traceur externe. Les fonctions de stockage nécessaires sont décrites dans la <Link className="font-bold text-brand-700 underline" to="/politique-confidentialite">Politique de confidentialité</Link>.</p>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <button type="submit" className="bg-brand-900 px-5 py-3 text-sm font-bold text-white">Enregistrer mes préférences</button>
    </form>
  </main>;
}

function PreferenceRow({ title, description, checked, onChange, disabled = false }) {
  return <label className="flex items-start gap-4 border border-slate-200 bg-white p-4">
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.checked)}
      className="mt-1 h-4 w-4 accent-brand-900 disabled:opacity-70"
    />
    <span>
      <span className="block font-bold text-slate-900">{title}{disabled && <span className="ml-2 text-xs font-semibold text-emerald-700">Toujours actif</span>}</span>
      <span className="mt-1 block text-sm leading-6 text-slate-600">{description}</span>
    </span>
  </label>;
}
