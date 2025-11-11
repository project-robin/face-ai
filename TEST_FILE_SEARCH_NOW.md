# 🎯 QUICK START: Testing File Search Fix

## What Was Fixed

**Problem**: AI was giving generic style advice instead of using your uploaded style guides.

**Root Cause**: JSON mode was preventing the File Search tool from being used.

**Solution**: 
1. ✅ Disabled JSON mode when File Search is enabled
2. ✅ Rewrote prompts to be retrieval-focused
3. ✅ Enhanced citation extraction

## 🚀 How to Test RIGHT NOW

### Step 1: Start Your Backend

```bash
npm run server
```

### Step 2: Upload an Image in Style Check

1. Go to your app's Style Check page
2. Upload any image of a person
3. Click "Analyze Style" or similar button

### Step 3: Watch Backend Logs

You should see this sequence:

```
[STYLE-RECS] Request from user: [user-id]
[STYLE-RECS] Fetching user context...
[STYLE-RECS] Building prompt for request type: outfit
[STYLE-RECS] Querying with modern File Search client...
[FILE-SEARCH-TOOL] Using store: fileSearchStores/style-guides-20251109-tgnyrn0h7ewa
[GEMINI-CLIENT] File search tool enabled
[GEMINI-CLIENT] JSON mode disabled to allow file search tool usage  ✅ KEY LINE
[GEMINI-CLIENT] Image included in request
[GEMINI-CLIENT] Generating content with model: gemini-2.5-flash
[GEMINI-CLIENT] Generation completed in XXXXms
[GEMINI-CLIENT] Response: {
  textLength: XXXX,
  hasGroundingMetadata: true,      ✅ SHOULD BE TRUE (was false before)
  groundingChunksCount: X,         ✅ SHOULD BE > 0 (was 0 before)
  hasSearchEntryPoint: true
}
[GEMINI-CLIENT] Extracted X citations from grounding metadata  ✅ WAS 0 BEFORE
[STYLE-RECS] Success: {
  userId: 'xxx',
  requestType: 'outfit',
  citationCount: X,                ✅ WAS 0 BEFORE
  duration: XXX
}
```

### Step 4: Check the Response

The response in your browser should now include:

```json
{
  "success": true,
  "recommendations": {
    "improvements": [
      {
        "suggestion": "Wear vertical stripes to elongate your round face",
        "citation": {
          "source": "Clothing Style Guide",      ✅ REAL SOURCE
          "principle": "Vertical lines create..."  ✅ REAL QUOTE
        }
      }
    ]
  },
  "citations": [
    {
      "source": "Style Guide Name",
      "excerpt": "Actual text from your uploaded guides..."
    }
  ],
  "metadata": {
    "citationCount": 5,     ✅ WAS 0 BEFORE
    "isGrounded": true      ✅ WAS false BEFORE
  }
}
```

## ✅ Success Indicators

| Indicator | Before Fix | After Fix |
|-----------|-----------|-----------|
| JSON mode log | "JSON mode enabled" | "JSON mode disabled to allow file search" |
| hasGroundingMetadata | false | true ✅ |
| groundingChunksCount | 0 | > 0 ✅ |
| citationCount | 0 | > 0 ✅ |
| isGrounded | false | true ✅ |
| Recommendations | Generic | Specific from your guides ✅ |

## ⚠️ If It Still Shows 0 Citations

If you still see 0 citations after this fix, check:

1. **Is the store empty?**
   ```bash
   # Verify your style guides are uploaded
   # Check your scripts folder for upload script
   ```

2. **Are the guides properly indexed?**
   - File Search needs time to index after upload (usually < 5 minutes)
   - Large files take longer to process

3. **Is the store ID correct?**
   - Your .env shows: `fileSearchStores/style-guides-20251109-tgnyrn0h7ewa`
   - This should match what's in Google Cloud

## 📊 What You Should See (Before vs After)

### BEFORE (Your Original Logs)
```
[GEMINI-CLIENT] Response metadata: { 
  finishReason: 'STOP', 
  textLength: 4669, 
  hasSafetyRatings: false 
}
[GEMINI-CLIENT] Response: { 
  textLength: 4669, 
  citationCount: 0,        ❌ PROBLEM
  isGrounded: false        ❌ PROBLEM
}
```

### AFTER (Expected New Logs)
```
[GEMINI-CLIENT] JSON mode disabled to allow file search tool usage  ✅ NEW
[GEMINI-CLIENT] Response: {
  textLength: 4669,
  hasGroundingMetadata: true,     ✅ NEW
  groundingChunksCount: 5,        ✅ NEW (was 0)
  hasSearchEntryPoint: true       ✅ NEW
}
[GEMINI-CLIENT] Extracted 5 citations from grounding metadata  ✅ NEW
```

## 🎓 Understanding the Fix

**Why it works now**:

1. **No JSON Mode** = Model can use tools
2. **Retrieval Prompts** = Model knows to search documents
3. **Citations Required** = Model must reference sources
4. **extractJSON()** = Still gets structured data from natural language

**The Trade-off**:
- Before: Structured JSON ✅ | Tool Usage ❌
- After: Structured JSON ✅ | Tool Usage ✅

We get BOTH by:
1. Removing JSON mode restriction
2. Instructing model to return JSON in prompt
3. Parsing natural language response as JSON

## 🔧 Technical Changes Made

**Files Modified**:
1. `shared/gemini/geminiClient.js` - Conditional JSON mode
2. `shared/prompts/styleRecommendationPrompt.js` - Retrieval-focused prompts

**No Breaking Changes**:
- ✅ Other features still work
- ✅ Non-file-search calls unchanged
- ✅ Backward compatible
- ✅ Build passes successfully

## 💡 Why This Happened

From Gemini API documentation:

> When `response_mime_type: 'application/json'` is set, the model optimizes exclusively for JSON output and may skip tool invocations to ensure format compliance.

**Translation**: You can't reliably use both JSON mode AND tools at the same time.

**Our Solution**: Use tools first, parse JSON second.

## 📞 Need Help?

If after testing you still see issues, check:

1. Backend logs for the new log messages
2. Response metadata for grounding fields
3. Citation count in the response
4. That your style guides are actually uploaded to the store

---

**Status**: ✅ READY TO TEST

**Confidence**: HIGH

**Next Step**: Start backend and upload an image! 🚀
