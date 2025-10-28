# Playbook Feature Troubleshooting Guide

## ❌ Error: "Failed to log completion. Please try again."

This is a generic error that can have multiple causes. Follow these steps to diagnose and fix:

---

## 🔍 Step 1: Check Browser Console

1. Open browser DevTools (F12)
2. Go to **Console** tab
3. Try marking a step complete
4. Look for error messages starting with `[PLAYBOOK-SERVICE]` or `[LOG-COMPLETION]`

**Common Console Errors:**

### Error: "Database setup incomplete"
**Code:** `DB_FUNCTION_MISSING` or `DB_TABLE_MISSING`

**Cause:** Database migrations haven't been run

**Fix:**
```bash
# Go to Supabase Dashboard → SQL Editor
# Run these files in order:
1. database/migration_playbook_progress.sql
2. database/migration_calendar_tokens.sql
```

---

### Error: "Your session has expired"
**Code:** `AUTH_REQUIRED` or `INVALID_TOKEN`

**Cause:** Authentication token expired or invalid

**Fix:**
1. Refresh the page (F5)
2. Sign out and sign in again
3. Clear browser cache and cookies

---

### Error: "Permission denied"
**Code:** `RLS_POLICY_VIOLATION`

**Cause:** Row Level Security policies not configured correctly

**Fix:**
```sql
-- Run in Supabase SQL Editor:

-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'playbook_progress';

-- If rowsecurity is FALSE, run:
ALTER TABLE playbook_progress ENABLE ROW LEVEL SECURITY;

-- Re-create policies:
DROP POLICY IF EXISTS "Users can insert their own progress" ON playbook_progress;
CREATE POLICY "Users can insert their own progress" ON playbook_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own progress" ON playbook_progress;
CREATE POLICY "Users can update their own progress" ON playbook_progress
  FOR UPDATE USING (auth.uid() = user_id);
```

---

## 🔍 Step 2: Check Network Tab

1. Open DevTools (F12) → **Network** tab
2. Try marking a step complete
3. Find the request to `/api/playbook/log-completion`
4. Check:
   - **Status Code**: Should be 200
   - **Response**: Look for error details

**Common Network Errors:**

### Status: 401 Unauthorized
**Cause:** Not authenticated or token expired

**Fix:** Sign in again or refresh page

---

### Status: 400 Bad Request
**Cause:** Missing required fields (reportId, stepId, phaseId)

**Fix:**
- Check if you're on ReportDetail page (not ResultsPage without saved report)
- Verify reportId is present in URL
- Contact support if issue persists

---

### Status: 500 Internal Server Error
**Cause:** Server-side issue (database, environment variables, etc.)

**Fix:** Check Vercel logs (see Step 3)

---

### Status: 404 Not Found
**Cause:** API endpoint doesn't exist

**Fix:**
- Verify Vercel deployment succeeded
- Check vercel.json has correct routes
- Redeploy application

---

## 🔍 Step 3: Check Vercel Logs

1. Go to Vercel Dashboard
2. Select your project
3. Go to **Logs** tab
4. Filter by `/api/playbook/log-completion`
5. Look for error messages

**Common Vercel Errors:**

### Error: "Missing Supabase credentials"
**Cause:** Environment variables not set in Vercel

**Fix:**
1. Vercel Dashboard → Settings → Environment Variables
2. Add:
   ```
   SUPABASE_URL = https://fuwcmmneoojvjdluuabm.supabase.co
   SUPABASE_SERVICE_KEY = [your service key from Supabase]
   ```
3. Redeploy: `vercel --prod`

---

### Error: "function calculate_streak does not exist"
**Cause:** Database function not created

**Fix:**
Run `database/migration_playbook_progress.sql` in Supabase SQL Editor

---

### Error: "relation playbook_progress does not exist"
**Cause:** Database table not created

**Fix:**
Run `database/migration_playbook_progress.sql` in Supabase SQL Editor

---

## 🔍 Step 4: Verify Database Setup

### Check Tables Exist
```sql
-- Run in Supabase SQL Editor:
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('playbook_progress', 'check_in_logs', 'user_calendar_tokens');
```

**Expected Output:**
```
playbook_progress
check_in_logs
user_calendar_tokens
```

If any table is missing, run the migration SQL file.

---

### Check Functions Exist
```sql
-- Check if calculate_streak function exists:
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name = 'calculate_streak';
```

**Expected Output:**
```
calculate_streak
```

If missing, run `database/migration_playbook_progress.sql`

---

