import LegalLayout from './LegalLayout.jsx';

export default function TermsOfService() {
  return <LegalLayout
    title="Conditions générales d’utilisation et de vente"
    intro="Ces conditions encadrent l’utilisation de Matadi Store et les commandes réalisées auprès des commerces partenaires."
  >
    <section>
      <h2 className="text-lg font-bold text-slate-900">Rôle de Matadi Store</h2>
      <p className="mt-2">Matadi Store fournit une plateforme de mise en relation entre les clients, les boutiques physiques et les livreurs partenaires à Matadi. Sauf indication contraire lors d’une transaction, la boutique reste le vendeur des produits et demeure responsable de leur description, de leur qualité, de leur disponibilité et de leur conformité. Matadi Store ne constitue pas un stock central.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Compte et utilisation</h2>
      <p className="mt-2">Vous devez fournir des informations exactes, garder confidentiels vos moyens d’accès et utiliser le service conformément aux lois applicables. Les comptes vendeurs, livreurs et ambassadeurs peuvent nécessiter une vérification et une approbation par Matadi Store. Les utilisateurs doivent signaler toute utilisation non autorisée de leur compte.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Commandes, paiement et livraison</h2>
      <p className="mt-2">Une commande est soumise à la confirmation de la boutique et à la disponibilité réelle des produits. Les prix, le mode de paiement et les frais de livraison applicables sont présentés avant la confirmation. Le client doit fournir un numéro joignable et un repère de livraison précis, puis communiquer le code de remise au livreur à la réception.</p>
      <p className="mt-2">Les options de paiement disponibles sont celles affichées au passage de commande. Les paiements Mobile Money ne sont pas traités automatiquement par la plateforme dans la version actuelle. Les demandes d’annulation et les signalements sont soumis aux options disponibles dans l’application et aux circonstances de la commande.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Obligations des partenaires</h2>
      <p className="mt-2">Les boutiques doivent tenir à jour leurs produits et leur stock, honorer les commandes acceptées et respecter les règles applicables à la vente. Les livreurs doivent protéger les biens confiés, effectuer la remise à la bonne personne et confirmer l’encaissement lorsque le paiement est en espèces. Les commissions et rémunérations applicables sont celles configurées et communiquées dans l’espace partenaire.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Disponibilité et suspension</h2>
      <p className="mt-2">La plateforme peut être temporairement indisponible pour maintenance ou en raison d’incidents réseau. Matadi Store peut suspendre un compte ou une boutique en cas de fraude, de risque pour les utilisateurs ou de manquement aux présentes conditions, en tenant compte des obligations applicables.</p>
    </section>
    <section>
      <h2 className="text-lg font-bold text-slate-900">Droit applicable et contact</h2>
      <p className="mt-2">Le service vise le marché de Matadi, en République démocratique du Congo. Les règles impératives applicables aux consommateurs et aux activités commerciales demeurent réservées. L’identité de l’exploitant, ses coordonnées et les modalités de règlement des différends doivent être complétées et validées par celui-ci avant la mise en production.</p>
    </section>
  </LegalLayout>;
}
