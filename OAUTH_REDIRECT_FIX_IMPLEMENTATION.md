# OAuth Redirect Fix - Implementation Plan

**Date:** December 30, 2024  
**Goal:** Fix Google OAuth redirect loop where users land on login instead of profile

---

## Executive Summary

**Problem:** Users authenticate successfully but get redirected to `/login` instead of `/profile`  
**Root Cause:** Race condition between session establishment and navigation logic  
**Solution:** Increase timeouts, improve session detection, add retry logic, coordinate navigation better

---

## Implementation Strategy

### Priority 1: Fix Timing Issues (CRITICAL)

#### File: `src/contexts/AuthContext.tsx`

**Changes:**
1. Increase auth initialization timeout from 3s to 10s
2. Add retry logic for session checks
3. Improve error handling to distinguish between "no session" and "session pending"

```typescript
// OLD (Line 32-34):
const timeoutPromise = new Promise((_, reject) => 
  setTimeout(() => reject(new Error('Auth timeout')), 3000)
);

// NEW:
const timeoutPromise = new Promise((_, reject) => 
  setTimeout(() => reject(new Error('Auth timeout')), 10000)
);
```

**Reasoning:** OAuth callback processing can take 5-8 seconds on slow connections. 3 seconds is too aggressive.

---

#### File: `src/pages/AuthCallbackPage.tsx`

**Changes:**
1. Remove immediate redirect to login when no OAuth params detected
2. Wait for AuthContext to establish session before deciding next action
3. Increase session check timeout from 10s to 15s
4. Add better error messages

```typescript
// OLD (Lines 36-40):
if (!hasOAuthParams) {
  // No OAuth params, redirect to login
  navigate('/login', { replace: true });
  return;
}

// NEW:
if (!hasOAuthParams) {
  // No OAuth params in URL - BUT session might already be established
  // Check for existing session before redirecting
  const { data: existingSession } = await authService.getSession();
  if (existingSession?.session) {
    // Session exists, proceed to profile
    await refreshProfile();
    navigate('/profile', { replace: true });
    return;
  }
  
  // Wait a bit longer for AuthContext to establish session
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const { data: retrySession } = await authService.getSession();
  if (retrySession?.session) {
    await refreshProfile();
    navigate('/profile', { replace: true });
    return;
  }
  
  // Only redirect to login if truly no session after waiting
  navigate('/login', { replace: true });
  return;
}
```

**Changes to max wait time (Line 46):**
```typescript
// OLD:
const maxWaitTime = 10000; // 10 seconds

// NEW:
const maxWaitTime = 15000; // 15 seconds for slow connections
```

---

### Priority 2: Coordinate AuthContext and Callback Page (HIGH)

#### Problem:
- AuthContext initializes and checks session
- AuthCallbackPage also checks session
- They compete and can cause premature redirects

#### Solution: Add Session Establishment Flag

**File: `src/contexts/AuthContext.tsx`**

Add new state variable:
```typescript
const [sessionEstablishing, setSessionEstablishing] = useState(false);
```

Update context type:
```typescript
interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: any | null;
  loading: boolean;
  sessionEstablishing: boolean; // NEW
  // ... rest
}
```

Set flag during OAuth callback detection:
```typescript
const initAuth = async () => {
  try {
    // Check if this is an OAuth callback URL
    const isOAuthCallback = window.location.pathname === '/auth/callback' &&
      (window.location.search.includes('code=') || window.location.hash.includes('access_token'));
    
    if (isOAuthCallback) {
      setSessionEstablishing(true);
    }
    
    // ... rest of initialization
  }
}
```

Update in onAuthStateChange:
```typescript
const { data: { subscription } } = authService.onAuthStateChange(
  async (event, session) => {
    console.log('Auth state changed:', event, session?.user?.email || 'no user');
    
    if (event === 'SIGNED_IN') {
      setSessionEstablishing(false); // Session established!
    }
    
    // ... rest
  }
);
```

---

**File: `src/components/ProtectedRoute.tsx`**

Prevent redirect during session establishment:
```typescript
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, profile, loading, sessionEstablishing } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication OR establishing session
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
  
  // ... rest unchanged
}
```

**Reasoning:** Prevents ProtectedRoute from redirecting while OAuth callback is still processing.

---

### Priority 3: Add Retry Logic and Better Error Handling (MEDIUM)

#### File: `src/pages/AuthCallbackPage.tsx`