### Check RLS Policies
```sql
-- Check RLS policies on playbook_progress:
SELECT tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'playbook_progress';
```

**Expected Output:** At least 4 policies (SELECT, INSERT, UPDATE, DELETE)

If missing, run the RLS policies section from migration file.

---

## 🔍 Step 5: Test Database Connectivity

Run this in Supabase SQL Editor:

```sql
-- Test inserting a progress record manually:
INSERT INTO playbook_progress (
  user_id, 
  report_id, 
  step_id, 
  phase_id, 
  completed, 
  completed_at,
  last_completed_date,
  current_streak_days,
  best_streak_days
) VALUES (
  auth.uid(), -- Your user ID
  'test-report-id',
  'test-step',
  'foundation',
  true,
  NOW(),
  CURRENT_DATE,
  1,
  1
);

-- If successful, delete test data:
DELETE FROM playbook_progress WHERE report_id = 'test-report-id';
```

**If this fails:**
- Check if you're authenticated (run `SELECT auth.uid();` should return your user ID)
- Check RLS policies
- Check if table exists

---

## 🔍 Step 6: Verify Authentication

### Check if user is authenticated
```javascript
// In browser console:
const { data, error } = await window.supabase.auth.getUser();
console.log('User:', data?.user?.id);
console.log('Error:', error);
```

**Expected:** User ID should be displayed

**If null/undefined:**
- Sign in again
- Check if cookies are enabled
- Clear browser cache

---

### Check token validity
```javascript
// In browser console:
const { data, error } = await window.supabase.auth.getSession();
console.log('Token:', data?.session?.access_token);
console.log('Expires:', new Date(data?.session?.expires_at * 1000));
```

**If expired:** Refresh page or sign in again

---

## 🛠️ Common Fixes Summary

| Error Message | Quick Fix |
|--------------|-----------|
| Database setup incomplete | Run migration SQL files in Supabase |
| Session expired | Refresh page or sign in again |
| Permission denied | Check RLS policies |
| Missing environment variables | Add to Vercel dashboard |
| Function does not exist | Run migration SQL |
| Table does not exist | Run migration SQL |
| 404 Not Found | Redeploy application |
| Network error | Check internet connection |

---

## 📋 Pre-Deployment Checklist

Before using the playbook feature, ensure:

✅ **Database:**
- [ ] Ran `migration_playbook_progress.sql` in Supabase
- [ ] Ran `migration_calendar_tokens.sql` in Supabase  
- [ ] Verified tables exist (playbook_progress, check_in_logs, user_calendar_tokens)
- [ ] Verified functions exist (calculate_streak, get_user_streak_stats)
- [ ] RLS is enabled on all tables
- [ ] RLS policies created (SELECT, INSERT, UPDATE, DELETE)

✅ **Vercel:**
- [ ] Set `SUPABASE_URL` environment variable
- [ ] Set `SUPABASE_SERVICE_KEY` environment variable
- [ ] Set `GOOGLE_OAUTH_CLIENT_ID` (for calendar sync)
- [ ] Set `GOOGLE_OAUTH_CLIENT_SECRET` (for calendar sync)
- [ ] Deployed latest code

✅ **Local Environment:**
- [ ] Installed dependencies (`npm install googleapis google-auth-library`)
- [ ] Updated `.env` with Google OAuth credentials
- [ ] Verified `API_URL` is configured correctly

---

## 🆘 Still Having Issues?

### Enable Debug Mode

1. Open browser DevTools Console
2. Run:
   ```javascript
   localStorage.setItem('DEBUG_PLAYBOOK', 'true');
   ```
3. Refresh page
4. Try marking step complete
5. Copy all console logs
6. Share with support

### Collect Debug Info

Run in browser console:
```javascript
console.log('=== DEBUG INFO ===');
console.log('API_URL:', window.location.origin);
console.log('User ID:', (await window.supabase.auth.getUser()).data?.user?.id);
console.log('Session:', !!(await window.supabase.auth.getSession()).data?.session);
console.log('Report ID:', window.location.pathname.split('/').pop());
console.log('==================');
```

---

## 📞 Getting Help

If none of these steps resolve your issue:

1. **Check Vercel logs** for the exact error
2. **Check Supabase logs** for database errors
3. **Enable debug mode** and collect logs
4. **Share:**
   - Error message from console
   - Network tab screenshot
   - Vercel logs excerpt
   - Supabase logs excerpt
   - Debug info from above

---

**Last Updated:** October 29, 2025  
**Version:** 1.0
