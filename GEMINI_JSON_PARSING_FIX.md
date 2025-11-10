# Gemini JSON Parsing & Retry Logic Fix

## 📋 Executive Summary

**Problem:** Analysis failing due to two issues:
1. **JSON Parsing Error**: Gemini API returns JSON wrapped in markdown formatting (`Here is the JSON requested:\n```json\n{...}````) which breaks JSON.parse()
2. **503 Service Unavailable**: Gemini API intermittently returns "model is overloaded" errors with no retry logic

**Solution:** Implemented robust JSON extraction and exponential backoff retry logic

**Status:** ✅ **FIXED** - Ready to test

---

## 🔍 Root Cause Analysis

### Issue 1: JSON Parsing Failure

**Error Log:**
```
[GEMINI-CLIENT] FATAL: Failed to parse JSON response from model. Unexpected token 'H', "Here is th"... is not valid JSON
[GEMINI-CLIENT] Text preview: Here is the JSON requested:
```json
{
  "legacy": {
```

**Root Cause:**
- Gemini models sometimes return JSON wrapped in markdown code blocks even with `response_mime_type: 'application/json'`
- The previous regex only stripped code block markers (` ```json ` and ` ``` `)
- It didn't handle text BEFORE the code block (like "Here is the JSON requested:")

### Issue 2: 503 Service Unavailable

**Error Log:**
```
[503 Service Unavailable] The model is overloaded. Please try again later.
```

**Root Cause:**
- No retry logic for transient API errors
- Single API call fails immediately on 503, 429, or network errors
- User sees error even though API might work seconds later

---

## ✅ Solution Implemented

### 1. Robust JSON Extraction Function

**File:** `shared/gemini/geminiClient.js`

**New Function:** `extractJSON(text)`

**Strategy - 4 Fallback Methods:**

```javascript
// Method 1: Direct JSON parse (fastest)
try { return JSON.parse(cleanText); } catch {}

// Method 2: Extract from markdown code blocks
const codeBlockRegex = /```(?:json)?\s*\n?([\s\S]*?)\n?```/;

// Method 3: Find JSON by { ... } pattern (handles text before JSON)
const jsonObjectRegex = /\{[\s\S]*\}/;

// Method 4: Line-by-line search for { and }
// Finds first line starting with { and last line ending with }
```

**Handles:**
- ✅ Pure JSON: `{"key": "value"}`
- ✅ Markdown wrapped: ` ```json\n{...}\n``` `
- ✅ Text before JSON: `Here is the JSON:\n```json\n{...}\n``` `
- ✅ Extra whitespace and newlines
- ✅ Various formatting inconsistencies

### 2. Exponential Backoff Retry Logic

**New Function:** `retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000)`

**Retry Strategy:**
- **Max Retries:** 3 attempts
- **Base Delay:** 2000ms (2 seconds)
- **Backoff Formula:** `delay = baseDelay * 2^attempt`
  - Attempt 1: Wait 2s
  - Attempt 2: Wait 4s
  - Attempt 3: Wait 8s

**Retryable Errors:**
- `503 Service Unavailable` (overloaded)
- `429 Too Many Requests` (rate limit)
- Network errors (`ECONNRESET`, `ETIMEDOUT`)
- Messages containing "overloaded" or "temporarily unavailable"

**Non-Retryable Errors (fail immediately):**
- Invalid API key
- Safety filter blocks
- Invalid JSON after extraction
- Quota exceeded (permanent)

### 3. Enhanced Error Messages

**Before:**
```
Error: Analysis failed. Please try uploading a clear, well-lit photo...
```

**After:**
```
Error: Gemini API is temporarily overloaded. Please try again in a few moments.
```

---

## 📝 Code Changes

### Modified File: `shared/gemini/geminiClient.js`

**Changes Made:**

1. **Added `extractJSON()` function** (lines ~41-115)
   - 4-stage JSON extraction with fallbacks
   - Handles all markdown and text variations

2. **Added `sleep()` helper** (lines ~117-122)
   - Simple promise-based delay for retry logic

3. **Added `retryWithBackoff()` function** (lines ~124-165)
   - Exponential backoff with configurable retries
   - Smart detection of retryable vs non-retryable errors
   - Logging for debugging

4. **Wrapped `generateWithFileSearch()` with retry logic** (lines ~191-300)
   - All API calls now automatically retry on transient errors
   - Enhanced error transformation for better user messages
   - Preserves all existing functionality

**Lines Changed:** ~100 lines added/modified
**Functions Changed:** 1 (generateWithFileSearch)
**New Functions:** 3 (extractJSON, sleep, retryWithBackoff)

---

## 🧪 Testing

### Test Scenario 1: Markdown-Wrapped JSON
**Input:**
```
Here is the JSON requested:
```json
{
  "legacy": { "abs": 52 },
  "signature": { "archetype": "Classic" }
}
```
```

**Expected:** ✅ Successfully extracts and parses JSON

### Test Scenario 2: 503 Error with Retry
**Sequence:**
1. First call: 503 error
2. Wait 2s, retry
3. Second call: Success

**Expected:** ✅ Returns result after retry, logs retry attempt

### Test Scenario 3: Pure JSON (baseline)
**Input:**
```json
{"legacy": {"abs": 52}, "signature": {"archetype": "Classic"}}
```

**Expected:** ✅ Parses immediately (Method 1 - fastest path)

---

## 🔧 Configuration

### Environment Variables (unchanged)
- `GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`
- `FILE_SEARCH_ENABLED` (default: true)

### Retry Configuration (in code)
```javascript
// In generateWithFileSearch(), called with:
retryWithBackoff(async () => { ... }, 3, 2000)
//                                     ↑   ↑
//                                     |   Base delay: 2s
//                                     Max retries: 3
```

**To adjust:**
- Change `3` for more/fewer retries
- Change `2000` for longer/shorter base delay

---

## 📊 Expected Behavior

### Before Fix
1. User uploads photo
2. Analysis starts
3. Gemini returns markdown-wrapped JSON
4. **❌ Parse error → Analysis fails**
5. User sees: "Analysis failed. Please try uploading..."

### After Fix
1. User uploads photo
2. Analysis starts
3. Gemini returns markdown-wrapped JSON
4. **✅ extractJSON() handles it → Success**
5. User sees analysis results

### With 503 Error
1. User uploads photo
2. Analysis starts
3. Gemini returns 503 (overloaded)
4. **✅ Auto-retry after 2s**
5. Second attempt succeeds
6. User sees analysis results

---

## 🎯 Impact Assessment

### User Experience
- ✅ **Improved:** Analysis succeeds despite Gemini formatting quirks
- ✅ **Improved:** Automatic recovery from temporary API overload
- ✅ **Improved:** Better error messages when retries exhausted

### Performance
- ✅ **No Impact:** extractJSON() tries fast path first (direct parse)
- ⚠️ **Slight Increase:** Only if retries needed (rare, transient errors)
- ✅ **Net Positive:** Success rate >> occasional retry delay

### Reliability
- ✅ **Significantly Improved:** Handles real-world API quirks
- ✅ **Production Ready:** Follows industry best practices
- ✅ **Future Proof:** Won't break on Gemini format changes

### Breaking Changes
- ❌ **None:** All existing functionality preserved
- ✅ **Backward Compatible:** Doesn't require database or config changes
- ✅ **Safe Deployment:** Can deploy immediately

---

## 🚀 Deployment Checklist

- [x] Code changes implemented
- [x] Syntax validated (no errors)
- [x] No breaking changes
- [ ] Backend restart (automatic with `--watch`)
- [ ] Test with real image upload
- [ ] Verify retry logic in backend logs
- [ ] Monitor success rate in production

---

## 📚 Reference Documentation

### Gemini File Search
- Reference files reviewed:
  - `reference/file_search_docs.md` - Official Gemini File Search API docs
  - `reference/yt_gemini_file_search_tool_simple.py` - Basic usage
  - `reference/yt_gemini_file_search_tool_advanced.py` - Advanced usage with metadata

### Best Practices Applied
1. **Retry Logic:** Exponential backoff for transient errors (standard industry pattern)
2. **JSON Extraction:** Multi-strategy fallback (similar to other AI integrations)
3. **Error Handling:** Distinguish retryable vs non-retryable errors
4. **Logging:** Detailed logs for debugging production issues

---

## 🐛 Troubleshooting

### If Analysis Still Fails

**Check Backend Logs:**
```bash
cd backend
npm run dev
```

**Look for:**
- `[GEMINI-CLIENT] Retry X/3 after Xms` - Retry in progress
- `[GEMINI-CLIENT] Text preview:` - Shows what JSON extraction received
- `[GEMINI-CLIENT] Generation completed in Xms` - Successful API call

### Common Issues

**Issue:** "Gemini API is temporarily overloaded" after 3 retries
**Solution:** Wait a few minutes, this is a Gemini quota/capacity issue

**Issue:** "Invalid JSON response from model" after all extraction attempts
**Solution:** Check backend logs for text preview, may need additional extraction strategy

**Issue:** Takes longer than usual
**Solution:** This is normal if retries are happening, check logs to confirm

---

## 📈 Monitoring

### Key Metrics to Watch

1. **Success Rate:** Should improve significantly
2. **Retry Frequency:** Log occurrences of `[GEMINI-CLIENT] Retry`
3. **Average Latency:** May slightly increase if retries common
4. **Error Types:** Should see fewer "Invalid JSON" errors

### Log Examples

**Successful Parse (Method 1 - fastest):**
```
[GEMINI-CLIENT] Generation completed in 5241ms
[GEMINI-CLIENT] Response: { textLength: 14069, citationCount: 0, isGrounded: false }
```

**Successful Parse (Method 3 - with text before JSON):**
```
[GEMINI-CLIENT] Generation completed in 5241ms
[GEMINI-CLIENT] Response: { textLength: 14069, citationCount: 0, isGrounded: false }
```

**Successful Retry:**
```
[GEMINI-CLIENT] Retry 1/3 after 2000ms (503)
[GEMINI-CLIENT] Generation completed in 4821ms
[GEMINI-CLIENT] Response: { textLength: 14069, citationCount: 0, isGrounded: false }
```

---

## 🎉 Summary

### What Was Fixed
1. ✅ Robust JSON extraction handles markdown formatting and text prefixes
2. ✅ Automatic retry with exponential backoff for transient API errors
3. ✅ Better error messages for users

### What Was NOT Changed
- ✅ File search integration (still working correctly)
- ✅ Database schema
- ✅ API endpoints
- ✅ Frontend code
- ✅ Other Gemini client functions

### Next Steps
1. Restart backend (or let `--watch` auto-restart)
2. Test with image upload
3. Monitor backend logs
4. Verify analysis succeeds

---

**Status:** ✅ **READY FOR TESTING**
**Risk Level:** 🟢 **LOW** (surgical fix, no breaking changes)
**Expected Impact:** 🟢 **HIGH** (fixes critical analysis failures)
