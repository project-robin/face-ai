# 🔍 Model Name Investigation - Root Cause Analysis

## 📊 Problem Summary

**Issue**: Despite setting `model = 'gemini-2.5-flash-image'` in our code, the Google GenAI SDK is calling `gemini-2.5-flash-preview-image` instead, resulting in quota exceeded errors.

**Error Message**:
```
Status: 429 (RESOURCE_EXHAUSTED)
Quota exceeded for model: gemini-2.5-flash-preview-image
```

---

## 🔬 Investigation Findings

### 1. **Official Google Documentation**

According to [Google AI Gemini Models Documentation](https://ai.google.dev/gemini-api/docs/models), **Gemini 2.5 Flash Image** has TWO versions:

| Version | Model Code | Status |
|---------|-----------|--------|
| **Stable** | `gemini-2.5-flash-image` | ✅ Current stable version |
| **Preview** | `gemini-2.5-flash-image-preview` | ⚠️ **Will be retired October 31, 2025** |

**Key Quote from Documentation**:
> "gemini-2.5-flash-image-preview models will be retired on October 31, 2025. Migrate any workflows to gemini-2.5-flash-image before that date to avoid service disruption."

### 2. **Current Code Analysis**

**File**: `shared/gemini/geminiImageClient.js` (Line 50)
```javascript
const model = 'gemini-2.5-flash-image';  // ✅ Correct model name
```

**File**: `shared/gemini/geminiImageClient.js` (Line 73)
```javascript
const response = await ai.models.generateContentStream({
  model,  // Passing 'gemini-2.5-flash-image'
  config,
  contents,
});
```

### 3. **Actual API Call**

**Network Request Analysis** (Chrome DevTools):
- **Request**: POST `http://localhost:3001/api/generate-transformation`
- **Status**: 500 (Internal Server Error)
- **Error**: Quota exceeded for `gemini-2.5-flash-preview-image`

**Conclusion**: The Google GenAI SDK (version 1.27.0) is internally converting `gemini-2.5-flash-image` to `gemini-2.5-flash-preview-image`.

---

## 🎯 Root Cause

### **SDK Model Name Aliasing**

The `@google/genai` SDK (v1.27.0) appears to have an internal alias or default behavior that maps:

```
'gemini-2.5-flash-image' → 'gemini-2.5-flash-preview-image'
```

This is likely because:
1. The SDK was released before the stable version was available
2. The SDK defaults to the preview version for image generation models
3. There's a version mismatch between the SDK and the latest API

---

## 💡 Potential Solutions

### **Solution 1: Update SDK Version** ⭐ RECOMMENDED

Check if there's a newer version of `@google/genai` that properly supports the stable model:

```bash
npm update @google/genai
```

### **Solution 2: Use Full Model Path**

Try using the full model path instead of the short name:

```javascript
const model = 'models/gemini-2.5-flash-image';
```

### **Solution 3: Explicitly Specify Stable Version**

Some SDKs support version suffixes:

```javascript
const model = 'gemini-2.5-flash-image-001';  // Stable version suffix
```

### **Solution 4: Use Different API Endpoint**

If the SDK continues to use the preview version, we might need to:
1. Use the REST API directly instead of the SDK
2. Wait for an SDK update
3. Contact Google support about the SDK behavior

---

## 🧪 Testing Plan

1. **Check SDK Version**:
   ```bash
   npm list @google/genai
   ```
   Current: `1.27.0`

2. **Try Full Model Path**:
   Update `geminiImageClient.js` line 50:
   ```javascript
   const model = 'models/gemini-2.5-flash-image';
   ```

3. **Monitor Network Requests**:
   Use Chrome DevTools to verify which model is actually being called

4. **Check SDK Source Code**:
   Inspect `node_modules/@google/genai/dist/` to see how model names are processed

---

## 📝 Next Steps

1. ✅ Update the model name to use full path: `models/gemini-2.5-flash-image`
2. ✅ Test the API call with Chrome DevTools
3. ✅ If still fails, check for SDK updates
4. ✅ If no SDK update available, consider using REST API directly
5. ✅ Document the workaround for future reference

---

## 🔗 References

- [Gemini Models Documentation](https://ai.google.dev/gemini-api/docs/models)
- [Gemini 2.5 Flash Image Blog Post](https://developers.googleblog.com/en/introducing-gemini-2-5-flash-image/)
- [Google GenAI SDK GitHub](https://github.com/googleapis/js-genai)
- [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing)

---

**Status**: 🔄 IN PROGRESS  
**Priority**: 🔴 HIGH  
**Impact**: Image generation feature completely broken due to quota exhaustion on deprecated model

