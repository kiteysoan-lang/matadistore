import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { saveCookiePreferences, readCookiePreferences } from '../utils/cookiePreferences.js';

export default function CookieConsent() {
  const [preferences, setPreferences] = useState(readCookiePreferences);
  const [error, setError] = useState('');

  useEffect(() => {
    function syncPreferences() {
      setPreferences(readCookiePreferences());
    }
    window.addEventListener('matadi-cookie-preferences-updated', syncPreferences);
    window.addEventListener('storage', syncPreferences);
    return () => {
      window.removeEventListener('matadi-cookie-preferences-updated', syncPreferences);
      window.removeEventListener('storage', syncPreferences);
    };
  }, []);

  function chooseAll(analytics, marketing) {
    setError('');
    try {
      setPreferences(saveCookiePreferences({ analytics, marketing }));
    } catch (saveError) {
      setError(saveError.message || 'Impossible d’enregistrer votre choix.');
    }
  }

  if (preferences) return null;
  return <aside aria-label="Choix des cookies" className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-3xl border border-slate-200 bg-white p-4 shadow-xl md:inset-x-4 md:bottom-4 sm:p-5">
    <h2 className="text-base font-black text-slate-900">Vos préférences de confidentialité</h2>
    <p className="mt-1 text-sm text-slate-600">Matadi Store utilise des stockages nécessaires au fonctionnement. Aucun outil publicitaire ou de mesure d’audience n’est actuellement intégré. Vous pouvez enregistrer votre choix ou le modifier à tout moment.</p>
    {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => chooseAll(true, true)} className="bg-brand-900 px-4 py-2.5 text-sm font-bold text-white">Tout accepter</button>
      <button type="button" onClick={() => chooseAll(false, false)} className="border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700">Refuser les facultatifs</button>
      <Link to="/preferences-cookies" className="px-2 py-2.5 text-sm font-bold text-brand-700">Personnaliser</Link>
    </div>
  </aside>;
}
