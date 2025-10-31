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
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;
    let timeoutId: NodeJS.Timeout;

    const completeSignIn = async () => {
      console.log('[OAuth] Starting callback processing');
      console.log('[OAuth] Current URL:', window.location.href);
      console.log('[OAuth] Search params:', window.location.search);
      console.log('[OAuth] Hash params:', window.location.hash);

      try {
        // Check URL for OAuth parameters or errors
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const errorParam = searchParams.get('error') || searchParams.get('error_description') || hashParams.get('error') || hashParams.get('error_description');
        
        if (errorParam) {
          if (!active) return;
          console.error('[OAuth] Error in URL:', errorParam);
          setError(errorParam);
          setIsProcessing(false);
          return;
        }

        const hasOAuthParams = window.location.hash.includes('access_token') || 
                               window.location.hash.includes('error=') ||
                               window.location.search.includes('code=') ||
                               window.location.search.includes('error=');

        console.log('[OAuth] Has OAuth params:', hasOAuthParams);

        if (!hasOAuthParams) {
          // No OAuth params in URL - BUT session might already be established
          // Check for existing session before redirecting
          console.log('[OAuth] No OAuth params, checking for existing session...');
          const { data: existingSession } = await authService.getSession();
          if (existingSession?.session) {
            console.log('[OAuth] Existing session found:', existingSession.session.user.email);
            // Session exists, proceed to profile
            try {
              await refreshProfile();
            } catch (err) {
              console.warn('[OAuth] Profile refresh failed, continuing anyway');
            }
            navigate('/profile', { replace: true });
            return;
          }
          
          // Wait a bit longer for AuthContext to establish session
          console.log('[OAuth] Waiting 2s for session establishment...');
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          const { data: retrySession } = await authService.getSession();
          if (retrySession?.session) {
            console.log('[OAuth] Session found after retry:', retrySession.session.user.email);
            try {
              await refreshProfile();
            } catch (err) {
              console.warn('[OAuth] Profile refresh failed, continuing anyway');
            }
            navigate('/profile', { replace: true });
            return;
          }
          
          // Only redirect to login if truly no session after waiting
          console.log('[OAuth] No session found, redirecting to login');
          navigate('/login', { replace: true });
          return;
        }

        // With detectSessionInUrl: true, Supabase automatically handles the OAuth callback
        // We just need to wait for the session to be established and check for errors
        
        // Set a timeout to check for session establishment (increased to 15s for slow connections)
        const maxWaitTime = 15000;
        const checkInterval = 500;
        let elapsed = 0;

        console.log('[OAuth] Starting session polling...');

        const checkSession = async (retryCount = 0): Promise<void> => {
          if (!active) return;
          
          const { data: sessionData, error: sessionError } = await authService.getSession();
          
          if (sessionError) {
            // Retry up to 3 times before giving up
            if (retryCount < 3) {
              console.warn(`[OAuth] Session check error, retry ${retryCount + 1}/3`);
              setTimeout(() => checkSession(retryCount + 1), 1000);
              return;
            }
            
            // Give up after 3 retries
            if (!active) return;
            console.error('[OAuth] Session check failed after retries:', sessionError);
            logError('OAuth Session Check', sessionError);
            setError(sessionError.message || 'Failed to establish session. Please try again.');
            setIsProcessing(false);
            return;
          }

          if (sessionData?.session) {
            // Session established successfully
            if (!active) return;
            console.log('[OAuth] Session established:', sessionData.session.user.email);
            
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            // Refresh profile and navigate
            try {
              await refreshProfile();
              console.log('[OAuth] Profile refreshed, navigating to /profile');
              navigate('/profile', { replace: true });
            } catch (profileError) {
              // Even if profile fails, user is authenticated, send to profile
              console.warn('[OAuth] Profile refresh failed, continuing anyway:', profileError);
              navigate('/profile', { replace: true });
            }
            return;
          }

          elapsed += checkInterval;
          
          if (elapsed >= maxWaitTime) {
            // Timeout - but check one more time
            console.warn('[OAuth] Session polling timeout, final check...');
            const { data: finalCheck } = await authService.getSession();
            if (finalCheck?.session) {
              console.log('[OAuth] Session found on final check');
              navigate('/profile', { replace: true });
              return;
            }
            
            // Timeout - session wasn't established
            if (!active) return;
            console.error('[OAuth] Session establishment timeout');
            setError('Authentication is taking longer than expected. Please try signing in again.');
            setIsProcessing(false);
            return;
          }

          // Check again
          timeoutId = setTimeout(() => checkSession(retryCount), checkInterval);
        };

        // Start checking for session
        await checkSession();

      } catch (callbackException) {
        if (!active) return;
        console.error('[OAuth] Callback exception:', callbackException);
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

  // Progress indicator
  useEffect(() => {
    if (!isProcessing) {
      setProgress(100);
      return;
    }
    
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) return prev; // Cap at 90% until done
        return prev + 10;
      });
    }, 500);
    
    return () => clearInterval(interval);
  }, [isProcessing]);

  // If user is already authenticated (from AuthContext), redirect immediately
  useEffect(() => {
    if (user && !isProcessing) {
      navigate('/profile', { replace: true });
    }
  }, [user, isProcessing, navigate]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md text-center space-y-6">
        {isProcessing && (
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-black h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
        <div>
          <h1 className="text-2xl font-normal text-black mb-2">Completing Sign In</h1>
          <p className="text-sm text-neutral-600">We are finalizing your Google authentication. You will be redirected shortly.</p>
        </div>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
            <p className="text-sm text-red-700 mb-2">{error}</p>
            <div className="flex gap-2">
              <Link to="/login" className="text-sm text-black hover:underline">Return to sign in</Link>
              <span className="text-neutral-400">|</span>
              <button 
                onClick={() => window.location.reload()} 
                className="text-sm text-black hover:underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
