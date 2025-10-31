# OAuth Redirect Issue - Comprehensive Root Cause Analysis

**Date:** December 30, 2024  
**Issue:** Users successfully authenticate with Google OAuth but get redirected back to login page instead of profile page

---

## Problem Statement

When a user:
1. Clicks "Continue with Google" on `/login`
2. Selects their Google account
3. Clicks Continue on Google's consent screen
4. Gets redirected back to the application

**Expected:** User should land on `/profile` page (or `/onboarding` if first time)
**Actual:** User lands back on `/login` page, appearing as if login failed

---

## OAuth Flow Analysis

### Current Flow URLs:
1. **Login Page:** `https://face-ai-dev.vercel.app/login`
2. **Google OAuth URL:** Includes `redirect_to=https://face-ai-dev.vercel.app/auth/callback`
3. **Supabase Callback:** `redirect_uri=https://fuwcmmneoojvjdluuabm.supabase.co/auth/v1/callback`
4. **After Google Auth:** `https://accounts.google.com/signin/oauth/id?...` (Google's confirmation page)
5. **Expected Return:** `https://face-ai-dev.vercel.app/auth/callback` with OAuth code
6. **Actual Return:** `https://face-ai-dev.vercel.app/login` (wrong!)

---

## Root Cause Identification

### Investigation of Code Flow:

#### 1. **AuthCallbackPage.tsx (Lines 36-39)**
```typescript
if (!hasOAuthParams) {
  // No OAuth params, redirect to login
  navigate('/login', { replace: true });
  return;
}
```

**ISSUE:** The callback page checks for OAuth params but if they're missing or consumed, immediately redirects to login.

#### 2. **AuthContext.tsx (Lines 25-57)**
```typescript
const initAuth = async () => {
  try {
    // Race between session check and timeout (3 seconds max)
    const sessionPromise = authService.getSession();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Auth timeout')), 3000)
    );
    
    const { data } = await Promise.race([sessionPromise, timeoutPromise]) as any;
    // ...
  } catch (error) {
    console.error('Auth initialization failed:', error);
    if (mounted) {
      setLoading(false);
    }
  }
};
```

**POTENTIAL ISSUE:** 3-second timeout might be too short for OAuth callback processing.

#### 3. **Supabase Client Configuration (Line 16)**
```typescript
detectSessionInUrl: true,
```

**CRITICAL:** Supabase automatically handles OAuth callback, but timing issues may occur.

#### 4. **ProtectedRoute.tsx (Lines 24-27)**
```typescript
// If not authenticated, redirect to login
if (!user) {
  return <Navigate to="/login" replace />;
}
```

**ISSUE:** If session isn't established fast enough, ProtectedRoute redirects to login.

---

## Timing Race Condition Analysis

### The Sequence of Events:

1. **T+0ms:** User completes Google OAuth → Supabase redirects to `/auth/callback?code=...`
2. **T+50ms:** React Router loads `AuthCallbackPage` component
3. **T+100ms:** `AuthCallbackPage` useEffect runs, starts checking for OAuth params
4. **T+100ms:** `AuthContext` also initializes, starts 3-second timeout race
5. **T+150ms:** Supabase SDK detects URL params (via `detectSessionInUrl: true`)
6. **T+200ms:** Supabase SDK makes request to exchange code for session
7. **T+300-800ms:** Network request to Supabase completes (variable based on latency)
8. **T+800ms:** Session is established, `onAuthStateChange` fires
9. **T+900ms:** `AuthContext` updates user state
10. **T+1000ms:** `AuthCallbackPage` polling detects session, navigates to `/profile`

### Where It Breaks:

**Scenario A: Network Latency**
- If Supabase code exchange takes >3 seconds
- AuthContext timeout fires first
- `loading` becomes `false` with `user = null`
- ProtectedRoute redirects to `/login`

**Scenario B: Rapid Redirects**
- OAuth params consumed by Supabase immediately
- `hasOAuthParams` check runs before session established
- Redirects to login before session can be detected

**Scenario C: Session Storage Issues**
- LocalStorage write delayed
- Session data not available when `getSession()` is called
- User appears unauthenticated

---

## Multiple Redirect URL Issue

### Configured Redirect URLs:
1. `redirect_to` parameter: `/auth/callback` ✅
2. Actual return: Sometimes goes to `/login` ❌

### Possible Causes:
1. **Error in OAuth flow** → Supabase may redirect to referring page on error
2. **State parameter mismatch** → Security check fails, user redirected
3. **Missing OAuth params** → Callback page detects no params, redirects to login

---

## Duplicate/Conflicting Code Issues

### Checked for Duplicates:
```
✅ No duplicate AuthCallbackPage components
✅ No duplicate AuthContext providers
✅ Single auth callback route in App.tsx
```

### Potential Conflicts:
1. **Multiple Navigation Calls:**
   - AuthCallbackPage navigates to `/profile`
   - ProtectedRoute might trigger redirect to `/login`
   - Race condition between them

2. **Double Session Checks:**
   - AuthContext checks session on mount
   - AuthCallbackPage polls for session
   - Both happening simultaneously

---

## Environment Configuration Check

### Supabase Settings:
```
VITE_SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co ✅
VITE_SUPABASE_ANON_KEY=eyJ... ✅
```

### Redirect URI Configuration:
- Must be configured in Supabase Dashboard → Authentication → URL Configuration
- Should include: `https://face-ai-dev.vercel.app/auth/callback`

**ACTION NEEDED:** Verify in Supabase dashboard that redirect URLs are correctly configured.

---

## Summary of Issues Found

### Critical Issues:
1. ⚠️ **3-second timeout too short** for OAuth callback in high-latency scenarios
2. ⚠️ **Early redirect to login** if OAuth params not detected in URL
3. ⚠️ **Race condition** between AuthContext initialization and callback processing
4. ⚠️ **Session polling timeout** at 10 seconds might not account for slow networks

### Moderate Issues:
1. ⚠️ Multiple components trying to manage navigation simultaneously
2. ⚠️ No retry mechanism if session check fails
3. ⚠️ Error states not properly surfaced to user

### Non-Issues (Already Fixed):
1. ✅ Double code exchange problem (already fixed in OAUTH_FIX_SUMMARY.md)
2. ✅ Manual code exchange removed
3. ✅ Session polling implemented

---

## Recommended Solution Strategy

### Phase 1: Immediate Fixes (High Priority)
1. **Increase timeout values** in AuthContext (3s → 10s)
2. **Add retry logic** to session checks
3. **Improve error logging** to track where redirects happen
4. **Add loading state** to prevent premature redirects

### Phase 2: Robust Implementation (Medium Priority)
1. **Implement session persistence check** before redirecting
2. **Add fallback navigation** with delay to allow session to establish
3. **Better coordinate** AuthContext and AuthCallbackPage
4. **Add URL state preservation** to return to intended destination

### Phase 3: Monitoring & Debug (Low Priority)
1. **Add telemetry** to track OAuth flow success rate
2. **Implement debug mode** with detailed console logging
3. **Add user-facing error messages** with actionable steps

---

## Next Steps

1. ✅ Root cause identified
2. ⏳ Implement fixes from Phase 1
3. ⏳ Test locally with network throttling
4. ⏳ Deploy to staging/production
5. ⏳ Monitor user feedback and logs
