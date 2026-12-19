import React, { useEffect, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ToastContainer } from './components/common/Toast';

// Core entry pages loaded directly for instant navigation and zero dynamic-import failures
import { HomePage } from './components/pages/HomePage';
import { AuthPage } from './components/pages/AuthPage';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retries = 2,
  delayMs = 800
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

interface PageErrorBoundaryState {
  hasError: boolean;
}

interface PageErrorBoundaryProps {
  children: React.ReactNode;
  resetKey: string;
  silent?: boolean;
}

class PageErrorBoundary extends React.Component<PageErrorBoundaryProps, PageErrorBoundaryState> {
  declare props: Readonly<PageErrorBoundaryProps>;
  declare setState: (nextState: Partial<PageErrorBoundaryState>) => void;
  state: PageErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.silent) return null;
      return (
        <div className="flex-1 min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">Unable to load this page</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              A temporary network interruption prevented this section from loading. Please try again.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B4232C] hover:bg-[#8F1D25] text-white transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const FindDonorPage = lazyWithRetry(() => import('./components/pages/FindDonorPage').then(m => ({ default: m.FindDonorPage })));
const BecomeDonorPage = lazyWithRetry(() => import('./components/pages/BecomeDonorPage').then(m => ({ default: m.BecomeDonorPage })));
const RequestBloodPage = lazyWithRetry(() => import('./components/pages/RequestBloodPage').then(m => ({ default: m.RequestBloodPage })));
const TrackRequestPage = lazyWithRetry(() => import('./components/pages/TrackRequestPage').then(m => ({ default: m.TrackRequestPage })));
const CampaignsPage = lazyWithRetry(() => import('./components/pages/CampaignsPage').then(m => ({ default: m.CampaignsPage })));
const CampaignDetailPage = lazyWithRetry(() => import('./components/pages/CampaignDetailPage').then(m => ({ default: m.CampaignDetailPage })));
const VolunteersPage = lazyWithRetry(() => import('./components/pages/VolunteersPage').then(m => ({ default: m.VolunteersPage })));
const GuidePage = lazyWithRetry(() => import('./components/pages/GuidePage').then(m => ({ default: m.GuidePage })));
const ArticleDetailPage = lazyWithRetry(() => import('./components/pages/ArticleDetailPage').then(m => ({ default: m.ArticleDetailPage })));
const StoriesPage = lazyWithRetry(() => import('./components/pages/StoriesPage').then(m => ({ default: m.StoriesPage })));
const AboutPage = lazyWithRetry(() => import('./components/pages/AboutPage').then(m => ({ default: m.AboutPage })));
const ContactPage = lazyWithRetry(() => import('./components/pages/ContactPage').then(m => ({ default: m.ContactPage })));
const PrivacyPolicyPage = lazyWithRetry(() => import('./components/pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazyWithRetry(() => import('./components/pages/TermsPage').then(m => ({ default: m.TermsPage })));
const GalleryPage = lazyWithRetry(() => import('./components/pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const TeamPage = lazyWithRetry(() => import('./components/pages/TeamPage').then(m => ({ default: m.TeamPage })));

// Private heavy dashboards loaded on demand
const DonorDashboard = lazyWithRetry(() => import('./components/pages/DonorDashboard').then(m => ({ default: m.DonorDashboard })));
const RequesterDashboard = lazyWithRetry(() => import('./components/pages/RequesterDashboard').then(m => ({ default: m.RequesterDashboard })));
const AdminConsole = lazyWithRetry(() => import('./components/pages/AdminConsole').then(m => ({ default: m.AdminConsole })));
const TeamDashboard = lazyWithRetry(() => import('./components/pages/TeamDashboard').then(m => ({ default: m.TeamDashboard })));
const Chatbot = lazyWithRetry(() => import('./components/common/Chatbot').then(m => ({ default: m.Chatbot })));

const PageLoader: React.FC = () => (
  <div className="flex-1 min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
    <div className="w-8 h-8 rounded-full border-2 border-[#B4232C] border-t-transparent animate-spin mb-3" />
    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Loading...</span>
  </div>
);

interface PageRendererProps {
  authScreen: 1 | 2;
  setAuthScreen: (screen: 1 | 2) => void;
}

const PageRenderer: React.FC<PageRendererProps> = ({ authScreen: _authScreen, setAuthScreen }) => {
  const { currentPage, currentUser, currentRole } = useApp();
  const isAuthenticated = Boolean(currentUser) || currentRole !== 'guest';

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  const renderContent = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'find-donor':
        return <FindDonorPage />;
      case 'become-donor':
        return <BecomeDonorPage />;
      case 'request-blood':
        return <RequestBloodPage isEmergencyDefault={false} />;
      case 'emergency-request':
        return <RequestBloodPage isEmergencyDefault={true} />;
      case 'track-request':
        return <TrackRequestPage />;
      case 'campaigns':
        return <CampaignsPage />;
      case 'campaign-detail':
        return <CampaignDetailPage />;
      case 'volunteers':
        return <VolunteersPage />;
      case 'guide':
        return <GuidePage />;
      case 'article-detail':
        return <ArticleDetailPage />;
      case 'stories':
        return <StoriesPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      case 'donor-dashboard':
      case 'donor/dashboard':
      case '/donor/dashboard':
        return isAuthenticated ? <DonorDashboard /> : <HomePage />;
      case 'team-dashboard':
      case 'team/dashboard':
      case '/team/dashboard':
        return isAuthenticated ? <TeamDashboard /> : <HomePage />;
      case 'requester-dashboard':
        return isAuthenticated ? <RequesterDashboard /> : <HomePage />;
      case 'admin':
      case 'admin-dashboard':
      case 'admin/dashboard':
      case '/admin/dashboard':
        return isAuthenticated ? <AdminConsole /> : <HomePage />;
      case 'gallery':
        return <GalleryPage />;
      case 'team':
        return <TeamPage />;
      case 'login':
        return <AuthPage key="login" initialMode="login" onScreenChange={setAuthScreen} />;
      case 'register':
        return <AuthPage key="register" initialMode="register" onScreenChange={setAuthScreen} />;
      case 'auth':
        return <AuthPage key="auth" initialMode="login" onScreenChange={setAuthScreen} />;
      default:
        return <HomePage />;
    }
  };

  return (
    <PageErrorBoundary resetKey={currentPage}>
      <Suspense fallback={<PageLoader />}>{renderContent()}</Suspense>
    </PageErrorBoundary>
  );
};

const AppContent: React.FC<{ quotaExceeded: boolean }> = ({ quotaExceeded }) => {
  const { currentPage, currentUser, currentRole } = useApp();
  const isAuthenticated = Boolean(currentUser) || currentRole !== 'guest';
  const [authScreen, setAuthScreen] = React.useState<1 | 2>(1);

  // Reset to Screen 1 whenever route changes
  React.useEffect(() => {
    setAuthScreen(1);
  }, [currentPage]);

  const isAuthPage = currentPage === 'login' || currentPage === 'register' || currentPage === 'auth';
  const isDashboardPage =
    isAuthenticated &&
    (currentPage === 'donor-dashboard' ||
      currentPage === 'donor/dashboard' ||
      currentPage === '/donor/dashboard' ||
      currentPage === 'admin' ||
      currentPage === 'admin-dashboard' ||
      currentPage === 'admin/dashboard' ||
      currentPage === '/admin/dashboard' ||
      currentPage === 'team-dashboard' ||
      currentPage === 'team/dashboard' ||
      currentPage === '/team/dashboard' ||
      currentPage === 'requester-dashboard' ||
      currentPage?.includes('dashboard'));

  // Keep navbar on the first page of login/register (Screen 1) and hide on Screen 2; hide on donor, team, and admin dashboards
  const showNavbar = (!isAuthPage || authScreen === 1) && !isDashboardPage;
  const showFooter = !isAuthPage && !isDashboardPage;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-slate-900 font-sans selection:bg-red-100 selection:text-red-900">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {showNavbar && <Navbar />}
      <main className="flex-1 flex flex-col" id="main-app-content">
        <PageRenderer authScreen={authScreen} setAuthScreen={setAuthScreen} />
      </main>
      {showFooter && <Footer />}
      <PageErrorBoundary resetKey="chatbot" silent>
        <Suspense fallback={null}>
          <Chatbot />
        </Suspense>
      </PageErrorBoundary>
      <ToastContainer />
    </div>
  );
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = React.useState(false);

  React.useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  return (
    <AppProvider>
      <AppContent quotaExceeded={quotaExceeded} />
    </AppProvider>
  );
}
