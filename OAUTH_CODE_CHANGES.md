# Detailed Code Changes for OAuth Fix

## Overview
This document details the exact code changes made to fix the Google OAuth login redirect issue.

---

## File 1: `src/pages/AuthCallbackPage.tsx`

### Problem
The page was manually calling `exchangeCodeForSession()` which attempted to use an already-consumed OAuth code.

### Solution
Replaced manual code exchange with session polling that waits for Supabase's automatic handling.

### Specific Changes

#### 1. Added state management
```typescript
// BEFORE
const [error, setError] = useState<string | null>(null);

// AFTER
const { refreshProfile, user } = useAuth(); // Added 'user' destructuring
const [error, setError] = useState<string | null>(null);
const [isProcessing, setIsProcessing] = useState(true); // NEW
```

#### 2. Enhanced error detection
```typescript
// BEFORE
const hasOAuthParams = window.location.hash.includes('access_token') || 
                       window.location.search.includes('code=');

// AFTER
// Check URL for OAuth parameters or errors
const searchParams = new URLSearchParams(window.location.search);
const hashParams = new URLSearchParams(window.location.hash.substring(1));
const errorParam = searchParams.get('error') || 
                   searchParams.get('error_description') || 
                   hashParams.get('error') || 
                   hashParams.get('error_description');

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
```

#### 3. Replaced manual code exchange with session polling
```typescript
// BEFORE
const { error: callbackError } = await authService.handleOAuthCallback();
if (callbackError) {
  // handle error
}
await refreshProfile();
navigate('/profile', { replace: true });

// AFTER
// Set up polling mechanism
const maxWaitTime = 10000; // 10 seconds
const checkInterval = 500; // Check every 500ms
let elapsed = 0;

const checkSession = async () => {
  if (!active) return;
  
  // Get current session (Supabase handles exchange automatically)
  const { data: sessionData, error: sessionError } = await authService.getSession();
  
  if (sessionError) {
    // Handle session error
    logError('OAuth Session Check', sessionError);
    setError(sessionError.message || 'Failed to establish session');
    setIsProcessing(false);
    return;
  }

  if (sessionData?.session) {
    // Session established successfully
    window.history.replaceState({}, document.title, window.location.pathname);
    await refreshProfile();
    navigate('/profile', { replace: true });
    return;
  }

  elapsed += checkInterval;
  
  if (elapsed >= maxWaitTime) {
    // Timeout - session wasn't established
    setError('Authentication timeout. Please try again.');
    setIsProcessing(false);
    return;
  }

  // Check again after interval
  timeoutId = setTimeout(checkSession, checkInterval);
};

// Start checking for session
await checkSession();
```

#### 4. Added cleanup for timeout
```typescript
// BEFORE
return () => {
  active = false;
};

// AFTER
return () => {
  active = false;
  if (timeoutId) {
    clearTimeout(timeoutId);
  }
};
```

#### 5. Added secondary effect for already-authenticated users
```typescript
// NEW - Handles case where user is already authenticated
useEffect(() => {
  if (user && !isProcessing) {
    navigate('/profile', { replace: true });
  }
}, [user, isProcessing, navigate]);
```

---

## File 2: `src/services/supabaseClient.ts`

### Problem
The `handleOAuthCallback` function was manually exchanging the OAuth code, causing a double-exchange issue.

### Solution
Simplified the function to only check for errors and return the current session.

### Specific Changes

```typescript
// BEFORE
handleOAuthCallback: async () => {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const errorDescription = searchParams.get('error_description') || searchParams.get('error');
    if (errorDescription) {
      return { data: null, error: new Error(errorDescription) };
    }

    const authCode = searchParams.get('code');
    if (!authCode) {
      return { data: null, error: null };
    }

    // THIS WAS THE PROBLEM - Manual code exchange
    const { data, error } = await supabase.auth.exchangeCodeForSession(authCode);
    window.history.replaceState({}, document.title, window.location.pathname);
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
},

// AFTER
handleOAuthCallback: async () => {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    // Check for errors in URL (both search and hash)
    const errorDescription = searchParams.get('error_description') || 
                             searchParams.get('error') ||
                             hashParams.get('error_description') ||
                             hashParams.get('error');
    
    if (errorDescription) {
      return { data: null, error: new Error(errorDescription) };
    }

    // Supabase automatically handles the code exchange with detectSessionInUrl: true
    // Just return the current session (no manual exchange)
    const { data, error } = await supabase.auth.getSession();
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
},
```

**Key difference**: Removed `exchangeCodeForSession()` call and replaced with `getSession()`.

---

## File 3: `src/contexts/AuthContext.tsx`

### Problem
No visibility into auth state changes for debugging.

### Solution
Added console logging.

### Specific Changes

```typescript
// BEFORE
const { data: { subscription } } = authService.onAuthStateChange(
  async (_event, session) => {
    setSession(session);
    setUser(session?.user ?? null);
    // ... rest of code
  }
);

// AFTER
const { data: { subscription } } = authService.onAuthStateChange(
  async (event, session) => {
    console.log('Auth state changed:', event, session?.user?.email || 'no user');
    setSession(session);
    setUser(session?.user ?? null);
    // ... rest of code
  }
);
```

**Key difference**: Added logging and renamed `_event` to `event` for use.

---

## Why These Changes Work

### 1. **No Double Exchange**
By removing `exchangeCodeForSession()`, we avoid trying to use the same code twice.

### 2. **Proper Waiting**
The polling mechanism gives Supabase time to complete its automatic code exchange.

### 3. **Better Error Handling**
Checking both search params and hash params catches all possible error scenarios.

### 4. **Timeout Protection**
10-second timeout prevents users from waiting indefinitely if something fails.

### 5. **Session Detection**
Polling `getSession()` reliably detects when Supabase has established the session.

---

## Testing the Changes

### Manual Test Flow
1. Open https://face-ai-dev.vercel.app/login
2. Click "Continue with Google"
3. Select Google account
4. Click "Continue"
5. **Expected**: Redirect to profile page within 1-2 seconds
6. **Verify**: User is logged in (check navigation shows "Profile" link)

### Console Logs to Watch For
```
Auth state changed: SIGNED_IN user@example.com
```

### Error Scenarios to Test
1. **Cancel OAuth flow**: Should show error message
2. **Network timeout**: Should show timeout message after 10s
3. **Invalid credentials**: Should show appropriate error

---

## Rollback Instructions

If the fix causes issues, revert with:
```bash
git revert HEAD~3..HEAD  # Reverts last 3 commits
git push origin main
```

Or manually restore the original code:
1. Restore `AuthCallbackPage.tsx` to use `exchangeCodeForSession()`
2. Restore `handleOAuthCallback()` in `supabaseClient.ts`
3. Remove console.log from `AuthContext.tsx`

---

## Summary

| File | Lines Changed | Risk Level | Type |
|------|---------------|------------|------|
| `AuthCallbackPage.tsx` | ~80 lines | Medium | Logic rewrite |
| `supabaseClient.ts` | ~15 lines | Low | Simplification |
| `AuthContext.tsx` | 1 line | Very Low | Logging only |

**Total Impact**: 3 files, ~96 lines changed
**Breaking Changes**: None
**New Dependencies**: None
**Configuration Changes**: None

---

**Status**: ✅ Ready for deployment