Add retry mechanism:
```typescript
const checkSession = async (retryCount = 0) => {
  if (!active) return;
  
  const { data: sessionData, error: sessionError } = await authService.getSession();
  
  if (sessionError) {
    // Retry up to 3 times before giving up
    if (retryCount < 3) {
      setTimeout(() => checkSession(retryCount + 1), 1000);
      return;
    }
    
    // Give up after 3 retries
    if (!active) return;
    logError('OAuth Session Check', sessionError);
    setError(sessionError.message || 'Failed to establish session. Please try again.');
    setIsProcessing(false);
    return;
  }

  if (sessionData?.session) {
    // Session established successfully
    if (!active) return;
    
    // Clean up URL
    window.history.replaceState({}, document.title, window.location.pathname);
    
    // Refresh profile and navigate
    try {
      await refreshProfile();
      navigate('/profile', { replace: true });
    } catch (profileError) {
      // Even if profile fails, user is authenticated, send to profile
      console.warn('Profile refresh failed, continuing anyway:', profileError);
      navigate('/profile', { replace: true });
    }
    return;
  }

  elapsed += checkInterval;
  
  if (elapsed >= maxWaitTime) {
    // Timeout - but check one more time
    const { data: finalCheck } = await authService.getSession();
    if (finalCheck?.session) {
      navigate('/profile', { replace: true });
      return;
    }
    
    if (!active) return;
    setError('Authentication is taking longer than expected. Please try signing in again.');
    setIsProcessing(false);
    return;
  }

  // Check again
  timeoutId = setTimeout(() => checkSession(retryCount), checkInterval);
};
```

---

### Priority 4: Improve User Feedback (MEDIUM)

#### File: `src/pages/AuthCallbackPage.tsx`

Add progress indicator:
```typescript
const [progress, setProgress] = useState(0);

useEffect(() => {
  if (!isProcessing) return;
  
  const interval = setInterval(() => {
    setProgress(prev => {
      if (prev >= 90) return prev; // Cap at 90% until done
      return prev + 10;
    });
  }, 500);
  
  return () => clearInterval(interval);
}, [isProcessing]);

// In JSX:
<div className="w-full max-w-md">
  <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
    <div 
      className="bg-black h-2 rounded-full transition-all duration-500"
      style={{ width: `${progress}%` }}
    />
  </div>
  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
  {/* ... rest */}
</div>
```

---

### Priority 5: Add Debug Logging (LOW)

#### File: `src/pages/AuthCallbackPage.tsx`

Add detailed logging:
```typescript
const completeSignIn = async () => {
  console.log('[OAuth] Starting callback processing');
  console.log('[OAuth] Current URL:', window.location.href);
  console.log('[OAuth] Search params:', window.location.search);
  console.log('[OAuth] Hash params:', window.location.hash);
  
  try {
    // ... existing code
    
    console.log('[OAuth] Has OAuth params:', hasOAuthParams);
    
    // Before session check:
    console.log('[OAuth] Starting session polling...');
    
    // In checkSession when session found:
    console.log('[OAuth] Session established:', sessionData.session.user.email);
    
    // Before navigation:
    console.log('[OAuth] Navigating to profile');
  }
}
```

---

## Implementation Order

### Step 1: Update AuthContext (15 min)
- Increase timeout to 10s
- Add sessionEstablishing state
- Update auth state change handler

### Step 2: Update ProtectedRoute (5 min)
- Add sessionEstablishing check
- Update loading message

### Step 3: Update AuthCallbackPage (20 min)
- Fix immediate redirect logic
- Add retry mechanism
- Increase timeout to 15s
- Add progress indicator
- Add debug logging

### Step 4: Test Locally (30 min)
- Clear localStorage
- Test OAuth flow
- Test with network throttling (Slow 3G)
- Check console logs
- Verify no errors

### Step 5: Deploy to Vercel (5 min)
```bash
git add .
git commit -m "fix: resolve OAuth redirect loop with improved timing and retry logic"
git push origin main
```

### Step 6: Test Production (15 min)
- Test on actual production URL
- Test on mobile device
- Test on different browsers
- Monitor Vercel logs

---

## Testing Checklist

### Local Testing:
- [ ] OAuth flow completes successfully
- [ ] User lands on /profile after Google sign-in
- [ ] No errors in console
- [ ] Loading states appear appropriately
- [ ] Error messages display if needed
- [ ] Works with network throttling (Slow 3G)

### Production Testing:
- [ ] OAuth flow works on live URL
- [ ] Mobile devices work correctly
- [ ] Different browsers (Chrome, Safari, Firefox)
- [ ] First-time users go to /onboarding
- [ ] Returning users go to /profile
- [ ] Session persists after refresh

---

## Rollback Plan

If issues occur:
```bash
git log --oneline -5  # Find commit hash
git revert <commit-hash>
git push origin main
```

---

## Success Metrics

### Before Fix:
- Users report being "logged out" after OAuth
- Users have to try 2-3 times to log in
- High bounce rate on /login

### After Fix:
- ✅ 95%+ successful OAuth redirects
- ✅ Users land on /profile in <3 seconds
- ✅ No console errors
- ✅ Clear loading indicators
- ✅ Helpful error messages if something fails

---

## Additional Recommendations

### Future Improvements:
1. Add telemetry to track OAuth success rate
2. Implement email/password login as backup
3. Add "Trouble signing in?" help link
4. Implement session refresh logic
5. Add automatic retry button in error state

### Monitoring:
1. Set up Sentry for error tracking
2. Monitor Vercel logs for auth failures
3. Track user feedback on login experience
4. A/B test timeout values for optimization
