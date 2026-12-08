import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import MobileNavigation from './components/MobileNavigation.jsx';
import { DashboardSkeleton, PageLoadingSkeleton } from './components/UI.jsx';
import CookieConsent from './components/CookieConsent.jsx';
import { useApp } from './context/AppContext.jsx';

const Catalog = lazy(() => import('./pages/client/Catalog.jsx'));
const Search = lazy(() => import('./pages/client/Search.jsx'));
const ProductDetail = lazy(() => import('./pages/client/ProductDetail.jsx'));
const Cart = lazy(() => import('./pages/client/Cart.jsx'));
const Checkout = lazy(() => import('./pages/client/Checkout.jsx'));
const Orders = lazy(() => import('./pages/client/Orders.jsx'));
const ClientSpace = lazy(() => import('./pages/client/ClientSpace.jsx'));
const Login = lazy(() => import('./pages/client/Login.jsx'));
const PartnerRequest = lazy(() => import('./pages/client/PartnerRequest.jsx'));
const VendorDashboard = lazy(() => import('./pages/vendor/Dashboard.jsx'));
const DriverDashboard = lazy(() => import('./pages/driver/Dashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AmbassadorDashboard = lazy(() => import('./pages/ambassador/Dashboard.jsx'));
const StorePage = lazy(() => import('./pages/client/StorePage.jsx'));
const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy.jsx'));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService.jsx'));
const CookiePreferences = lazy(() => import('./pages/legal/CookiePreferences.jsx'));

function ProtectedRoute({ role, children }) {
  const { isAuthenticated, profile, authReady } = useApp();
  const location = useLocation();
  if (!authReady) return <DashboardSkeleton label="Vérification de la session…" />;
  if (!isAuthenticated) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (profile?.role !== role) return <Navigate to={profile?.role === 'client' ? '/' : `/${profile?.role || ''}`} replace />;
  return children;
}

function HomeRoute() {
  const { profile } = useApp();
  if (profile && profile.role !== 'client') return <Navigate to={`/${profile.role}`} replace />;
  return <Catalog />;
}

function NotFound() {
  return <main className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-4xl font-black text-brand-900">Oups !</h1><p className="mt-2 text-slate-500">Cette page n’existe pas.</p><a href="/" className="mt-5 inline-block font-bold text-brand-700">Retour à l’accueil</a></main>;
}

export default function App() {
  return <div className="min-h-screen pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"><Header /><Suspense fallback={<PageLoadingSkeleton />}><Routes>
    <Route path="/" element={<HomeRoute />} />
    <Route path="/search" element={<Search />} />
    <Route path="/produit/:id" element={<ProductDetail />} />
    <Route path="/panier" element={<Cart />} />
    <Route path="/commande" element={<Checkout />} />
    <Route path="/commandes" element={<Orders />} />
    <Route path="/mon-espace" element={<ProtectedRoute role="client"><ClientSpace /></ProtectedRoute>} />
    <Route path="/connexion" element={<Login />} />
    <Route path="/partenariat" element={<ProtectedRoute role="client"><PartnerRequest /></ProtectedRoute>} />
    <Route path="/vendor" element={<ProtectedRoute role="vendor"><VendorDashboard /></ProtectedRoute>} />
    <Route path="/driver" element={<ProtectedRoute role="driver"><DriverDashboard /></ProtectedRoute>} />
    <Route path="/ambassador" element={<ProtectedRoute role="ambassador"><AmbassadorDashboard /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
    <Route path="/politique-confidentialite" element={<PrivacyPolicy />} />
    <Route path="/conditions-generales" element={<TermsOfService />} />
    <Route path="/preferences-cookies" element={<CookiePreferences />} />
    <Route path="/:shopSlug" element={<StorePage />} />
    <Route path="*" element={<NotFound />} />
  </Routes></Suspense><footer className="mt-10 border-t border-slate-100 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-5 text-xs text-slate-500 sm:px-6"><span>© {new Date().getFullYear()} Matadi Store · Le commerce de chez vous.</span><nav aria-label="Informations légales" className="flex flex-wrap gap-x-4 gap-y-2"><Link to="/politique-confidentialite" className="hover:text-brand-900">Confidentialité</Link><Link to="/conditions-generales" className="hover:text-brand-900">Conditions générales</Link><Link to="/preferences-cookies" className="hover:text-brand-900">Préférences cookies</Link></nav><span>Matadi, République démocratique du Congo</span></div></footer><CookieConsent /><MobileNavigation /></div>;
}
