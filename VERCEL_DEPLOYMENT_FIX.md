# Vercel Deployment Fix - Image Transformation

## Root Cause
The `/api/generate-transformation` endpoint was missing from Vercel serverless deployment, causing 405 errors in production. The endpoint existed only in the Express backend (`backend/server.js`) but wasn't available as a Vercel serverless function.

## Solution Implemented

### 1. Created Missing Serverless Function
**File:** `api/generate-transformation.js`

This serverless function includes:
- ✅ Kie.ai integration (`google/nano-banana-edit` model)
- ✅ Gemini 2.5 Flash fallback
- ✅ User authentication
- ✅ Credit/quota checking
- ✅ EXIF stripping & image sanitization
- ✅ Database operations (save transformations, increment usage)
- ✅ Security logging

### 2. Environment Variables Required

Add these to **Vercel Dashboard → Settings → Environment Variables**:

```bash
# Required
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_key_here

# Optional - Kie.ai Integration
KIE_API_KEY=05d32f1de7e19db34d6a07855d2fe6ed
USE_KIE_IMAGE=true
KIE_API_BASE_URL=https://api.kie.ai

# System
NODE_ENV=production
```

**Security Note:** `SUPABASE_SERVICE_KEY` grants full database access - never expose to client!

### 3. Deploy to Vercel

```bash
# Add new files
git add api/generate-transformation.js
git add .vercel.env.example
git add VERCEL_DEPLOYMENT_FIX.md

# Commit changes
git commit -m "Fix: Add missing /api/generate-transformation serverless function

- Create api/generate-transformation.js with kie.ai integration
- Add Gemini 2.5 Flash fallback
- Include credit checking and usage tracking
- Add Vercel environment variables guide
- Resolves 405 Method Not Allowed error in production

Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>"

# Push to trigger Vercel deployment
git push origin main
```

### 4. Configure Vercel Environment Variables

1. Go to **Vercel Dashboard**
2. Select **face-ai-dev** project
3. Navigate to **Settings → Environment Variables**
4. Add each variable from `.vercel.env.example`:
   - Set environment: **Production**
   - Repeat for **Preview** if needed
5. Click **Save**
6. **Redeploy** project to apply variables

## Testing After Deployment

### Test Image Generation Flow:
1. Visit https://face-ai-dev.vercel.app
2. Upload photo and complete analysis
3. On results page, click **"Generate Preview"**
4. ✅ Should generate before/after image (not 405 error)

### Check Logs:
```bash
vercel logs --follow
```

Look for:
- `[TRANSFORMATION] Attempting generation via KIE` (if enabled)
- `[TRANSFORMATION] KIE generation succeeded` or fallback message
- `[TRANSFORMATION] Image generated successfully`

## Architecture

```
Frontend (Vercel)
    ↓
/api/generate-transformation.js (Serverless)
    ↓
┌─────────────────┐
│  Try: Kie.ai    │ → google/nano-banana-edit model
└─────────────────┘
         ↓ (if fails)
┌─────────────────┐
│ Fallback: Gemini│ → gemini-2.5-flash-image model
└─────────────────┘
         ↓
   Supabase DB (save result)
```

## Files Modified

- ✅ `api/generate-transformation.js` - **NEW** serverless function
- ✅ `.vercel.env.example` - Environment variables guide
- ✅ `VERCEL_DEPLOYMENT_FIX.md` - This documentation

## Previous Files (Already Updated)
- `shared/kie/kieImageClient.js` - Kie.ai integration
- `backend/server.js` - Express backend (local dev only)
- `backend/.env.example` - Local environment template

## Troubleshooting

### Still Getting 405 Error?
- Verify environment variables are set in Vercel
- Check deployment logs for missing dependencies
- Ensure redeploy occurred after adding env vars

### Kie.ai Not Working?
- Check `KIE_API_KEY` is set correctly
- Verify Supabase bucket `analysis-photos` is publicly readable
- Look for logs: `[TRANSFORMATION] KIE generation failed`

### Gemini Fallback Not Working?
- Verify `GEMINI_API_KEY` is valid
- Check Gemini API quota/billing status
- Review logs for API errors

## Next Steps
1. ✅ Deploy to production
2. ✅ Test image generation
3. 📊 Monitor usage & costs
4. 🔄 Optimize based on logs
