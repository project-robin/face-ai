import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { AnalyzingPage } from './pages/AnalyzingPage';
import { ResultsPage } from './pages/ResultsPage';
import { UserProfile } from './pages/UserProfile';
import { ReportDetail } from './pages/ReportDetail';
import { OnboardingPage } from './pages/OnboardingPage';
import { WeeklyCheckIn } from './pages/WeeklyCheckIn';
import { StyleCheckPage } from './pages/StyleCheckPage';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MobileNav } from './components/MobileNav';
import { User, LogOut } from 'lucide-react';
import { DirectAnalysisPage } from './pages/DirectAnalysisPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { ContactPage } from './pages/ContactPage';
import { usePageTracking, useErrorTracking, usePerformanceTracking } from './hooks/useAnalytics';

function LiveAnnouncer() {
  const location = useLocation();
  const path = location.pathname;
  let msg = '';
  if (path === '/analysis') msg = 'Analysis screen ready.';
  else if (path.startsWith('/analyzing')) msg = 'Analyzing image.';
  else if (path.startsWith('/results')) msg = 'Analysis results ready.';
  else if (path === '/profile') msg = 'Profile page loaded.';
  else if (path === '/login') msg = 'Login page loaded.';
  else if (path === '/signup') msg = 'Signup page loaded.';
  else if (path === '/privacy-policy') msg = 'Privacy policy page loaded.';
  else if (path === '/terms-of-service') msg = 'Terms of service page loaded.';
  else if (path === '/contact') msg = 'Contact page loaded.';
  else if (path === '/auth/callback') msg = 'Completing sign in.';
  return (
    <div aria-live="polite" role="status" className="sr-only" id="route-change-announcer">
      {msg}
    </div>
  );
}

function Navigation() {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/';
  };

  // Hide navigation on auth, onboarding, and check-in pages
  if (['/login', '/signup', '/onboarding'].includes(location.pathname) || location.pathname.startsWith('/check-in/')) {
    return null;
  }

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-[60] bg-white/80 backdrop-blur-xl border-b border-neutral-200 shadow-soft" role="navigation">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-base font-normal text-black hover:text-neutral-700 transition-colors focus-ring rounded-lg px-2 py-1">
            FACE│SCIENT
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {user ? (
              <>
                <Link to="/analysis" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Analyze
                </Link>
                <Link to="/style-check" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Style Check
                </Link>
                <Link to="/profile" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors flex items-center gap-2 focus-ring rounded-lg px-3 py-2">
                  <User className="w-4 h-4" />
                  Profile
                </Link>
                <Link to="/contact" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Contact
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm font-normal text-neutral-700 hover:text-black transition-colors flex items-center gap-2 focus-ring rounded-lg px-3 py-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Home
                </Link>
                <Link to="/contact" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Contact
                </Link>
                <Link to="/login" className="text-sm font-normal text-neutral-700 hover:text-black transition-colors focus-ring rounded-lg px-3 py-2">
                  Sign In
                </Link>
                <Link to="/signup" className="px-6 py-2 bg-black text-white text-sm font-normal rounded-lg hover:bg-neutral-800 transition-all focus-ring shadow-soft hover:shadow-soft-md">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Navigation Button (inside nav for positioning) */}
          <div className="md:hidden">
            <MobileNav />
          </div>
        </div>
      </nav>
      
      {/* Mobile Menu Portal (outside nav for proper rendering) */}
    </>
  );
}

function AppContent() {
  const location = useLocation();
  const hideFooter = ['/login', '/signup', '/profile', '/onboarding'].includes(location.pathname) || location.pathname.startsWith('/report/') || location.pathname.startsWith('/check-in/');

  // Initialize analytics tracking
  usePageTracking();
  useErrorTracking();
  usePerformanceTracking();

  return (
    <div className="min-h-screen bg-white">
      <LiveAnnouncer />
      <Navigation />
      
      <div className="pt-16">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
          <Route path="/analysis" element={<ProtectedRoute><DirectAnalysisPage /></ProtectedRoute>} />
          <Route path="/analyzing" element={<ProtectedRoute><AnalyzingPage /></ProtectedRoute>} />
          <Route path="/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
          <Route path="/style-check" element={<ProtectedRoute><StyleCheckPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
          <Route path="/report/:reportId" element={<ProtectedRoute><ReportDetail /></ProtectedRoute>} />
          <Route path="/check-in/:reportId" element={<ProtectedRoute><WeeklyCheckIn /></ProtectedRoute>} />
        </Routes>
      </div>

      {!hideFooter && (
        <footer className="mt-20 py-12 border-t border-gray-300 bg-neutral-100">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-xs text-neutral-600 font-normal">
                © 2025 FACE│SCIENT v2
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-neutral-600">
                <Link to="/privacy-policy" className="hover:text-black transition-colors">Privacy Policy</Link>
                <Link to="/terms-of-service" className="hover:text-black transition-colors">Terms of Service</Link>
                <Link to="/contact" className="hover:text-black transition-colors">Contact</Link>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
