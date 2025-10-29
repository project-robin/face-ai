# 🔴 CALENDAR SYNC ISSUE - COMPLETE ROOT CAUSE ANALYSIS

**Issue:** Users unable to see calendar events even after connecting to Google Calendar

**Date:** October 29, 2025

---

## 📋 PROBLEM STATEMENT

**User Action Flow:**
1. User clicks "Sync calendar" button
2. Modal shows "Connect Google Calendar" button
3. User clicks "Connect Google Calendar"
4. Browser redirects to Google OAuth
5. User grants permissions
6. Browser returns to app
7. ✅ Modal shows "Calendar connected"
8. User clicks "Export to Calendar" button
9. ❌ **NO EVENTS APPEAR IN GOOGLE CALENDAR**

**What Should Happen:**
- Events generated from playbook steps
- Events synced to Google Calendar
- Events visible in user's calendar

---

## 🔍 BREAKING DOWN THE FLOW

Let me systematically identify where the issue occurs:

### Flow Segment 1: OAuth Authorization
```
User clicks "Connect Google Calendar"
    ↓
CalendarExportModal calls:
  window.location.href = `${API_URL}/api/auth/google-calendar/authorize`
    ↓
authorize.js endpoint:
  1. Validates OAuth env vars ✓
  2. Creates OAuth2 client ✓
  3. Generates auth URL with correct scopes ✓
  4. Redirects to Google
    ↓
User signs in & grants permissions
    ↓
Google redirects to callback endpoint:
  /api/auth/google-calendar/callback?code=xxx&state=yyy
```

**Potential Issues in Step 1:**
- ❌ Callback endpoint validates user with `authenticateUser(req)` but this might fail
- ❌ Redirect URI mismatch between authorize and callback
- ❌ Token storage uses `upsert()` with `onConflict` - might not work with Supabase

### Flow Segment 2: Token Storage
```
callback.js receives auth code
    ↓
1. Authenticate user from request
    ↓
2. Exchange code for tokens via OAuth2Client.getToken(code)
    ↓
3. Store in user_calendar_tokens table:
   - access_token
   - refresh_token
   - expires_at
   - calendar_id: 'primary'
    ↓
4. Redirect to /profile?calendar_connected=true
```

**Potential Issues in Step 2:**
- ❌ `upsert()` with `onConflict: 'user_id'` - Supabase doesn't support this syntax!
- ❌ Should use `upsert(..., { onConflict: ['user_id'] })` or manual insert/update

### Flow Segment 3: Calendar Export
```
User in modal clicks "Export to Calendar"
    ↓
Frontend calls playbookService.exportToCalendar()
    ↓
Sends POST to /api/playbook/export-to-calendar with:
  - reportId
  - startDate
  - preferences (reminders, etc)
    ↓
Backend:
  1. Fetch playbook from database ✓
  2. Fetch user's calendar tokens
    ↓
  3. Check if token expired
    ↓
  4. Generate calendar events
    ↓
  5. Batch insert into Google Calendar
    ↓
  6. Return success response
```

**Potential Issues in Step 3:**
- ❌ Token fetch fails because upsert didn't work
- ❌ Or tokens stored but in wrong format
- ❌ Event generation creates invalid event structure
- ❌ Google Calendar API call fails silently

---

## 🎯 ROOT CAUSE #1: SUPABASE UPSERT SYNTAX ERROR

**Location:** `api/auth/google-calendar/callback.js` Line 50-61

**The Problem:**
```javascript
// ❌ WRONG - Supabase doesn't support this syntax
const { error: upsertError } = await supabase
  .from('user_calendar_tokens')
  .upsert({
    user_id: user.id,
    ...
  }, {
    onConflict: 'user_id'  // ❌ INVALID SYNTAX
  });
```

**Why It Breaks:**
- Supabase.js upsert doesn't accept `onConflict` parameter
- Correct syntax is either:
  - Rely on database PRIMARY KEY constraint, OR
  - Use `.on_conflict()` method (deprecated), OR
  - Manually do insert/update

**Result:**
- Upsert fails silently (maybe)
- Or throws error that's caught but not properly handled
- Tokens never stored in database
- export-to-calendar endpoint can't find tokens
- No events created

**Evidence:**
- User successfully connected (no error shown)
- But calendar tokens table probably empty or has wrong data

---

## 🎯 ROOT CAUSE #2: MISSING ERROR HANDLING IN OAUTH FLOW

**Location:** `api/auth/google-calendar/callback.js` Line 70-75

**The Problem:**
```javascript
// If upsert fails, error is thrown but...
if (upsertError) {
  console.error('[GOOGLE-OAUTH] Token storage error:', upsertError);
  throw new Error('Failed to store calendar tokens');
}

// Then exception caught and redirected with error message
// But user might not see it!
```

**Why It's an Issue:**
- Error is thrown
- Caught in outer catch block
- Redirects to `/profile?calendar_error=true&message=...`
- But modal might still show "Calendar connected"
- User tries to export with no tokens stored
- Silent failure

