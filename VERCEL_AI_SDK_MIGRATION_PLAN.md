# 🚀 Vercel AI SDK Migration Plan - FACE│SCIENT

## ✅ MIGRATION STATUS

- [x] **Phase 1: Pre-Migration Analysis & Cleanup** - COMPLETE
- [x] **Phase 2: Fix Code Duplication** - COMPLETE ✅
- [x] **Phase 3: Vercel AI SDK Integration** - COMPLETE ✅
- [ ] **Phase 4: Testing & Validation** - READY TO START

### 🎉 Phase 2 Results (COMPLETED):

**Code Reduction Achieved:**
- `api/analyze.js`: **365 lines → 84 lines** (77% reduction, -281 lines)
- `api/check-quality.js`: **171 lines → 75 lines** (56% reduction, -96 lines)
- `backend/server.js`: **1569 lines → 1214 lines** (23% reduction, -355 lines)
- **TOTAL: 732 lines of duplicate code eliminated** 🎯

**Shared Modules Created:**
1. ✅ `shared/auth/supabaseAuth.js` - Unified authentication (Vercel + Express compatible)
2. ✅ `shared/validation/imageValidator.js` - Image validation logic
3. ✅ `shared/prompts/facialAnalysisPrompt.js` - 280-line QOVES Studio prompt (single source of truth)
4. ✅ `shared/prompts/qualityCheckPrompt.js` - Quality check prompt
5. ✅ `shared/gemini/geminiClient.js` - Unified Gemini API client
6. ✅ `shared/gemini/responseParser.js` - JSON extraction and validation

