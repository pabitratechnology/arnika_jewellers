import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { FloatingActionDock } from './components/layout/FloatingActionDock';
import { AmbientFloralBackdrop } from './components/ui/AmbientFloralBackdrop';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { useCartStore } from './store/useCartStore';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage })));
const HeritagePage = lazy(() => import('./pages/HeritagePage').then((m) => ({ default: m.HeritagePage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const VisitStorePage = lazy(() => import('./pages/VisitStorePage').then((m) => ({ default: m.VisitStorePage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const CmsPage = lazy(() => import('./pages/CmsPage').then((m) => ({ default: m.CmsPage })));
const CustomerDashboard = lazy(() => import('./customer/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard })));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const StoreManagerDashboard = lazy(() => import('./manager/StoreManagerDashboard').then((m) => ({ default: m.StoreManagerDashboard })));
const EmployeeDashboard = lazy(() => import('./employee/EmployeeDashboard').then((m) => ({ default: m.EmployeeDashboard })));
const WarehouseDashboard = lazy(() => import('./warehouse/WarehouseDashboard').then((m) => ({ default: m.WarehouseDashboard })));
const DeliveryDashboard = lazy(() => import('./delivery/DeliveryDashboard').then((m) => ({ default: m.DeliveryDashboard })));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center bg-[#FBF8F2] text-[#0B4A44]">
      <span className="font-serif text-2xl tracking-[0.25em] animate-pulse">ARNIKA</span>
    </div>
  );
}

function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col relative">
      <AmbientFloralBackdrop />
      <Header />
      <main className="flex-1 relative z-10 pt-[96px] sm:pt-[112px]">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <FloatingActionDock />
      <CartDrawer />
    </div>
  );
}

export function App() {
  const { fetchCart, fetchWishlist } = useCartStore();

  useEffect(() => {
    fetchCart();
    fetchWishlist();
  }, [fetchCart, fetchWishlist]);

  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route element={<StorefrontLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/collections" element={<CollectionsPage />} />
                <Route path="/heritage" element={<HeritagePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/visit" element={<VisitStorePage />} />
                <Route path="/contact" element={<VisitStorePage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/page/:slug" element={<CmsPage />} />
              </Route>

              <Route path="/customer" element={<ProtectedRoute><CustomerDashboard /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['super_admin', 'admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/manager" element={<ProtectedRoute allowedRoles={['store_manager', 'admin']}><StoreManagerDashboard /></ProtectedRoute>} />
              <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee', 'store_manager', 'admin']}><EmployeeDashboard /></ProtectedRoute>} />
              <Route path="/warehouse" element={<ProtectedRoute allowedRoles={['warehouse_manager', 'admin']}><WarehouseDashboard /></ProtectedRoute>} />
              <Route path="/delivery" element={<ProtectedRoute allowedRoles={['delivery', 'admin']}><DeliveryDashboard /></ProtectedRoute>} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
