import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Crown, Store } from 'lucide-react';
import { Button, PageTitle } from '../../components/UI.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { supabase } from '../../lib/supabase.js';

const roleOptions = [
  { role: 'vendor', title: 'Boutique partenaire', icon: Store, description: 'Présentez vos produits et gérez les commandes de votre boutique.' },
  { role: 'ambassador', title: 'Ambassadeur', icon: Crown, description: 'Accompagnez les commerces locaux et suivez vos commissions.' }
];

const statusLabels = { pending: 'En attente', approved: 'Acceptée', rejected: 'Refusée' };

export default function PartnerRequest() {
  const { profile } = useApp();
  const queryClient = useQueryClient();
  const [requestedRole, setRequestedRole] = useState('vendor');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { data: applications = [], isLoading, error } = useQuery({
    queryKey: ['partner-applications', profile?.id],
    enabled: Boolean(profile?.id),
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error: loadError } = await supabase.from('partner_applications')
        .select('id,requested_role,message,status,review_note,created_at,reviewed_at')
        .eq('applicant_id', profile.id)
        .order('created_at', { ascending: false });
      if (loadError) throw loadError;
      return data || [];
    }
  });

  async function submitApplication(event) {
    event.preventDefault();
    setNotice('');
    setErrorMessage('');
    if (!supabase) {
      setErrorMessage('L’envoi des demandes nécessite une connexion à Supabase.');
      return;
    }
    setSubmitting(true);
    try {
      const { error: submitError } = await supabase.from('partner_applications').insert({
        applicant_id: profile.id,
        requested_role: requestedRole,
        message: message.trim()
      });
      if (submitError) {
        setErrorMessage(submitError.code === '23505'
          ? 'Une demande de ce type est déjà en attente.'
          : submitError.message);
      } else {
        setNotice('Votre demande a été transmise à Matadi Store.');
        setMessage('');
        await queryClient.invalidateQueries({ queryKey: ['partner-applications', profile.id] });
      }
    } catch (submitError) {
      setErrorMessage(submitError.message || 'Impossible d’envoyer votre demande.');
    } finally {
      setSubmitting(false);
    }
  }

  const hasPendingRequest = applications.some((application) => application.requested_role === requestedRole && application.status === 'pending');

  return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
    <Link to="/mon-espace" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft size={16} />Retour à mon espace</Link>
    <PageTitle eyebrow="Rejoindre le réseau Matadi Store" title="Devenir partenaire" description="Choisissez comment contribuer au commerce local. Notre équipe examinera votre demande et vous informera de sa décision." />

    <section className="bg-white p-5 shadow-card sm:p-7">
      {!supabase && <p className="mb-5 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Le mode démonstration permet de parcourir l’application, mais l’envoi des demandes nécessite une connexion Supabase.</p>}
      <form onSubmit={submitApplication} className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-slate-800">Je souhaite devenir</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {roleOptions.map(({ role, title, icon: Icon, description }) => <label key={role} className={`flex cursor-pointer gap-3 border p-4 ${requestedRole === role ? 'border-brand-700 bg-brand-50' : 'border-slate-200'}`}>
              <input type="radio" name="requestedRole" value={role} checked={requestedRole === role} onChange={() => setRequestedRole(role)} className="mt-1 accent-brand-900" />
              <span><span className="flex items-center gap-2 font-bold text-slate-900"><Icon size={17} />{title}</span><span className="mt-1 block text-xs text-slate-600">{description}</span></span>
            </label>)}
          </div>
        </fieldset>
        <label className="field-label">Quelques précisions (facultatif)<textarea maxLength="1500" rows="4" value={message} onChange={(event) => setMessage(event.target.value)} className="field-input" placeholder={requestedRole === 'vendor' ? 'Nom de la boutique, produits proposés et quartier…' : 'Votre motivation et votre expérience avec les commerces locaux…'} /></label>
        {errorMessage && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{errorMessage}</p>}
        {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <Button type="submit" disabled={!supabase || submitting || hasPendingRequest}>{submitting ? 'Envoi en cours…' : hasPendingRequest ? 'Demande déjà en attente' : 'Envoyer ma demande'}</Button>
      </form>
    </section>

    <section className="mt-7">
      <h2 className="mb-3 text-lg font-bold text-slate-900">Mes demandes</h2>
      {isLoading ? <p className="text-sm text-slate-500">Chargement…</p>
        : error ? <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Impossible de charger vos demandes : {error.message}</p>
          : applications.length === 0 ? <p className="border border-slate-200 bg-white p-4 text-sm text-slate-500">Vous n’avez pas encore envoyé de demande.</p>
            : <div className="space-y-3">{applications.map((application) => <article key={application.id} className="border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-slate-900">{roleOptions.find((option) => option.role === application.requested_role)?.title || application.requested_role}</p>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold ${application.status === 'approved' ? 'bg-emerald-50 text-emerald-800' : application.status === 'rejected' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-800'}`}>
                  {application.status === 'approved' && <BadgeCheck size={14} />}{statusLabels[application.status] || application.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">Envoyée le {new Date(application.created_at).toLocaleDateString('fr-FR')}</p>
              {application.message && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{application.message}</p>}
              {application.review_note && <p className="mt-3 border-l-2 border-slate-300 pl-3 text-sm text-slate-600">Note de Matadi Store : {application.review_note}</p>}
            </article>)}</div>}
    </section>
  </main>;
}