**All Endpoints Updated:**
- ✅ All 17 endpoints in `backend/server.js` now use `authenticateUserMiddleware`
- ✅ Both analyze endpoints use shared `FACIAL_ANALYSIS_PROMPT` and `callGeminiAPI()`
- ✅ Both quality-check endpoints use shared `QUALITY_CHECK_PROMPT` and `callGeminiQualityCheck()`
- ✅ EXIF stripping preserved in backend (production doesn't have it)
- ✅ Rate limiting, security logging, and all unique features preserved

### 🎉 Phase 3 Results (COMPLETED):

**Vercel AI SDK Integration:**
- ✅ Installed dependencies: `ai`, `@ai-sdk/google`, `zod`
- ✅ Created Zod schemas matching TypeScript interfaces
- ✅ Migrated to `generateObject()` with type-safe validation
- ✅ Eliminated manual JSON parsing (no more regex!)
- ✅ All endpoints now use Vercel AI SDK

**New Files Created:**
1. ✅ `shared/schemas/analysisSchemas.js` - Zod schemas for type safety
   - `AnalysisResultSchema` - Complete facial analysis structure
   - `QualityCheckResultSchema` - Image quality validation
   - `FeatureAnalysisSchema` - Individual feature measurements
   - `TopActionSchema` - Improvement recommendations

2. ✅ `shared/gemini/geminiClientSDK.js` - Vercel AI SDK client
   - `callGeminiAnalysisSDK()` - Type-safe facial analysis
   - `callGeminiQualityCheckSDK()` - Type-safe quality check
   - Uses `generateObject()` with Zod validation
   - Better error handling with specific messages

**Migration Complete:**
- ✅ `api/analyze.js` - Now uses `callGeminiAnalysisSDK()`
- ✅ `api/check-quality.js` - Now uses `callGeminiQualityCheckSDK()`
- ✅ `backend/server.js` - Both endpoints migrated to SDK

**Benefits Achieved:**
- 🎯 **Type Safety**: Zod validates all AI responses at runtime
- 🎯 **No Manual Parsing**: SDK handles JSON extraction automatically
- 🎯 **Better Errors**: Specific error messages for API key, quota, schema issues
- 🎯 **Future-Proof**: Easy to add streaming, multi-provider, advanced features
- 🎯 **Industry Standard**: Using production-ready Vercel AI SDK

---

## 📋 Executive Summary

**Goal:** Integrate Vercel AI SDK to eliminate code duplication, improve type safety, and future-proof the AI integration.

**Current Issues:**
- ❌ **Critical Code Duplication**: `api/analyze.js` (365 lines) and `backend/server.js` (1569 lines) contain identical AI logic
- ❌ **Manual JSON Parsing**: Fragile regex-based extraction prone to errors
- ❌ **No Type Safety**: Runtime errors from malformed AI responses
- ❌ **Maintenance Burden**: Changes must be synchronized across 2 files

**Migration Benefits:**
- ✅ **Single Source of Truth**: Shared modules eliminate duplication
- ✅ **Type Safety**: Zod schema validation with TypeScript inference
- ✅ **Better Error Handling**: Standardized SDK error types
- ✅ **Future-Proof**: Easy to add streaming, multi-provider fallbacks

---

## 🔍 Phase 1: Pre-Migration Analysis (COMPLETE)

### Duplicate Code Identified

#### 1. **Authentication Middleware** (Duplicated in 3 files)
- `api/analyze.js` (lines 13-29)
- `api/check-quality.js` (lines 13-29)
- `backend/server.js` (lines 139-173)

**Duplication:** ~40 lines × 3 = 120 lines

#### 2. **Image Validation** (Duplicated in 2 files)
- `api/analyze.js` (lines 32-50)
- `api/check-quality.js` (lines 32-50)

**Duplication:** ~20 lines × 2 = 40 lines

#### 3. **System Prompt** (Duplicated in 2 files)
- `api/analyze.js` (lines 84-281) - 197 lines
- `backend/server.js` (lines 421-618) - 197 lines

**Duplication:** 197 lines × 2 = 394 lines

#### 4. **Quality Check Prompt** (Duplicated in 2 files)
- `api/check-quality.js` (lines 84-98)
- `backend/server.js` (lines 280-294)

**Duplication:** ~15 lines × 2 = 30 lines

#### 5. **Gemini API Call Logic** (Duplicated in 4 endpoints)
- `api/analyze.js` (lines 283-330)
- `api/check-quality.js` (lines 100-146)
- `backend/server.js` analyze endpoint (lines 620-686)
- `backend/server.js` quality check endpoint (lines 296-353)

**Duplication:** ~50 lines × 4 = 200 lines

#### 6. **JSON Extraction Regex** (Duplicated in 4 places)
```javascript
const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
const result = JSON.parse(jsonMatch[0]);
```

**Total Duplicate Code:** ~784 lines

---

### Architecture Analysis

**Production (Vercel):**
```
Frontend → /api/analyze → api/analyze.js (Vercel Serverless)
Frontend → /api/check-quality → api/check-quality.js (Vercel Serverless)
```

**Development (Local):**
```
Frontend → http://localhost:3001/api/analyze → backend/server.js (Express)
Frontend → http://localhost:3001/api/check-quality → backend/server.js (Express)
```

**Key Difference:**
- Production: No EXIF stripping (missing in `api/` folder)
- Development: Has EXIF stripping via Sharp (in `backend/server.js`)

---

### TypeScript Interfaces (Current)

**Location:** `src/services/geminiService.ts` (lines 15-44)

```typescript
export interface FeatureAnalysis {
  name: string;
  score: number;
  z: number;
  measured: string;
  goldilocks: string;
  harmony: string;
  leverage: string;
}

export interface TopAction {
  action: string;
  impact: number;
}

export interface AnalysisResult {
  abs: number;
  percentile: number;
  shortTerm: number;
  longTerm: number;
  sexualAppeal: number;
  weakLink: string;
  weakLinkScore: number;
  features: FeatureAnalysis[];
  topActions: TopAction[];
  shortTermTweaks: string[];
  longTermTweaks: string[];
  citations: string[];
  uncertainty: string;
}
```

---

## 🛠️ Phase 2: Fix Code Duplication

### Step 1: Create Shared Modules Directory

**New Structure:**
```
/shared
  /auth
    supabaseAuth.js          # Shared authentication middleware
  /prompts
    facialAnalysisPrompt.js  # 280-line QOVES Studio prompt
    qualityCheckPrompt.js    # Quality check prompt
  /validation
    imageValidator.js        # Image validation logic
  /gemini
    geminiClient.js          # Gemini API call wrapper
    responseParser.js        # JSON extraction logic
```

### Step 2: Implementation Files

#### File 1: `shared/auth/supabaseAuth.js`
```javascript
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * Authenticate user from request headers
 * Works for both Vercel serverless and Express
 */
export async function authenticateUser(req) {
  const authHeader = req.headers?.authorization || 
                     req.headers?.Authorization || 
                     req.headers?.get?.('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const token = authHeader.substring(7);
  const { data: { user }, error } = await supabase.auth.getUser(token);
  
  if (error || !user) {
    throw new Error('INVALID_TOKEN');
  }

  return user;
}
```

#### File 2: `shared/validation/imageValidator.js`
```javascript
/**
 * Validate base64 image data
 */
export function validateImageData(base64Data) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Invalid image data');
  }
  
  const base64Regex = /^[A-Za-z0-9+/]+=*$/;
  if (!base64Regex.test(base64Data)) {
    throw new Error('Invalid base64 encoding');
  }
  
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (sizeInBytes > maxSize) {
    throw new Error('Image size exceeds 10MB limit');
  }
  
  return true;
}
```

#### File 3: `shared/prompts/facialAnalysisPrompt.js`
```javascript
/**
 * QOVES Studio-inspired facial analysis system prompt
 * Single source of truth for both production and development
 */
export const FACIAL_ANALYSIS_PROMPT = `You are an advanced Facial Aesthetics Analysis AI modeled after QOVES Studio's methodology, providing brutally honest, scientifically-grounded, and actionable looksmaxing analysis.

## YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. SCIENTIFIC RIGOR - Base on peer-reviewed research and cephalometric data
3. ACTIONABLE GUIDANCE - Focus on non-surgical improvements
4. CALIBRATED SCORING - Use population-level percentiles, avoid grade inflation
5. HOLISTIC ANALYSIS - Evaluate structure + grooming + style

[... rest of 280-line prompt ...]
`;
```

#### File 4: `shared/prompts/qualityCheckPrompt.js`
```javascript
export const QUALITY_CHECK_PROMPT = `Analyze this image for facial analysis quality check. Return ONLY a JSON object with this structure:
{
  "valid": true/false,
  "reason": "explanation if invalid"
}

Requirements:
- Must be a frontal view of a face (head to neck visible)
- Neutral expression preferred
- Good lighting (no harsh shadows or overexposure)
- Face clearly visible (not blurry, not too far away)
- Single person in frame
- No sunglasses or face coverings

Return ONLY the JSON object, no other text.`;
```

#### File 5: `shared/gemini/geminiClient.js`
```javascript
/**
 * Unified Gemini API client
 * Handles API calls for both serverless and Express environments
 */
export async function callGeminiAPI({ prompt, imageData, mimeType, config = {} }) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

  const defaultConfig = {
    temperature: 0.4,
    topK: 32,
    topP: 1,
    maxOutputTokens: 4096,
  };

  const requestBody = {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: imageData } }
      ]
    }],
    generationConfig: { ...defaultConfig, ...config }
  };

  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error('Gemini API request failed');
  }

  return response.json();
}
```

#### File 6: `shared/gemini/responseParser.js`
```javascript
/**
 * Extract and parse JSON from Gemini response
 */
export function parseGeminiResponse(data) {
  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    throw new Error('No response from Gemini API');
  }

  const textResponse = data.candidates[0].content.parts[0].text;
  const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
  
  if (!jsonMatch) {
    throw new Error('Invalid response format - no JSON found');
  }

  return JSON.parse(jsonMatch[0]);
}
```

---

## 📦 Phase 3: Vercel AI SDK Integration

### Step 1: Install Dependencies

```bash
npm install ai @ai-sdk/google zod
```

**Expected package.json additions:**
```json
{
  "dependencies": {
    "ai": "^4.0.0",
    "@ai-sdk/google": "^1.0.0",
    "zod": "^3.24.0"
  }
}
```

### Step 2: Create Zod Schemas

**File:** `shared/schemas/analysisSchemas.ts`

```typescript
import { z } from 'zod';

export const FeatureAnalysisSchema = z.object({
  name: z.string(),
  score: z.number().min(0).max(100),
  z: z.number(),
  measured: z.string(),
  goldilocks: z.string(),
  harmony: z.string(),
  leverage: z.string(),
});

export const TopActionSchema = z.object({
  action: z.string(),
  impact: z.number(),
});

export const AnalysisResultSchema = z.object({
  abs: z.number().min(0).max(100),
  percentile: z.number().min(0).max(100),
  shortTerm: z.number().min(0).max(100),
  longTerm: z.number().min(0).max(100),
  sexualAppeal: z.number().min(0).max(100),
  weakLink: z.string(),
  weakLinkScore: z.number().min(0).max(100),
  features: z.array(FeatureAnalysisSchema),
  topActions: z.array(TopActionSchema),
  shortTermTweaks: z.array(z.string()),
  longTermTweaks: z.array(z.string()),
  citations: z.array(z.string()),
  uncertainty: z.string(),
});

export const QualityCheckSchema = z.object({
  valid: z.boolean(),
  reason: z.string().optional(),
});
```

---

## 📝 Migration Checklist

### Phase 2: Code Duplication Fix
- [ ] Create `/shared` directory structure
- [ ] Implement `shared/auth/supabaseAuth.js`
- [ ] Implement `shared/validation/imageValidator.js`
- [ ] Implement `shared/prompts/facialAnalysisPrompt.js`
- [ ] Implement `shared/prompts/qualityCheckPrompt.js`
- [ ] Implement `shared/gemini/geminiClient.js`
- [ ] Implement `shared/gemini/responseParser.js`
- [ ] Refactor `api/analyze.js` to use shared modules
- [ ] Refactor `api/check-quality.js` to use shared modules
- [ ] Refactor `backend/server.js` to use shared modules
- [ ] Test both production and development environments

### Phase 3: Vercel AI SDK Integration
- [ ] Install `ai`, `@ai-sdk/google`, `zod`
- [ ] Create `shared/schemas/analysisSchemas.ts`
- [ ] Migrate `api/analyze.js` to use `generateObject()`
- [ ] Migrate `api/check-quality.js` to use `generateObject()`
- [ ] Migrate `backend/server.js` analyze endpoint
- [ ] Migrate `backend/server.js` quality check endpoint
- [ ] Update error handling to use SDK error types
- [ ] Preserve EXIF stripping in backend
- [ ] Preserve rate limiting middleware
- [ ] Preserve authentication middleware

### Phase 4: Testing & Validation
- [ ] Test production serverless functions
- [ ] Test development Express server
- [ ] Verify response format matches frontend expectations
- [ ] Test error scenarios (invalid token, quota exceeded, etc.)
- [ ] Compare old vs new AI responses
- [ ] Check for breaking changes
- [ ] Performance testing (cold start times)

---

## ⚠️ Critical Constraints

1. **DO NOT delete existing files** until migration is complete and tested
2. **DO NOT modify database schema** or frontend code unless necessary
3. **PRESERVE existing functionality**: EXIF stripping, auth, rate limiting
4. **MAINTAIN backward compatibility** with existing API contracts
5. **TEST thoroughly** before deploying to production

---

## 📊 Expected Outcomes

**Code Reduction:**
- Remove ~784 lines of duplicate code
- Consolidate into ~300 lines of shared modules
- **Net reduction:** ~484 lines (61% reduction)

**Type Safety:**
- Zod schema validation prevents runtime errors
- TypeScript inference for AI responses
- Compile-time type checking

**Maintainability:**
- Single source of truth for prompts
- Easier to update and test
- Consistent behavior across environments

**Future-Proofing:**
- Easy to add streaming responses
- Simple to add multi-provider fallbacks
- Access to advanced Gemini features

---

**Next Steps:** Proceed to Phase 2 implementation.

