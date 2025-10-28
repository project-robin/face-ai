# AI SDK Architecture - Vercel AI SDK Integration

**Status:** ✅ **ROBUST & PRODUCTION-READY**

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                   FRONTEND (React)                          │
│  src/services/geminiService.ts → Calls API endpoints        │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTPS
                     ▼
┌─────────────────────────────────────────────────────────────┐
│               API LAYER (Vercel Functions)                  │
│  • api/analyze.js → Analysis with vision                    │
│  • api/generate-transformation.js → Image generation        │
│  • api/check-quality.js → Quality validation                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│          AI CLIENT LAYER (shared/gemini/)                   │
│                                                              │
│  ┌──────────────────────────────────────────────┐          │
│  │  geminiClientSDK.js (MAIN ENTRY POINT)       │          │
│  │  ────────────────────────────────────────────│          │
│  │  • Uses Vercel AI SDK (@ai-sdk/google)       │          │
│  │  • Zod schema validation                     │          │
│  │  • Type-safe structured output               │          │
│  │                                               │          │
│  │  TEXT/STRUCTURED OPERATIONS:                 │          │
│  │  ├─ callGeminiAnalysisSDK()      ✓ SDK      │          │
│  │  ├─ callGeminiQualityCheckSDK()  ✓ SDK      │          │
│  │  ├─ callGeminiAgingForecastSDK() ✓ SDK      │          │
│  │  ├─ callGeminiHabitImpactSDK()   ✓ SDK      │          │
│  │  └─ callGeminiModerationSDK()    ✓ SDK      │          │
│  │                                               │          │
│  │  IMAGE OPERATIONS:                           │          │
│  │  └─ callGeminiTransformationSDK()           │          │
│  │      └─ Delegates to REST API ───────────────┼──────┐  │
│  └──────────────────────────────────────────────┘      │  │
│                                                          │  │
│  ┌──────────────────────────────────────────────┐      │  │
│  │  geminiImageClientREST.js                    │ ◄────┘  │
│  │  ────────────────────────────────────────────│          │
│  │  • Direct REST API calls                     │          │
│  │  • Bypasses SDK image generation bug         │          │
│  │  • Supports Vertex AI OAuth2                 │          │
│  │                                               │          │
│  │  └─ generateImageTransformation()   ✓ REST   │          │
│  └──────────────────────────────────────────────┘          │
│                                                              │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                 GOOGLE GEMINI API                           │
│  • gemini-2.5-flash (Text/Vision/Structured)                │
│  • gemini-2.5-flash-image (Image Generation via REST)       │
└─────────────────────────────────────────────────────────────┘
```

---

## File Structure

```
shared/
├── gemini/
│   ├── geminiClientSDK.js         ✓ PRIMARY (Vercel AI SDK wrapper)
│   └── geminiImageClientREST.js   ✓ SECONDARY (REST API for images)
├── schemas/
│   └── analysisSchemas.js         ✓ Zod schemas for validation
└── auth/
    └── vertexAIAuth.js            ✓ OAuth2 for Vertex AI (optional)
```

**DELETED:**
- ~~geminiImageClient.js~~ (Old buggy SDK implementation - removed)

---

## Why Vercel AI SDK?

### ✅ Benefits

1. **Type Safety**: Automatic TypeScript types from Zod schemas
2. **Structured Output**: `generateObject()` returns validated JSON
3. **Error Handling**: Built-in retry logic and error messages
4. **Streaming Support**: `generateText()` supports streaming responses
5. **Multi-Provider**: Easy to switch between OpenAI, Anthropic, Google
6. **Zero Parsing**: Direct JSON object output (no manual parsing)

### ⚠️ Known Limitation

**Image Generation Bug**: The underlying `@google/genai` SDK converts model names:
- Input: `gemini-2.5-flash-image`
- Converted to: `gemini-2.5-flash-image-preview` (causes quota errors)

**Solution**: Use REST API directly for image generation (bypasses SDK bug)

---

## Implementation Details

### 1. Analysis Endpoint (api/analyze.js)

```javascript
import { callGeminiAnalysisSDK } from '../shared/gemini/geminiClientSDK.js';

const result = await callGeminiAnalysisSDK({
  prompt: personalizedPrompt,
  imageData,
  mimeType
});
// Returns validated AnalysisResult matching Zod schema
```

**Uses:**
- Vercel AI SDK ✓
- `generateObject()` with `AnalysisResultSchema`
- Model: `gemini-2.5-flash`

---

### 2. Transformation Endpoint (api/generate-transformation.js)

```javascript
import { callGeminiTransformationSDK } from '../shared/gemini/geminiClientSDK.js';

const result = await callGeminiTransformationSDK({
  prompt: transformationPrompt,
  imageData,
  mimeType
});
// Returns { imageData, mimeType, fileExtension }
```

**Uses:**
- REST API ✓ (via `geminiImageClientREST.js`)
- Direct HTTPS calls to Gemini API
- Model: `gemini-2.5-flash-image`

---

### 3. Quality Check Endpoint (api/check-quality.js)

```javascript
import { callGeminiQualityCheckSDK } from '../shared/gemini/geminiClientSDK.js';

