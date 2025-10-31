import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, profile, loading, sessionEstablishing } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication OR establishing session from OAuth
  if (loading || sessionEstablishing) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-neutral-600">
            {sessionEstablishing ? 'Completing sign in...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user needs to complete onboarding (skip if already on onboarding page)
  if (
    profile &&
    !profile.onboarding_completed &&
    location.pathname !== '/onboarding'
  ) {
    return <Navigate to="/onboarding" replace />;
  }

  // If authenticated and onboarding complete (or on onboarding page), render the protected content
  return <>{children}</>;
}