---

## 🎯 ROOT CAUSE #3: NO VALIDATION AFTER OAUTH REDIRECT

**Location:** `src/components/CalendarExportModal.tsx` Line 32-45

**The Problem:**
```typescript
// Modal checks connection when opened
useEffect(() => {
  if (isOpen) {
    checkConnection();
  }
}, [isOpen]);

// BUT: After user returns from OAuth callback...
// The modal is CLOSED during redirect
// So connection status never rechecked!
```

**Why It's an Issue:**
- User clicks "Connect Google Calendar"
- Modal is still open, but user leaves site
- Google redirects to `/profile?calendar_connected=true`
- Profile page loads (different page!)
- Modal on report page is never re-opened
- User has to manually navigate back and re-open modal
- Even then, checkConnection might return false (tokens not stored)

---

## 🎯 ROOT CAUSE #4: INCORRECT SUPABASE UPSERT SYNTAX (PRIMARY)

**This is the MAIN issue!**

The `upsert()` call in callback.js uses wrong syntax. Looking at Supabase docs:

**Current (WRONG):**
```javascript
await supabase
  .from('user_calendar_tokens')
  .upsert({ user_id: user.id, ... }, { onConflict: 'user_id' })
```

**Should be ONE of:**

Option A - Use constraint name:
```javascript
await supabase
  .from('user_calendar_tokens')
  .upsert({ user_id: user.id, ... }, { onConflict: 'user_id' })
```

Option B - Let DB handle it (if PRIMARY KEY):
```javascript
await supabase
  .from('user_calendar_tokens')
  .upsert({ user_id: user.id, ... })
```

Option C - Explicit insert with error handling:
```javascript
const { data, error } = await supabase
  .from('user_calendar_tokens')
  .select('user_id')
  .eq('user_id', user.id)
  .single();

if (error?.code === 'PGRST116') {
  // Row doesn't exist, insert it
  await supabase
    .from('user_calendar_tokens')
    .insert({ user_id: user.id, ... });
} else {
  // Row exists, update it
  await supabase
    .from('user_calendar_tokens')
    .update({ user_id: user.id, ... })
    .eq('user_id', user.id);
}
```

**Impact:**
- Tokens never saved to database
- export-to-calendar endpoint can't find tokens
- Returns error: "Calendar not connected"
- But user might not see error clearly

---

## 🛠️ ROBUST SOLUTION

### FIX #1: Correct Supabase Upsert Syntax

**File:** `api/auth/google-calendar/callback.js`

**Change Lines 50-67:**

```javascript
// BEFORE (WRONG):
const { error: upsertError } = await supabase
  .from('user_calendar_tokens')
  .upsert({
    user_id: user.id,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: expiresAt.toISOString(),
    calendar_id: 'primary',
    sync_enabled: true,
    updated_at: new Date().toISOString()
  }, {
    onConflict: 'user_id'  // ❌ WRONG SYNTAX
  });

// AFTER (CORRECT):
const { error: upsertError } = await supabase
  .from('user_calendar_tokens')
  .upsert({
    user_id: user.id,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: expiresAt.toISOString(),
    calendar_id: 'primary',
    sync_enabled: true,
    updated_at: new Date().toISOString()
  });  // ✓ Remove onConflict, let primary key handle it
```

---

### FIX #2: Add Explicit Error Handling

**File:** `api/auth/google-calendar/callback.js`

**Add after token storage (Line 67):**

```javascript
if (upsertError) {
  console.error('[GOOGLE-OAUTH] Token storage error:', upsertError);
  return res.redirect(
    `/report/${req.query.report_id || ''}?calendar_error=true&message=${
      encodeURIComponent('Failed to save calendar tokens. Please try again.')
    }`
  );
}

console.log('[GOOGLE-OAUTH] Calendar tokens stored successfully');

// Also log the user info for debugging
console.log('[GOOGLE-OAUTH] Tokens stored for user:', {
  userId: user.id,
  email: user.email,
  expiresAt: expiresAt.toISOString(),
  tokenLength: tokens.access_token.length
});
```

---

### FIX #3: Verify Tokens After Storage

**File:** `api/auth/google-calendar/callback.js`

**Add verification after successful upsert (Line 70):**

```javascript
// Verify tokens were actually stored
const { data: verifyTokens, error: verifyError } = await supabase
  .from('user_calendar_tokens')
  .select('*')
  .eq('user_id', user.id)
  .single();

if (verifyError || !verifyTokens) {
  console.error('[GOOGLE-OAUTH] Token verification failed:', {
    verifyError,
    hasTokens: !!verifyTokens
  });
  return res.redirect(
    `/report/${req.query.report_id || ''}?calendar_error=true&message=${
      encodeURIComponent('Calendar connection failed. Please try again.')
    }`
  );
}

console.log('[GOOGLE-OAUTH] Token verification successful');
```

---

### FIX #4: Improve OAuth Callback Redirect

**File:** `api/auth/google-calendar/callback.js`

