
import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Blog from './pages/Blog';
import BlogPostPage from './pages/BlogPostPage';
import ServicesPage from './pages/ServicesPage';
import ServiceCategoryPage from './pages/ServiceCategoryPage';
import Admin from './pages/Admin';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import StorePage from './pages/StorePage';
import ContactPage from './pages/ContactPage';
import FaqPage from './pages/FaqPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import DisclaimerPage from './pages/DisclaimerPage';
import DynamicCustomPage from './pages/DynamicCustomPage';
import MenuItemPage from './pages/MenuItemPage';
import CategoryDemoPage from './pages/CategoryDemoPage';
import QuranPage from './pages/QuranPage';
import IslamicStoriesPage from './pages/IslamicStoriesPage';
import IslamicStoryDetailPage from './pages/IslamicStoryDetailPage';
import LearnToPrayPage from './pages/LearnToPrayPage';
import HadithPage from './pages/HadithPage';
import HadithBookPage from './pages/HadithBookPage';
import HadithSectionPage from './pages/HadithSectionPage';
import ShareTestimonialPage from './pages/ShareTestimonialPage';
import Dashboard from './pages/Dashboard';
import IstikharaPage from './pages/IstikharaPage';
import DuaPage from './pages/DuaPage';
import IsmEAzamPage from './pages/IsmEAzamPage';
import PrayCommunityPage from './pages/PrayCommunityPage';
import WhatsAppButton from './components/WhatsAppButton';
import ChatBox from './components/ChatBox';
import AnalyticsTracker from './components/AnalyticsTracker';
import TrackingScripts from './components/TrackingScripts';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import { LanguageProvider } from './context/LanguageContext';

// Wrapper to conditionally hide header/footer on admin and login pages
const AppContent = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  // const isLogin = location.pathname === '/login'; // Optional: if you want to hide header on login

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <AnalyticsTracker />
      <TrackingScripts />
      {!isAdmin && <Header />}
      <main className={isAdmin ? "" : "flex-grow"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/service-category/:id" element={<ServiceCategoryPage />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<Navigate to="/dashboard?tab=orders" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/quran" element={<QuranPage />} />
          <Route path="/learn-to-pray" element={<LearnToPrayPage />} />
          <Route path="/islamic-stories" element={<IslamicStoriesPage />} />
          <Route path="/islamic-stories/:slug" element={<IslamicStoryDetailPage />} />
          <Route path="/hadith" element={<HadithPage />} />
          <Route path="/hadith/:bookSlug" element={<HadithBookPage />} />
          <Route path="/hadith/:bookSlug/:sectionNumber" element={<HadithSectionPage />} />
          <Route path="/share-feedback" element={<ShareTestimonialPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/istikhara" element={<IstikharaPage />} />
          <Route path="/dua" element={<DuaPage />} />
          <Route path="/pray-community" element={<PrayCommunityPage />} />
          <Route path="/ism-e-azam" element={<IsmEAzamPage />} />
          <Route path="/p/:slug" element={<DynamicCustomPage />} />
          <Route path="/page/:slug" element={<DynamicCustomPage />} />
          <Route path="/menu/:slug" element={<MenuItemPage />} />
          <Route path="/category-demo" element={<CategoryDemoPage />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <WhatsAppButton />}
      {!isAdmin && <ChatBox />}
    </div>
  );
};

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <Router>
              <AppContent />
            </Router>
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
