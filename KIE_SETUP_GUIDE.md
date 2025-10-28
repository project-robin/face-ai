# KIE.AI Image Transformation Setup Guide

## Overview
This guide explains how to configure your application to use **KIE.AI** for image transformations instead of Google Gemini.

## Current Configuration

### KIE.AI API Details
- **API Key**: `05d32f1de7e19db34d6a07855d2fe6ed`
- **Base URL**: `https://api.kie.ai`
- **Model**: `google/nano-banana-edit`

## Vercel Environment Variables Setup

### Step 1: Access Vercel Dashboard
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project: **face-ai-dev**
3. Navigate to **Settings** → **Environment Variables**

### Step 2: Add Required Variables

Add these environment variables for **Production** environment:

#### Required for KIE.AI
```bash
KIE_API_KEY=05d32f1de7e19db34d6a07855d2fe6ed
USE_KIE_IMAGE=true
KIE_API_BASE_URL=https://api.kie.ai
```

#### Required for Database
```bash
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_key_here
```

#### Optional - Gemini Fallback
```bash
# Only needed if you want fallback to Gemini when KIE fails
GEMINI_API_KEY=your_gemini_api_key_here
# OR
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
```

### Step 3: Configure Each Variable

For each variable:
1. Click **Add New**
2. Enter **Name** (e.g., `KIE_API_KEY`)
3. Enter **Value** (e.g., `05d32f1de7e19db34d6a07855d2fe6ed`)
4. Select **Environment**: 
   - ✅ Production
   - ✅ Preview (optional)
   - ✅ Development (optional)
5. Click **Save**

### Step 4: Redeploy

After adding all variables:
1. Go to **Deployments** tab
2. Click **⋯** (three dots) on latest deployment
3. Click **Redeploy**
4. Wait for deployment to complete

## How It Works

### Priority System
The application uses this priority:

1. **KIE.AI First** (if `USE_KIE_IMAGE=true` or `KIE_API_KEY` exists)
   - Attempts image generation via KIE.AI
   - Uses `google/nano-banana-edit` model
   
2. **Gemini Fallback** (if KIE fails AND `GEMINI_API_KEY` exists)
   - Falls back to Gemini 2.5 Flash Image
   - Only if fallback is available

3. **Error** (if both fail or no API keys configured)
   - Returns clear error message

### KIE-Only Mode (Recommended for You)

To use **ONLY KIE.AI** without Gemini fallback:

**Set these variables:**
```bash
KIE_API_KEY=05d32f1de7e19db34d6a07855d2fe6ed
USE_KIE_IMAGE=true
KIE_API_BASE_URL=https://api.kie.ai
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_key_here
```

**Do NOT set:**
- `GEMINI_API_KEY`
- `GOOGLE_GENERATIVE_AI_API_KEY`

This ensures:
- ✅ Only KIE.AI is used
- ✅ Clear error if KIE fails (no silent fallback)
- ✅ No Gemini API costs

## Verification

### Check Logs
After deployment, test the transformation feature and check logs:

1. Go to **Vercel Dashboard** → **Deployments**
2. Click on latest deployment
3. Go to **Functions** tab
4. Click on `/api/generate-transformation`
5. View **Logs**

### Expected Log Output (KIE Success)
```
[TRANSFORMATION] Environment validated: {
  hasKieKey: true,
  kieEnabled: true,
  hasGeminiKey: false,
  hasSupabase: true
}
[TRANSFORMATION] Attempting generation via KIE google/nano-banana-edit
[KIE] Starting image transformation...
[KIE] Task created: task_xxxxx
[KIE] Polling for results...
[KIE] Task completed successfully
[TRANSFORMATION] KIE generation succeeded {
  taskId: 'task_xxxxx',
  resultUrl: 'https://...'
}
```

### Expected Log Output (Missing Config)
```
[TRANSFORMATION] Missing both KIE_API_KEY and GEMINI_API_KEY
```

## Troubleshooting

### Error: "Missing KIE API key"
**Solution**: Add `KIE_API_KEY` to Vercel environment variables

### Error: "Missing database credentials"
**Solution**: Add `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`

### Error: "KIE generation failed and no fallback available"
**Causes**:
1. KIE API is down
2. Invalid KIE API key
3. Network timeout
4. Image too large

**Solutions**:
1. Check KIE API status
2. Verify API key is correct
3. Add Gemini as fallback (optional)
4. Reduce image size

### KIE Task Timeout
**Default timeout**: 180 seconds (3 minutes)

**To adjust**:
```bash
KIE_POLL_TIMEOUT_MS=300000  # 5 minutes
```

### KIE Polling Interval
**Default**: 5 seconds

**To adjust**:
```bash
KIE_POLL_INTERVAL_MS=3000  # 3 seconds
```

## Testing

### Test in Browser
1. Go to your deployed app
2. Upload an image
3. Click "Generate Preview"
4. Check browser console for logs
5. Verify transformation completes

### Test API Directly
```bash
curl -X POST https://face-ai-dev.vercel.app/api/generate-transformation \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "imageData": "base64_image_data",
    "mimeType": "image/jpeg",
    "analysisResults": {...}
  }'
```

## Cost Comparison

### KIE.AI
- **Model**: google/nano-banana-edit
- **Cost**: Check KIE.AI pricing
- **Speed**: ~10-20 seconds per image

### Gemini (Fallback)
- **Model**: gemini-2.5-flash-image
- **Cost**: Google AI pricing
- **Speed**: ~5-10 seconds per image

## Next Steps

1. ✅ Add environment variables to Vercel
2. ✅ Redeploy application
3. ✅ Test transformation feature
4. ✅ Monitor logs for errors
5. ✅ Adjust timeout if needed

## Support

If you encounter issues:
1. Check Vercel function logs
2. Verify all environment variables are set
3. Test with a small image first
4. Check KIE.AI API status

## Summary

**Minimum Required Variables for KIE-Only Mode:**
```bash
KIE_API_KEY=05d32f1de7e19db34d6a07855d2fe6ed
USE_KIE_IMAGE=true
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_actual_service_key_here
```

**That's it!** Your app will now use KIE.AI exclusively for image transformations.

