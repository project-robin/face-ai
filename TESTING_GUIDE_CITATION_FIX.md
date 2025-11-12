# Testing Guide: Citation Fix Verification

**Purpose:** Verify that the citation mismatch bug is fixed  
**Time Required:** 10-15 minutes  
**Prerequisites:** Backend running, authenticated user

---

## Quick Test Checklist

### ✅ Test 1: Hairstyle Request (Should Only Cite Hairstyle Guide)

1. **Upload a photo** focusing on hair/face
2. **Request type:** `hairstyle`
3. **Expected citations:** "Hairstyle Guide" or "Color Theory Guide" ONLY
4. **Should NOT see:** "Clothing Style Guide" or "Accessory Guide"

### ✅ Test 2: Outfit Request (Should Only Cite Clothing Guide)

1. **Upload a full-body photo** showing outfit
2. **Request type:** `outfit`
3. **Expected citations:** "Clothing Style Guide" or "Color Theory Guide" ONLY
4. **Should NOT see:** "Hairstyle Guide"

### ✅ Test 3: Overall Request (Should Keep Citations Category-Specific)

1. **Upload a full-body photo**
2. **Request type:** `overall`
3. **For hairstyle suggestions:** Should cite "Hairstyle Guide"
4. **For clothing suggestions:** Should cite "Clothing Style Guide"
5. **NO mixing:** Hairstyle guide should never be cited for clothing advice

---

## Detailed Test Instructions

### Using curl (Terminal)

First, get your auth token:

```bash
# In your browser console (while logged in):
localStorage.getItem('sb-LOCAL_PROJECT_ID-auth-token')
```

Then test the API:

```bash
# Test 1: Hairstyle request
curl -X POST http://localhost:3001/api/style-recommendations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "imageData": "YOUR_BASE64_IMAGE",
    "mimeType": "image/jpeg",
    "requestType": "hairstyle"
  }' | jq '.recommendations.improvements[] | {category, suggestion, citation: .citation.source, validated: .citationValidated}'
```

**Expected output:**
```json
{
  "category": "hair",
  "suggestion": "Try layered cut for oval face",
  "citation": "Hairstyle Guide",
  "validated": true
}
```

### Using the Frontend

1. **Start the app:**
```bash
npm run dev
```

2. **Navigate to Style Check page**

3. **Upload test images:**
   - Hairstyle photo (close-up of face/hair)
   - Outfit photo (full-body showing clothes)

4. **Check the results:**
   - Look at each suggestion
   - Verify the citation source matches the category
   - Look for the "Based on: [Guide Name]" text

---

## What to Check in Backend Logs

### Success Indicators ✅

When you upload an image, watch the backend terminal for these logs:

```
[GEMINI-CLIENT] Extracted 25 citations with categories:
  [
    { source: 'Hairstyle Guide', category: 'hairstyle' },
    { source: 'Clothing Style Guide', category: 'clothing' },
    { source: 'Color Theory Guide', category: 'color' }
  ]
```

```
[STYLE-RECS] Validating citation-recommendation matches...

[STYLE-RECS] Citation validation complete: {
  totalRecommendations: 3,
  validated: 3,
  mismatched: 0
}
```

```
[STYLE-RECS] Success: {
  userId: '...',
  requestType: 'outfit',
  citationCount: 25,
  duration: 3500
}
```

### Warning Signs ⚠️

**Bad:**
```
[STYLE-RECS] Citation mismatch for clothing recommendation: assigned Hairstyle Guide
```

This means the validation caught a mismatch, but it's better than silently showing wrong citations!

**Very Bad:**
```
[GEMINI-CLIENT] Extracted 25 citations from grounding metadata
```
(No "with categories" = old code is still running)

---

## Expected API Response Structure

### Successful Response