const result = await callGeminiQualityCheckSDK({
  prompt: qualityPrompt,
  imageData,
  mimeType
});
// Returns validated QualityCheckResult
```

**Uses:**
- Vercel AI SDK ✓
- `generateObject()` with `QualityCheckResultSchema`
- Model: `gemini-2.5-flash`

---

## Zod Schema Validation

### Example: AnalysisResultSchema

```javascript
import { z } from 'zod';

export const AnalysisResultSchema = z.object({
  abs: z.number().min(0).max(100),
  percentile: z.number().min(0).max(100),
  shortTerm: z.number().min(0).max(100),
  longTerm: z.number().min(0).max(100),
  sexualAppeal: z.number().min(0).max(100),
  weakLink: z.string(),
  weakLinkScore: z.number(),
  features: z.array(FeatureAnalysisSchema),
  topActions: z.array(TopActionSchema),
  shortTermTweaks: z.array(z.string()),
  longTermTweaks: z.array(z.string()),
  citations: z.array(z.string()),
  uncertainty: z.string()
});
```

**Benefits:**
- Runtime validation (catches API changes)
- TypeScript inference (auto-generated types)
- Clear error messages (invalid field names/types)

---

## Error Handling

### SDK Error Handling

```javascript
try {
  const result = await callGeminiAnalysisSDK({ ... });
} catch (error) {
  if (error.message?.includes('API key')) {
    throw new Error('Invalid Gemini API key');
  }
  if (error.message?.includes('quota')) {
    throw new Error('Gemini API quota exceeded');
  }
  if (error.message?.includes('schema')) {
    throw new Error('Invalid response format from Gemini API');
  }
  throw new Error(`Gemini API request failed: ${error.message}`);
}
```

### REST API Error Handling

```javascript
if (!response.ok) {
  if (response.status === 429) {
    throw new Error('Quota exceeded. Please try again later.');
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error('Authentication failed');
  }
  throw new Error(`API error (${response.status}): ${errorMessage}`);
}
```

---

## Environment Variables

### Required

```bash
# Gemini API Key (Standard Authentication)
GEMINI_API_KEY=your_gemini_api_key_here
# OR
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
```

### Optional (Vertex AI - Higher Quotas)

```bash
USE_VERTEX_AI=true
GOOGLE_CLOUD_PROJECT_ID=your_project_id
GOOGLE_CLOUD_LOCATION=us-central1
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
```

---

## Testing

### Manual Test

```bash
# Frontend → API → SDK
npm run dev
# Upload image in browser
# Check console for SDK logs
```

### Direct SDK Test

```javascript
import { callGeminiAnalysisSDK } from './shared/gemini/geminiClientSDK.js';

const testImage = 'base64_encoded_image_data';
const result = await callGeminiAnalysisSDK({
  prompt: 'Analyze this face',
  imageData: testImage,
  mimeType: 'image/jpeg'
});

console.log(result.abs, result.percentile);
```

---

## Migration Checklist

- [x] Install Vercel AI SDK packages (`@ai-sdk/google`, `ai`)
- [x] Create Zod schemas for all AI responses
- [x] Create SDK wrapper functions in `geminiClientSDK.js`
- [x] Migrate analysis endpoint to use SDK
- [x] Migrate quality check endpoint to use SDK
- [x] Implement REST API workaround for image generation
- [x] Remove unused/buggy `geminiImageClient.js`
- [x] Update documentation (ARCHITECTURE.md)
- [x] Test all endpoints (analysis, transformation, quality)
- [x] Verify error handling
- [x] Production deployment

---

## Future Improvements

1. **Code Splitting**: Reduce bundle size with dynamic imports
2. **Streaming Responses**: Use `generateText()` streaming for real-time analysis
3. **Multi-Model Support**: A/B test different Gemini models
4. **Caching**: Cache analysis results for identical images
5. **Rate Limiting**: Implement client-side rate limiting for better UX

---

## Troubleshooting

### Issue: "API key invalid"

**Solution:** Check environment variables:
```bash
echo $GEMINI_API_KEY
# OR
echo $GOOGLE_GENERATIVE_AI_API_KEY
```

### Issue: "Quota exceeded"

**Solutions:**
1. Switch to Vertex AI (higher quotas)
2. Implement exponential backoff
3. Add user-facing rate limits

### Issue: "Schema validation failed"

**Cause:** Gemini API response doesn't match Zod schema

**Solution:** Update schema or prompt to ensure consistent output format

---

## Summary

**Current Status:** ✅ **ROBUST & PRODUCTION-READY**

- **Analysis:** Vercel AI SDK ✓
- **Quality Check:** Vercel AI SDK ✓
- **Image Generation:** REST API ✓ (workaround for SDK bug)
- **Validation:** Zod schemas ✓
- **Error Handling:** Comprehensive ✓
- **No Duplicates:** Removed unused files ✓
- **Documentation:** Complete ✓

**Architecture Philosophy:** Use Vercel AI SDK for all text/structured operations; use REST API only for image generation to bypass SDK bug.
