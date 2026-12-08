import LegalLayout from './LegalLayout.jsx';

export default function PrivacyPolicy() {
  return <LegalLayout
    title="Politique de confidentialité"
    intro="Cette page explique quelles données Matadi Store traite pour mettre en relation les clients, les boutiques et les livreurs à Matadi."
  >
    <section>
      <h2 className="text-lg font-bold text-slate-900">Données traitées</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Profil et compte : nom, adresse e-mail fournie à l’inscription ou par Google, téléphone, quartier et rôle.</li>
        <li>Achats et livraisons : contenu des commandes, coordonnées de livraison, repère, zone, mode et état de paiement, code de remise et suivi.</li>
        <li>Activité partenaire : informations des boutiques, demandes de partenariat ou d’ambassadeur, réponses administratives et commissions associées aux ventes.</li>
        <li>Support : signalements et informations communiquées lorsque vous contactez une boutique ou l’équipe de la plateforme.</li>
      </ul>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Utilisation et partage</h2>
      <p className="mt-2">Ces données servent à créer et sécuriser les comptes, présenter le catalogue, traiter les commandes, organiser la livraison, gérer les paiements indiqués dans l’application, traiter les demandes partenaires et les litiges, et administrer le service.</p>
      <p className="mt-2">Les informations nécessaires à une commande sont communiquées à la boutique concernée et au livreur affecté. Les administrateurs habilités peuvent accéder aux informations nécessaires à l’exploitation et au support. L’authentification, la base de données et le stockage de fichiers sont fournis par Supabase pour les déploiements connectés.</p>
      <p className="mt-2">Dans la version actuelle, les paiements Mobile Money ne sont pas automatisés par une API intégrée. Ne transmettez pas de numéro de carte ni de secret de paiement dans les formulaires ou les messages.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Stockage sur votre appareil</h2>
      <p className="mt-2">L’application conserve localement certains éléments nécessaires, notamment le panier, la devise et la session d’authentification. La PWA peut mettre en cache le shell et des ressources pour permettre un accès hors ligne limité. Les préférences cookies sont également enregistrées sur l’appareil. Ces éléments de stockage ne sont pas tous des cookies HTTP.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Conservation, sécurité et droits</h2>
      <p className="mt-2">Les données sont conservées dans les services configurés par l’exploitant pendant la durée nécessaire à la fourniture du service, au suivi des commandes et au respect des obligations applicables. L’exploitant doit définir et appliquer une durée de conservation adaptée. Aucun service d’analyse d’audience ou de publicité n’est intégré à la version actuelle.</p>
      <p className="mt-2">Vous pouvez demander l’accès, la rectification ou la suppression des données qui vous concernent, sous réserve des obligations de conservation applicables. Pour exercer ces droits, utilisez les coordonnées officielles de l’exploitant, qui doivent être publiées sur cette page avant la mise en production.</p>
    </section>
  </LegalLayout>;
}