```json
{
  "success": true,
  "requestType": "outfit",
  "recommendations": {
    "overall_assessment": "Your outfit shows good coordination...",
    "improvements": [
      {
        "category": "clothing",
        "current": "Blue jeans with white t-shirt",
        "suggestion": "Add a structured blazer to elevate the look",
        "reason": "Blazers add vertical lines that complement your body type",
        "priority": "high",
        "citation": {
          "source": "Clothing Style Guide",
          "category": "clothing",
          "excerpt": "Structured blazers create...",
          "relevanceScore": 0.95,
          "rawTitle": "Clothing Style Guide - Body Types & Fashion"
        },
        "citationValidated": true
      }
    ]
  },
  "citations": [
    {
      "index": 1,
      "source": "Clothing Style Guide",
      "category": "clothing",
      "excerpt": "For your body type...",
      "relevanceScore": 0.95
    }
  ],
  "sources": [
    {
      "guide": "Clothing Style Guide",
      "category": "clothing",
      "excerpt": "For your body type...",
      "relevance": 0.95
    }
  ],
  "metadata": {
    "model": "gemini-2.5-flash",
    "queryTime": 3500,
    "citationCount": 25,
    "isGrounded": true,
    "hasUserContext": true,
    "citationValidationRate": 1.0
  }
}
```

### Key Fields to Verify

✅ `recommendations.improvements[].citation.source` - Should be specific ("Hairstyle Guide" not "Style Guide")  
✅ `recommendations.improvements[].citation.category` - Should match the recommendation category  
✅ `recommendations.improvements[].citationValidated` - Should be `true`  
✅ `metadata.citationValidationRate` - Should be close to 1.0 (100%)

---

## Common Issues & Solutions

### Issue: Generic "Style Guide" citations

**Symptom:**
```json
{ "source": "Style Guide", "category": "general" }
```

**Cause:** PDF files don't have clear titles in metadata  
**Solution:** Re-upload PDFs with better `displayName` in upload script

### Issue: All citations show category "general"

**Symptom:** Every citation has `category: "general"`  
**Cause:** Content doesn't match detection patterns  
**Solution:** Check `detectCategory()` regex patterns in `geminiClient.js`

### Issue: citationValidated is always false

**Symptom:** `citationValidated: false` for all recommendations  
**Cause:** Category mapping doesn't match (e.g., rec uses "hair" but citation uses "hairstyle")  
**Solution:** Check category mapping in `api/style-recommendations.js`

---

## Manual Verification Steps

1. **Check citation categories are detected:**
```bash
# In backend logs after an analysis:
grep "Extracted.*citations with categories" backend.log
```

2. **Check validation rate:**
```bash
# Should see:
# [STYLE-RECS] Citation validation complete: { validated: X, mismatched: 0 }
```

3. **Check API response:**
```bash
# Save response to file:
curl -X POST ... > response.json
jq '.metadata.citationValidationRate' response.json
# Should output: 1.0 or close to it
```

---

## Success Criteria

### ✅ Phase 1 Complete When:

1. **Backend logs show:**
   - Citations extracted "with categories"
   - Validation rate > 95%
   - No mismatch warnings

2. **API responses include:**
   - Specific guide names (not generic "Style Guide")
   - Category field in citations
   - citationValidated: true for most recommendations
   - citationValidationRate close to 1.0

3. **User-facing results show:**
   - Hairstyle recommendations cite "Hairstyle Guide"
   - Clothing recommendations cite "Clothing Style Guide"
   - No obvious mismatches visible

---

## Next: Phase 2 Testing (UI/UX)

Once backend is verified, test the new UI:

1. **Category cards appear** with correct icons
2. **Recommendations grouped** by category
3. **Citations shown inline** with source name
4. **Expandable sections** work smoothly
5. **Animations are smooth** (60fps)
6. **Mobile responsive** (test on phone)

---

## Quick Debug Commands

```bash
# Watch backend logs in real-time
cd backend
npm run dev | grep "STYLE-RECS\|GEMINI-CLIENT"

# Check if new code is running
cd backend
grep "with categories" node_modules/../shared/gemini/geminiClient.js
# Should find the new log message

# Test file search configuration
node -e "const { isFileSearchEnabled } = require('./shared/tools/fileSearchTool.js'); console.log('File search enabled:', isFileSearchEnabled());"
```

---

## Need Help?

If tests fail:

1. Check backend is using updated code (restart server)
2. Verify environment variables are set (STYLE_GUIDES_STORE_NAME)
3. Check API token is valid (refresh browser)
4. Review backend logs for error messages
5. Verify PDFs were uploaded successfully

**Still stuck?** See `STYLE_CHECK_CITATION_FIX_AND_REDESIGN.md` for troubleshooting.
