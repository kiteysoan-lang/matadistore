# Matadi Store

Marketplace mobile-first pour les commerces de Matadi : catalogue, commande, livraison partenaire et interfaces vendeur / livreur / administration.

## Démarrage local

```bash
npm install
npm run dev
```

Node.js 20 ou plus récent est requis.

Sans configuration Supabase, l’application s’ouvre en mode démonstration : catalogue Matadi, panier local, devises, commandes de démonstration et accès de prévisualisation aux cinq rôles.

## Supabase

1. Créez un projet Supabase et copiez `.env.example` vers `.env`.
2. Renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique `anon`, jamais la clé `service_role`).
3. Exécutez `supabase/schema.sql` dans le SQL Editor.
4. En environnement de développement uniquement, exécutez `supabase/seed.sql` pour créer les comptes, boutiques et produits d’essai.
5. Lancez `npm run dev`. Les comptes vendeur et livreur nouvellement inscrits restent en attente jusqu’à leur approbation par un administrateur.

Pour un projet ayant déjà reçu une version précédente du schéma, appliquez dans l’ordre les migrations `supabase/migrations/20261208000000_add_ambassador_role.sql` puis `supabase/migrations/20261208000001_product_gallery_ambassadors_premium.sql`. Les deux fonctionnalités migrées ajoutent les galeries de photos, les boutiques premium et l’attribution des commissions d’ambassadeurs.

Pour les projets existants, appliquez ensuite les migrations `supabase/migrations/20261208000002_homepage_carousel_banner.sql`, `supabase/migrations/20261208000003_public_shop_pages.sql`, `supabase/migrations/20261208000004_partner_applications.sql` et `supabase/migrations/20261215000000_shop_online_payments.sql` afin d’ajouter la bannière d’accueil, les vitrines publiques, les demandes de partenariat et la configuration du paiement par boutique.

Appliquez aussi `supabase/migrations/20261216000000_related_product_recommendations.sql` pour activer les suggestions de produits achetés ensemble, calculées à partir des commandes livrées.

### Connexion Google

1. Dans Supabase, ouvrez **Authentication → Providers → Google**, activez le fournisseur et renseignez le Client ID et le Client Secret OAuth Google.
2. Dans Google Cloud Console, autorisez l’URL de rappel affichée par Supabase (format `https://<project-ref>.supabase.co/auth/v1/callback`).
3. Dans **Authentication → URL Configuration** de Supabase, ajoutez les URL de l’application à la liste **Redirect URLs**, notamment `http://localhost:5173/` en développement et l’URL HTTPS de production.
4. Le bouton « Continuer avec Google » apparaît sur l’écran de connexion/inscription quand Supabase est configuré. Les nouveaux comptes Google ont le rôle client par défaut; les rôles vendeur, livreur et ambassadeur restent soumis au processus d’approbation.

L’image de fond initiale de la bannière principale de l’accueil est `public/images/ms-banner.jpeg`. Pour un projet Supabase existant, appliquez également `supabase/migrations/20261208000002_homepage_carousel_banner.sql`; l’administrateur pourra ensuite téléverser une bannière JPEG, PNG ou WebP depuis le tableau de bord, ou restaurer l’image initiale.

Tous les comptes du seed utilisent le mot de passe de démonstration `MatadiDemo2026!`. N’exécutez pas le seed sur un projet de production.

Pour le premier administrateur d’un environnement réel, créez un utilisateur via Supabase Auth puis attribuez son rôle depuis le SQL Editor :

```sql
update public.profiles
set role = 'admin', is_approved = true
where id = (select id from auth.users where email = 'admin@votre-domaine.cd');
```

Les clients connectés peuvent demander à rejoindre le réseau comme boutique partenaire ou ambassadeur depuis leur espace « Mes commandes » ou le menu. L’administration peut accepter ou refuser les demandes; l’acceptation attribue le rôle et active le compte en une opération sécurisée.

