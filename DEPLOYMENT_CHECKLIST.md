# 🚀 Deployment Checklist - Image Transformation Fix

## ✅ Pre-Deployment (Completed)

- [x] Create `api/generate-transformation.js` serverless function
- [x] Add kie.ai integration with Gemini fallback
- [x] Test locally with backend server
- [x] Commit changes to git
- [x] Create deployment documentation

## 📋 Vercel Deployment Steps

### Step 1: Push to GitHub
```bash
git push origin main
```

### Step 2: Configure Environment Variables

Go to **Vercel Dashboard → face-ai-dev → Settings → Environment Variables**

Add these variables (mark as **Production**):

#### Required Variables
| Variable Name | Value | Notes |
|--------------|-------|-------|
| `GEMINI_API_KEY` | Your Gemini API key | Get from Google AI Studio |
| `SUPABASE_URL` | `https://fuwcmmneoojvjdluuabm.supabase.co` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Your service role key | ⚠️ KEEP SECRET! Full DB access |

#### Optional - Kie.ai Integration
| Variable Name | Value | Notes |
|--------------|-------|-------|
| `KIE_API_KEY` | `05d32f1de7e19db34d6a07855d2fe6ed` | Your kie.ai API key |
| `USE_KIE_IMAGE` | `true` | Enable kie.ai integration |
| `KIE_API_BASE_URL` | `https://api.kie.ai` | Kie.ai API endpoint |

#### System Variables
| Variable Name | Value | Notes |
|--------------|-------|-------|
| `NODE_ENV` | `production` | Set environment |

### Step 3: Verify Deployment

1. **Wait for Vercel deployment** (auto-triggered by push)
2. **Check deployment logs** in Vercel dashboard
3. **Visit**: https://face-ai-dev.vercel.app

### Step 4: Test End-to-End

#### Test Flow:
```
1. Sign in at https://face-ai-dev.vercel.app
2. Navigate to "Analyze" section
3. Upload test image (use testt.jpg from repo)
4. Complete analysis
5. On results page, click "Generate Preview"
6. ✅ Should see loading state, then before/after image
7. ❌ Should NOT see "Failed to generate transformation" alert
```

#### Monitor Logs:
```bash
vercel logs face-ai-dev --follow
```

Look for:
- `[TRANSFORMATION] Attempting generation via KIE` (if enabled)
- `[TRANSFORMATION] KIE generation succeeded` ✅
- OR `[TRANSFORMATION] KIE generation failed, falling back` (acceptable)
- `[TRANSFORMATION] Image generated successfully` ✅

### Step 5: Verify Database

Check Supabase → `transformation_images` table:
- New row with `user_id`, `generated_image`
- `model_version` shows `kie.ai-google/nano-banana-edit` or `gemini-2.5-flash-image`

## 🧪 Testing Scenarios

### Scenario 1: Kie.ai Success
- Expected: Image generated via kie.ai
- Log: `[TRANSFORMATION] KIE generation succeeded`
- Model: `kie.ai-google/nano-banana-edit`

### Scenario 2: Kie.ai Fail → Gemini Fallback
- Expected: Falls back to Gemini after kie.ai error
- Log: `[TRANSFORMATION] KIE generation failed, falling back to Gemini`
- Model: `gemini-2.5-flash-image`

### Scenario 3: No Credits
- Expected: 429 error "Daily transformation limit reached"
- User sees: "Upgrade to Premium for more credits"

### Scenario 4: Invalid Analysis Data
- Expected: 400 error "Invalid analysis data"
- User sees: Error message about incomplete analysis

## 🐛 Troubleshooting

### Issue: Still getting 405 error
**Causes:**
- Environment variables not set in Vercel
- Deployment didn't pick up new file

**Fix:**
1. Verify env vars in Vercel dashboard
2. Trigger manual redeploy: Vercel → Deployments → Redeploy

### Issue: "Failed to generate transformation"
**Check:**
1. Vercel logs for actual error
2. `GEMINI_API_KEY` is valid
3. Supabase credentials are correct
4. User has remaining credits

### Issue: Kie.ai always fails
**Check:**
1. `KIE_API_KEY` is set correctly
2. Supabase `analysis-photos` bucket exists
3. Bucket policy allows public read access
4. Logs show kie.ai API response

**Test Bucket Access:**
```bash
# Should be publicly accessible
curl https://fuwcmmneoojvjdluuabm.supabase.co/storage/v1/object/public/analysis-photos/test.jpg
```

## 📊 Success Metrics

After deployment, verify:
- [ ] No 405 errors in Vercel logs
- [ ] Transformation requests complete successfully
- [ ] Images saved to `transformation_images` table
- [ ] User credits decrement properly
- [ ] Both kie.ai and Gemini fallback work
- [ ] Frontend displays generated images

## 🔒 Security Checklist

- [ ] `SUPABASE_SERVICE_KEY` not exposed to client
- [ ] `GEMINI_API_KEY` not in frontend code
- [ ] `KIE_API_KEY` only in server environment
- [ ] CORS headers properly configured
- [ ] User authentication enforced
- [ ] Rate limiting applied (if needed)

## 📝 Post-Deployment

### Monitor First 24 Hours:
- Image generation success rate
- Kie.ai vs Gemini usage ratio
- Average generation time
- Error rates and types
- API costs (Gemini + Kie.ai)

### Optimize Based on Data:
- If kie.ai fails frequently → investigate API issues
- If Gemini costs high → tune kie.ai integration
- If generation slow → optimize image processing
- If many 429 errors → adjust rate limits

## 🆘 Rollback Plan

If deployment breaks production:

```bash
# Revert to previous version
git revert HEAD
git push origin main

# Or in Vercel Dashboard:
# Deployments → Find previous working deployment → Promote to Production
```

## ✨ Success!

When all checks pass:
1. Mark this checklist complete
2. Monitor for 24 hours
3. Update documentation with any lessons learned
4. Consider adding automated tests for this endpoint

---

**Deployment Date:** _[Fill in after deployment]_  
**Deployed By:** _[Your name]_  
**Status:** _[ ] Success | [ ] Needs Attention_
