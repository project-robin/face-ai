# OAuth Fix - Quick Testing Guide

## Test Now (Once Vercel Deploys)

### 1. Open Browser
```
https://face-ai-dev.vercel.app/login
```

### 2. Open Console (F12)
- Click Console tab
- Look for `[OAuth]` and `[Auth]` messages

### 3. Test Login Flow
1. Click "Continue with Google"
2. Select your Google account
3. Click Continue/Allow
4. **Watch for:**
   - Progress bar appearing
   - "Completing Sign In" message
   - Console logs showing session establishment
5. **Expected result:** Redirect to `/profile` or `/onboarding`
6. **Success:** You're logged in and can use the app

### 4. Expected Console Output
```
[OAuth] Starting callback processing
[OAuth] Has OAuth params: true
[OAuth] Starting session polling...
[Auth] OAuth callback detected, establishing session...
[Auth] State changed: SIGNED_IN your-email@gmail.com
[Auth] Session established successfully
[OAuth] Session established: your-email@gmail.com
[OAuth] Profile refreshed, navigating to /profile
```

## Test Variations

### Test 1: Slow Network
1. Open DevTools → Network tab
2. Set throttling to "Slow 3G"
3. Try Google login
4. Should still work (may take 10-15 seconds)

### Test 2: Mobile Device
1. Open site on phone
2. Try Google login
3. Should work smoothly

### Test 3: Different Browsers
- Chrome ✅
- Safari ✅
- Firefox ✅
- Edge ✅

## What If It Fails?

### Check Console for Errors
Look for:
- `[OAuth] ...` messages
- Red error messages
- Network failures

### Common Issues

**Stuck on "Completing Sign In":**
- Wait up to 15 seconds
- Check console for errors
- Try refreshing page

**Redirects back to login:**
- Clear browser cache
- Try incognito mode
- Check console logs
- Report issue with console screenshot

**Error message shows:**
- Read the error
- Click "Try again"
- If persists, take screenshot and report

## Report Issues

If testing fails:
1. Take screenshot of console
2. Note which browser/device
3. Copy console logs
4. Note exact error message

## Success Criteria

✅ Progress bar appears  
✅ "Completing Sign In" message shows  
✅ Console shows `[OAuth]` logs  
✅ Redirects to `/profile`  
✅ User is logged in  
✅ Can navigate to other pages  

## Rollback (If Needed)

If critical failure:
```bash
git revert 10db825
git push origin main
```

## Files to Reference

- `OAUTH_FIX_DEPLOYED.md` - Complete deployment guide
- `OAUTH_REDIRECT_FIX_COMPLETE.md` - Detailed testing procedures
- `OAUTH_REDIRECT_ISSUE_ANALYSIS.md` - Root cause analysis

---

**Quick Check:** https://face-ai-dev.vercel.app/login → Click Google → Should work ✅
