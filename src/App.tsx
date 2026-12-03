import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

// Layout - Permanent components
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Sindicat from './components/blue-card/Sindicat';

// Pages - Lazy Loaded for performance
const HeroSection = lazy(() => import('@/components/blue-card/HeroSection'));
const FeedPage = lazy(() => import('@/components/feed/FeedPage'));
const Revista = lazy(() => import('@/pages/Revista'));
const ArticlePage = lazy(() => import('@/components/magazine/ArticlePage'));
const About = lazy(() => import('@/pages/About'));
const AffiliatePage = lazy(() => import('@/components/affiliate/AffiliatePage'));
const CreateProfile = lazy(() => import('@/pages/CreateProfile'));
const TermsAndConditions = lazy(() => import('@/pages/TermsAndConditions'));
const PublicProfile = lazy(() => import('@/pages/PublicProfile'));
const AdminPage = lazy(() => import('@/components/admin/AdminPage'));
const MarketplacePage = lazy(() => import('@/components/marketplace/MarketplacePage'));
const TradeQuizzesPage = lazy(() => import('@/components/common/TradeQuizzesPage'));
const SitemapPage = lazy(() => import('@/components/common/SitemapPage'));
const MembershipPage = lazy(() => import('@/components/account/MembershipPage'));
const BlueCardPage = lazy(() => import('@/components/blue-card/BlueCardPage'));
const AccountPage = lazy(() => import('@/components/account/AccountPage'));
const CodulDeOnoare = lazy(() => import('@/pages/CodulDeOnoare'));
const Nordisk = lazy(() => import('@/pages/Nordisk'));
const OrderPhysicalCardPage = lazy(() => import('@/pages/OrderPhysicalCardPage'));
const Cardinals = lazy(() => import('@/pages/Cardinals'));
const Membrii = lazy(() => import('@/pages/membrii'));


// Helper for dynamic Article routes
function ArticleRoute() {
  const { slug } = useParams<{ slug: string }>();
  return <ArticlePage slug={slug || ''} />;
}

// Helper for dynamic Profile routes
function ProfileRoute() {
  const { username } = useParams<{ username: string }>();
  // @ts-ignore - Handle legacy/flexible username prop
  return <PublicProfile username={username || ''} />;
}

// Elegant transition loader
const PageLoader = () => (
  <div className="h-[60vh] w-full flex items-center justify-center bg-white">
    <div className="flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-500 font-medium animate-pulse text-sm">Se încarcă Blue Card...</p>
    </div>
  </div>
);

function App() {
  return (
    <HelmetProvider>
      <Router>
        <div className="min-h-screen bg-white flex flex-col font-sans antialiased">
          <Navbar />

          <main className="flex-grow">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* 1. Landing & Core */}
                <Route path="/" element={<HeroSection />} />
                <Route path="/feed" element={<FeedPage />} />
                <Route path="/revista" element={<Revista />} />
                <Route path="/revista/:slug" element={<ArticleRoute />} />
                
                {/* 2. Legal & Community */}
                <Route path="/cod-de-onoare" element={<CodulDeOnoare />} />
                <Route path="/nordisk" element={<Nordisk />} />
                <Route path="/sindicat" element={<Sindicat />} />
                <Route path="/termeni-si-conditii" element={<TermsAndConditions />} />
                <Route path="/comanda-card" element={<OrderPhysicalCardPage />} />
                
                {/* 3. Account & Profiles */}
                <Route path="/cont" element={<AccountPage />} />
                <Route path="/create-profile" element={<CreateProfile />} />
                <Route path="/profil/:username" element={<ProfileRoute />} />
                <Route path="/bluecard/:username" element={<ProfileRoute />} />
<Route path="/membri" element={<Membrii />} />
        
                {/* 4. Services */}
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/cardinals" element={<Cardinals />} />
                <Route path="/chestionare" element={<TradeQuizzesPage />} />
                <Route path="/solicita" element={<MembershipPage />} />
                <Route path="/blue-card" element={<BlueCardPage />} />
                <Route path="/afiliere" element={<AffiliatePage />} />
                <Route path="/despre-noi" element={<About />} />
                <Route path="/sitemap" element={<SitemapPage />} />

                {/* 5. Admin Areas */}
                <Route path="/admin-secret-dashboard" element={<AdminPage />} />
                
                {/* 6. Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>

          <Footer />
        </div>
      </Router>
    </HelmetProvider>
  );
}

export default App;
