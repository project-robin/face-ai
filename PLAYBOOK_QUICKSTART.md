# Playbook Backend - Quick Start Guide

## 🚀 Deployment Steps (5 minutes)

### Step 1: Deploy Database Migrations

1. Go to Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `fuwcmmneoojvjdluuabm`
3. Click **SQL Editor** in left sidebar
4. Click **New Query**
5. Copy contents of `database/migration_playbook_progress.sql`
6. Click **Run** ▶️
7. Repeat for `database/migration_calendar_tokens.sql`

**Verify:**
```sql
-- Check tables exist
SELECT * FROM playbook_progress LIMIT 1;
SELECT * FROM check_in_logs LIMIT 1;
SELECT * FROM user_calendar_tokens LIMIT 1;

-- Check functions exist
SELECT calculate_streak('uuid-here', 'uuid-here', 'step-id', CURRENT_DATE);
```

---

### Step 2: Configure Vercel Environment Variables

1. Go to Vercel Dashboard: https://vercel.com
2. Select project: `face-ai-dev`
3. Go to **Settings** → **Environment Variables**
4. Add these variables for **Production, Preview, Development**:

```
GOOGLE_OAUTH_CLIENT_ID
Value: 752305707176-gpjleu2b07p93blqifrpvodt1f72a1d0.apps.googleusercontent.com

GOOGLE_OAUTH_CLIENT_SECRET
Value: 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

GOOGLE_OAUTH_REDIRECT_URI (Production)
Value: https://face-ai-dev.vercel.app/api/auth/google-calendar/callback

GOOGLE_OAUTH_REDIRECT_URI (Preview/Dev)
Value: https://your-preview-url.vercel.app/api/auth/google-calendar/callback
```

5. Click **Save**

---

### Step 3: Deploy to Vercel

```bash
git add .
git commit -m "feat: Add playbook progress tracking and Google Calendar sync

- Database: playbook_progress, check_in_logs, user_calendar_tokens
- Backend: completion logging, streak calculation, calendar export APIs
- Frontend: interactive progress tracking, calendar export modal
- OAuth: Google Calendar integration with token refresh

Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>"
git push origin main
```

Vercel will automatically deploy.

---

### Step 4: Verify Google Cloud Console

1. Go to: https://console.cloud.google.com/apis/credentials
2. Select OAuth 2.0 Client ID
3. Verify **Authorized redirect URIs** includes:
   ```
   https://face-ai-dev.vercel.app/api/auth/google-calendar/callback
   ```
4. If missing, add it and **Save**

---

## 🧪 Testing (10 minutes)

### Test 1: Progress Tracking

1. Go to app: https://face-ai-dev.vercel.app
2. Complete facial analysis
3. Navigate to Results → **Adaptive Playbook** tab
4. Click **"Mark complete"** on any step
5. ✅ Button should change to **"Completed ✓"**
6. ✅ Streak counter should appear: **"🔥 Best: 1 days"**

**Expected Database Entry:**
```sql
SELECT * FROM playbook_progress 
WHERE user_id = 'your-user-id' 
ORDER BY created_at DESC LIMIT 1;

-- Should show:
-- completed: true
-- current_streak_days: 1
-- best_streak_days: 1
```

---

### Test 2: Google Calendar Connection

1. On Playbook page, click **"Sync calendar"**
2. Modal opens
3. Click **"Connect Google Calendar"**
4. ✅ Google OAuth consent screen appears
5. Grant permissions
6. ✅ Redirects back to `/profile?calendar_connected=true`
7. Success message appears

**Expected Database Entry:**
```sql
SELECT * FROM user_calendar_tokens WHERE user_id = 'your-user-id';

-- Should show:
-- access_token: [long string]
-- refresh_token: [long string]
-- expires_at: [future timestamp]
```

---

### Test 3: Calendar Export

1. Return to Playbook → Click **"Sync calendar"** again
2. Modal shows export settings (no "Connect" button this time)
3. Select **Start Date**: Tomorrow
4. Set **Reminder**: 1 hour before
5. Click **"Export to Calendar"**
6. ✅ Success: **"42 events created"**
7. Click **"Open Google Calendar"**
8. ✅ Events appear in calendar

**Verify in Calendar:**
- Daily step events (green) repeat 14 times
- Weekly check-ins (blue) repeat 12 times
- Events have correct titles: "🎯 [Step Name]"
- Event descriptions include effort/impact/tags
- Reminders are set to 1 hour before

---

### Test 4: Streak Calculation

**Day 1:**
1. Mark step complete → Streak = 1

**Day 1 (again):**
2. Mark same step complete → Streak = 1 (no change)

**Day 2:**
3. Mark step complete → Streak = 2 ✅

**Day 4 (skipped Day 3):**
4. Mark step complete → Streak = 1 (reset)

---

### Test 5: ReportDetail Page

1. Go to **Profile** → View saved analysis report
2. Click **"Adaptive Playbook"** tab
3. ✅ Previously completed steps still show **"Completed ✓"**
4. ✅ Streak counter shows correct best streak
5. Click **"Sync calendar"** → Modal works

---

## 🐛 Common Issues

### "Calendar not connected" after refresh
**Cause:** Token expired (>1 hour)

**Fix:** Automatic! Next export will auto-refresh token.

---

### "redirect_uri_mismatch"
**Cause:** URI doesn't match Google Console

**Fix:**
1. Go to Google Console → Credentials
2. Add exact URI from Vercel deployment
3. Wait 5 minutes
4. Try again

---

### Events not visible in calendar
**Cause:** Wrong calendar selected

**Fix:**
```sql
-- Check which calendar is connected
SELECT calendar_id FROM user_calendar_tokens WHERE user_id = 'your-id';

-- Should be 'primary' for main calendar
```

---

### Streak not incrementing
**Cause:** Completing twice same day

**Expected:** Streak only increments on consecutive days, not same-day completions.

---

## 📊 Monitoring

### Key Metrics to Watch

**Supabase Dashboard → Database:**
```sql
-- Total completions
SELECT COUNT(*) FROM playbook_progress WHERE completed = true;

-- Average streak
SELECT AVG(best_streak_days) FROM playbook_progress;

-- Calendar connections
SELECT COUNT(*) FROM user_calendar_tokens WHERE sync_enabled = true;

-- Most popular steps
SELECT step_id, COUNT(*) as completions 
FROM playbook_progress 
WHERE completed = true 
GROUP BY step_id 
ORDER BY completions DESC 
LIMIT 10;
```

**Vercel Dashboard → Logs:**
- Search for `[LOG-COMPLETION]` - Step completion logs
- Search for `[CALENDAR-EXPORT]` - Calendar export logs
- Search for `[GOOGLE-OAUTH]` - OAuth flow logs
- Look for errors: `error`, `failed`, `exception`

---

## 🎯 Success Criteria

✅ Users can mark steps complete  
✅ Streak counter updates in real-time  
✅ Progress persists across page reloads  
✅ OAuth flow completes successfully  
✅ Calendar export creates 35-45 events  
✅ Events use recurring rules (not 500+ duplicates)  
✅ Token auto-refresh works  
✅ UI shows visual feedback  

---

## 📞 Support

**If issues persist:**
1. Check Vercel deployment logs
2. Check Supabase SQL Editor for errors
3. Verify Google Cloud Console settings
4. Test in incognito mode (clear cache)

**Documentation:**
- Full implementation: `PLAYBOOK_BACKEND_COMPLETE.md`
- Transformation fix: `TRANSFORMATION_FIX_SUMMARY.md`

---

**Ready to go live!** 🚀
