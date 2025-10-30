import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { logError } from '../utils/errorHandler';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeSignIn = async () => {
      try {
        const hasOAuthParams = window.location.hash.includes('access_token') || window.location.search.includes('code=');

        if (!hasOAuthParams) {
          navigate('/login', { replace: true });
          return;
        }

        const { error: callbackError } = await authService.handleOAuthCallback();
        if (callbackError) {
          if (!active) return;
          const errorMessage =
            callbackError instanceof Error
              ? callbackError.message
              : typeof callbackError === 'object' && callbackError && 'message' in callbackError
                ? String((callbackError as { message?: string }).message)
                : undefined;
          setError(errorMessage || 'Failed to complete Google sign in.');
          return;
        }

        await refreshProfile();
        navigate('/profile', { replace: true });
      } catch (callbackException) {
        if (!active) return;
        logError('Google OAuth Callback', callbackException);
        const fallbackMessage =
          callbackException instanceof Error
            ? callbackException.message
            : 'Unexpected error while completing Google sign in.';
        setError(fallbackMessage || 'Unexpected error while completing Google sign in.');
      }
    };

    completeSignIn();

    return () => {
      active = false;
    };
  }, [navigate, refreshProfile]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md text-center space-y-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
        <div>
          <h1 className="text-2xl font-normal text-black mb-2">Completing Sign In</h1>
          <p className="text-sm text-neutral-600">We are finalizing your Google authentication. You will be redirected shortly.</p>
        </div>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
            <p className="text-sm text-red-700 mb-2">{error}</p>
            <Link to="/login" className="text-sm text-black hover:underline">Return to sign in</Link>
          </div>
        )}
      </div>
    </div>
  );
}