Les nouveaux clients peuvent commander après connexion. Les paniers de plusieurs boutiques doivent être passés en commandes séparées. La confirmation Mobile Money n’est pas automatisée : branchez les API de paiement du prestataire retenu avant d’activer les encaissements réels.

## Note de dépendance

React Router v6 est conservé conformément à la stack demandée. `npm audit` signale actuellement des avis de sécurité sur cette branche; la correction publiée requiert React Router v7 (changement majeur). Les navigations de l’application utilisent uniquement des destinations internes prédéfinies. Réévaluez la migration vers v7 avant la mise en production si la contrainte v6 est levée.

## Logo et PWA

- Placez le logo de marque dans `public/logo.png` (le logo Matadi fourni est déjà à cet emplacement).
- Les icônes installables sont dans `public/icons/` : elles affichent « MatadiStore Inc. » sur fond sombre, sans logo.
- `vite-plugin-pwa` génère le manifeste et le service worker lors du build. Le shell de l’application et les ressources visuelles visitées restent accessibles hors ligne; le catalogue public conserve un instantané local pendant sept jours.
- Le bouton « Installer » de l’en-tête lance l’installation lorsque le navigateur la prend en charge; sur iPhone/iPad, il affiche les étapes d’ajout à l’écran d’accueil.
- Le mode clair/sombre est accessible depuis l’en-tête et mémorisé sur l’appareil. La galerie produit est immersive sur mobile, avec navigation par balayage et vignettes sous la photo lorsque plusieurs images sont disponibles.
- L’administration peut activer ou désactiver les paiements Mobile Money pour chaque boutique. Les moyens en ligne sont masqués au passage de commande lorsqu’ils sont désactivés et la base de données refuse également une commande incompatible.
- La recherche détaillée est disponible sur `/search`; le tableau de bord admin gère les catégories, les comptes ambassadeurs, les commissions et la mise en avant premium.
- Les écrans de chargement utilisent des skeletons adaptés aux catalogues, fiches, listes et tableaux de bord. Les pages légales sont accessibles depuis le pied de page : `/politique-confidentialite`, `/conditions-generales` et `/preferences-cookies`.
- Le bandeau de consentement enregistre les choix facultatifs dans le stockage local du navigateur. Aucun outil d’analyse d’audience ou de publicité n’est actuellement intégré; les stockages nécessaires au fonctionnement restent actifs.
- Chaque boutique active possède une vitrine publique partageable à son URL `/slug-de-boutique`; les nouveaux slugs sont générés automatiquement et les liens sont affichés dans les cartes produit, l’espace vendeur, l’espace livreur et l’administration.
- Les comptes ambassadeurs sont attribués par un administrateur à partir d’un compte vendeur approuvé. Les commissions sont enregistrées par ligne de commande selon le taux individuel défini par l’admin et deviennent acquises à la livraison.
- L’interface applique des angles droits, y compris aux cartes, champs et commandes.

## Arborescence

```text
matadi-store/
├── public/
│   ├── icons/                 # Icônes PWA 192 et 512
│   └── logo.png
├── src/
│   ├── components/            # Navigation et composants UI
│   ├── context/               # Session, préférences et panier
│   ├── data/                  # Catalogue et configuration démo
│   ├── hooks/                 # Chargement et mise en cache des données du catalogue
│   ├── lib/                   # Client Supabase
│   ├── pages/
│   │   ├── admin/
│   │   ├── ambassador/
│   │   ├── client/
│   │   ├── driver/
│   │   └── vendor/
│   ├── utils/                 # Format monétaire et affichage
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── supabase/
│   ├── migrations/            # Évolutions, dont les slugs de vitrine publique
│   ├── schema.sql             # Tables, fonctions, RLS, Storage et seed de référence
│   └── seed.sql               # Comptes et données de démonstration Matadi
├── .env.example
├── package.json
└── vite.config.js
```
