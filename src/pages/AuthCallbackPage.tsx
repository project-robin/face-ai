import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { logError } from '../utils/errorHandler';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshProfile, user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    let active = true;
    let timeoutId: NodeJS.Timeout;

    const completeSignIn = async () => {
      try {
        // Check URL for OAuth parameters or errors
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const errorParam = searchParams.get('error') || searchParams.get('error_description') || hashParams.get('error') || hashParams.get('error_description');
        
        if (errorParam) {
          if (!active) return;
          setError(errorParam);
          setIsProcessing(false);
          return;
        }

        const hasOAuthParams = window.location.hash.includes('access_token') || 
                               window.location.hash.includes('error=') ||
                               window.location.search.includes('code=') ||
                               window.location.search.includes('error=');

        if (!hasOAuthParams) {
          // No OAuth params, redirect to login
          navigate('/login', { replace: true });
          return;
        }

        // With detectSessionInUrl: true, Supabase automatically handles the OAuth callback
        // We just need to wait for the session to be established and check for errors
        
        // Set a timeout to check for session establishment
        const maxWaitTime = 10000; // 10 seconds
        const checkInterval = 500; // Check every 500ms
        let elapsed = 0;

        const checkSession = async () => {
          if (!active) return;
          
          const { data: sessionData, error: sessionError } = await authService.getSession();
          
          if (sessionError) {
            if (!active) return;
            logError('OAuth Session Check', sessionError);
            setError(sessionError.message || 'Failed to establish session');
            setIsProcessing(false);
            return;
          }

          if (sessionData?.session) {
            // Session established successfully
            if (!active) return;
            
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            // Refresh profile and navigate
            await refreshProfile();
            navigate('/profile', { replace: true });
            return;
          }

          elapsed += checkInterval;
          
          if (elapsed >= maxWaitTime) {
            // Timeout - session wasn't established
            if (!active) return;
            setError('Authentication timeout. Please try again.');
            setIsProcessing(false);
            return;
          }

          // Check again
          timeoutId = setTimeout(checkSession, checkInterval);
        };

        // Start checking for session
        await checkSession();

      } catch (callbackException) {
        if (!active) return;
        logError('OAuth Callback Error', callbackException);
        const fallbackMessage =
          callbackException instanceof Error
            ? callbackException.message
            : 'Unexpected error while completing sign in.';
        setError(fallbackMessage);
        setIsProcessing(false);
      }
    };

    completeSignIn();

    return () => {
      active = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [navigate, refreshProfile]);

  // If user is already authenticated (from AuthContext), redirect immediately
  useEffect(() => {
    if (user && !isProcessing) {
      navigate('/profile', { replace: true });
    }
  }, [user, isProcessing, navigate]);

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