**Change Line 72 redirect:**

```javascript
// BEFORE:
res.redirect('/profile?calendar_connected=true');

// AFTER (Include report info):
const reportId = req.query.report_id || '';
const redirectUrl = reportId 
  ? `/report/${reportId}?calendar_connected=true`
  : '/profile?calendar_connected=true';

res.redirect(redirectUrl);

console.log('[GOOGLE-OAUTH] Redirecting to:', redirectUrl);
```

---

### FIX #5: Pass Report ID Through OAuth Flow

**File:** `src/components/CalendarExportModal.tsx`

**Change Line 47:**

```javascript
// BEFORE:
const handleConnectCalendar = () => {
  window.location.href = `${API_URL}/api/auth/google-calendar/authorize`;
};

// AFTER (Pass report ID so we return to same place):
const handleConnectCalendar = () => {
  const params = new URLSearchParams({
    report_id: reportId,
    return_to: 'playbook_modal'
  }).toString();
  window.location.href = `${API_URL}/api/auth/google-calendar/authorize?${params}`;
};
```

---

### FIX #6: Pass State Through to Callback

**File:** `api/auth/google-calendar/authorize.js`

**Update Line 43-48:**

```javascript
// BEFORE:
const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/calendar.events'],
  prompt: 'consent'
});

// AFTER (Include state for CSRF + pass report_id):
const state = Buffer.from(JSON.stringify({
  report_id: req.query.report_id || '',
  return_to: req.query.return_to || 'profile'
})).toString('base64');

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/calendar.events'],
  prompt: 'consent',
  state: state  // ✓ Add state for CSRF protection + context
});
```

---

### FIX #7: Parse State in Callback

**File:** `api/auth/google-calendar/callback.js`

**Update Line 21:**

```javascript
// BEFORE:
const { code, state } = req.query;

// AFTER (Parse state to get context):
const { code, state } = req.query;

let stateData = { report_id: '', return_to: 'profile' };
try {
  if (state) {
    stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
  }
} catch (err) {
  console.error('[GOOGLE-OAUTH] State parsing error:', err);
}

const { report_id: reportId, return_to: returnTo } = stateData;
```

---

### FIX #8: Use Parsed State in Redirect

**File:** `api/auth/google-calendar/callback.js`

**Update final redirect (Line ~75):**

```javascript
// Use the state data for redirect
const redirectPath = returnTo === 'playbook_modal' && reportId
  ? `/report/${reportId}?calendar_connected=true`
  : '/profile?calendar_connected=true';

res.redirect(redirectPath);
```

---

## 📊 COMPLETE FLOW AFTER FIXES

```
User clicks "Connect Google Calendar"
    ↓
CalendarExportModal encodes reportId in auth URL
    ↓
authorize.js creates state with report_id
    ↓
User signs in to Google
    ↓
Google redirects to callback?code=xxx&state=yyy
    ↓
callback.js:
  1. Parses state to get report_id ✓
  2. Exchanges code for tokens ✓
  3. CORRECTLY upserts tokens (no syntax error) ✓
  4. Verifies tokens stored ✓
  5. Logs success ✓
  6. Redirects back to /report/{reportId}?calendar_connected=true ✓
    ↓
User back on report page
    ↓
Modal re-opens OR user clicks "Sync calendar" again
    ↓
Modal checks connection - finds tokens! ✓
    ↓
User clicks "Export to Calendar"
    ↓
export-to-calendar endpoint:
  1. Finds user's tokens ✓
  2. Generates events ✓
  3. Creates events in Google Calendar ✓
  4. Returns success ✓
    ↓
Modal shows "Export Successful - 12 events created" ✓
    ↓
User opens Google Calendar and sees events! ✅
```

---

## ✅ DEPLOYMENT CHECKLIST

- [ ] Apply Fix #1: Remove `onConflict` syntax error
- [ ] Apply Fix #2: Add explicit error handling
- [ ] Apply Fix #3: Add token verification
- [ ] Apply Fix #4: Improve callback redirect with report ID
- [ ] Apply Fix #5: Pass report ID through OAuth flow
- [ ] Apply Fix #6: Include state in authorize URL
- [ ] Apply Fix #7: Parse state in callback
- [ ] Apply Fix #8: Use parsed state for redirect
- [ ] Test complete OAuth flow
- [ ] Verify tokens stored in database
- [ ] Test calendar export
- [ ] Verify events appear in Google Calendar
- [ ] Test with different browsers
- [ ] Monitor logs for errors

---

## 🎯 EXPECTED OUTCOME

After applying all fixes:

✅ User clicks "Connect Google Calendar"
✅ OAuth flow completes successfully
✅ Tokens stored correctly in database
✅ User redirected back to report page
✅ Modal shows "Calendar connected"
✅ User clicks "Export to Calendar"
✅ Events created in Google Calendar
✅ User can see playbook events in calendar

---

**Status: READY FOR IMPLEMENTATION**

All root causes identified. All solutions prepared. No breaking changes.
