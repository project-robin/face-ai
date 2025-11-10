# FILE SEARCH INTEGRATION - COMPREHENSIVE IMPLEMENTATION PLAN

## 📋 EXECUTIVE SUMMARY

**Objective**: Integrate Gemini File Search tool into the AI response pipeline to ground all facial analysis responses in uploaded style guides and documentation, ensuring consistent, high-quality, citation-backed recommendations.

**Current Status**: 
- ✅ File Search Store created: `fileSearchStores/style-guides-20251109-tgnyrn0h7ewa`
- ✅ PDFs uploaded and indexed
- ⚠️ **ISSUE**: File Search tool NOT properly integrated into AI model workflow
- ⚠️ Current implementation uses separate API call (lines 116-155 in `api/analyze.js`)

**Target State**: File Search tool passed directly to Gemini model via `tools` parameter, enabling automatic retrieval and citation in every response.

---

## 🔍 PHASE 1: ROOT CAUSE ANALYSIS

### Current Implementation Issues

#### Issue #1: **Incorrect Integration Pattern**
**Location**: `api/analyze.js` lines 116-155

**Current (WRONG) Approach**:
```javascript
// Lines 116-155: Separate API call for RAG context
const ragPrompt = `Provide the most relevant facial aesthetics principles...`;
fileSearchContext = await queryWithFileSearch({
  prompt: ragPrompt,
  storeName,
  imageData: sanitizedBase64,
  mimeType: sanitizedMimeType
});

// Then manually inject into prompt
const promptWithContext = fileSearchContext?.text
  ? `${personalizedPrompt}\n\n# FILE SEARCH CONTEXT\n${fileSearchContext.text}\n\n...`
  : personalizedPrompt;
```

**Why This Is Wrong**:
1. ❌ Makes TWO separate API calls (one for file search, one for analysis)
2. ❌ Manually concatenates retrieved text into prompt (loses citation metadata)
3. ❌ File search context is static - doesn't adapt to model's reasoning
4. ❌ Doubles API costs and latency
5. ❌ No automatic grounding - model doesn't "know" it's using file search

**Correct (REFERENCE) Approach** (from `yt_gemini_file_search_tool_simple.py` lines 67-79):
```python
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=f"""{PROMPT}""",
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(
                file_search=types.FileSearch(
                    file_search_store_names=[file_search_store.name]
                )
            )
        ]
    )
)
```

**Key Difference**: File search is passed as a **TOOL** to the model, not a separate API call.

---

#### Issue #2: **Duplicate File Search Clients**

**Files**:
- `shared/gemini/geminiFileSearchClient.js` (uses @google/genai SDK)
- `shared/gemini/geminiFileSearchClientREST.js` (uses REST API)

**Problem**:
- Two implementations with identical functionality
- Inconsistent error handling
- Maintenance burden
- Confusion about which to use

**Root Cause**: Experimentation without cleanup

**Resolution**: Consolidate to SDK version (more reliable, better maintained)

---

#### Issue #3: **Wrong SDK Usage**

**Location**: `shared/gemini/geminiClientSDK.js`

**Current**: Uses Vercel AI SDK (`@ai-sdk/google`) for structured outputs
**Missing**: File Search tool integration in Vercel AI SDK calls

**Problem**: Vercel AI SDK's `generateObject()` doesn't support file search tools in current implementation

**Solution**: Use `@google/genai` SDK directly for file search + structured output combination

---

### Architecture Gaps

1. **No Tool Configuration Layer**
   - File search tool config scattered across files
   - No centralized tool management
   - Hard to enable/disable features

2. **Prompt Engineering Issues**
   - Prompts don't instruct model to use file search
   - No explicit citation requirements
   - Missing grounding instructions

3. **Response Processing**
   - No extraction of `grounding_metadata`
   - Citations not saved to database
   - No validation of grounded responses

---

## 🎯 PHASE 2: ROBUST SOLUTION DESIGN

### Integration Strategy

#### **Pattern 1: Direct Tool Integration** (RECOMMENDED)

Use `@google/genai` SDK with file search tool for ALL analysis calls:

```javascript
// NEW: Unified analysis with file search
import { GoogleGenerativeAI } from '@google/generative-ai';

const client = new GoogleGenerativeAI(apiKey);
const model = client.getGenerativeModel({
  model: 'gemini-2.5-flash',
  tools: [{
    fileSearch: {
      fileSearchStoreNames: [process.env.STYLE_GUIDES_STORE_NAME]
    }
  }]
});

const result = await model.generateContent({
  contents: [{
    role: 'user',
    parts: [
      { text: prompt },
      { inlineData: { mimeType, data: imageData } }
    ]
  }]
});

// Extract grounding metadata
const groundingMetadata = result.response.candidates[0].groundingMetadata;
```

**Benefits**:
- ✅ Single API call
- ✅ Automatic retrieval during generation
- ✅ Native citation support
- ✅ Lower latency and cost
- ✅ Model-aware grounding

---

#### **Pattern 2: Hybrid Approach** (FALLBACK)

Keep Vercel AI SDK for structured outputs, add file search context:

```javascript
// Step 1: Get grounded context (if needed for complex queries)
const context = await queryWithFileSearch({ prompt: contextPrompt, storeName });

// Step 2: Generate structured output with context
const result = await generateObject({
  model: google('gemini-2.5-flash'),
  schema: CombinedAnalysisSchema,
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: `${prompt}\n\nGROUNDED CONTEXT:\n${context.text}` },
      { type: 'file', data: imageData, mediaType: mimeType }
    ]
  }]
});
```

**Use When**: Vercel AI SDK's Zod validation is critical

---

### File Structure (Zero Duplication)

```
shared/
├── gemini/
│   ├── geminiClient.js                    # UNIFIED CLIENT (NEW)
│   │   ├── generateWithFileSearch()       # Main entry point
│   │   ├── generateStructuredOutput()     # For Zod validation
│   │   └── extractGroundingMetadata()     # Citation extraction
│   ├── geminiClientSDK.js                 # KEEP (Vercel AI SDK for structured)
│   ├── geminiFileSearchClient.js          # DEPRECATE (merge into geminiClient.js)
│   └── geminiFileSearchClientREST.js      # DELETE (redundant)
├── tools/
│   └── fileSearchTool.js                  # NEW: Tool configuration
│       ├── createFileSearchTool()
│       ├── validateToolConfig()
│       └── getFileSearchStore()
└── prompts/
    ├── combinedAnalysisPrompt.js          # UPDATE: Add grounding instructions
    └── styleRecommendationPrompt.js       # UPDATE: Add citation requirements
```

---

### Prompt Engineering Updates

#### **Current Prompt** (`combinedAnalysisPrompt.js`):
```javascript
export const COMBINED_ANALYSIS_PROMPT = `You are an advanced Facial Aesthetics Analysis AI...`;
```

#### **Enhanced Prompt** (with grounding instructions):
```javascript
export const COMBINED_ANALYSIS_PROMPT = `You are an advanced Facial Aesthetics Analysis AI with access to professional style guides and aesthetic documentation.

## GROUNDING INSTRUCTIONS:
- Use the File Search tool to retrieve relevant information from style guides
- Cite specific sources when making recommendations
- Base all style advice on documented best practices
- Reference color theory, face shape guidelines, and grooming standards from guides

## YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. GROUNDED RECOMMENDATIONS - Base on style guide documentation
3. CITED ADVICE - Reference sources for all style recommendations
...
`;
```

---

### Response Processing Pipeline

```javascript
// NEW: Unified response processor
export function processGroundedResponse(geminiResponse) {
  const candidate = geminiResponse.candidates[0];
  
  return {
    text: candidate.content.parts[0].text,
    analysis: parseAnalysisJSON(candidate.content.parts[0].text),
    grounding: {
      citations: candidate.groundingMetadata?.fileSearchResults || [],
      chunks: candidate.groundingMetadata?.groundingChunks || [],
      supports: candidate.groundingMetadata?.groundingSupports || []
    },
    metadata: {
      model: geminiResponse.modelVersion,
      citationCount: candidate.groundingMetadata?.fileSearchResults?.length || 0,
      isGrounded: !!candidate.groundingMetadata
    }
  };
}
```

---

## 🔧 PHASE 3: IMPLEMENTATION PLAN

### Step 1: Create Unified Tool Configuration

**File**: `shared/tools/fileSearchTool.js` (NEW)

```javascript
/**
 * File Search Tool Configuration
 * Centralized management of Gemini File Search tool
 */

export function createFileSearchTool(storeName = null) {
  const store = storeName || process.env.STYLE_GUIDES_STORE_NAME;
  
  if (!store) {
    throw new Error('STYLE_GUIDES_STORE_NAME not configured');
  }
  
  return {
    fileSearch: {
      fileSearchStoreNames: [store]
    }
  };
}

export function validateFileSearchConfig() {
  const storeName = process.env.STYLE_GUIDES_STORE_NAME;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  return {
    isValid: !!(storeName && apiKey),
    storeName,
    hasApiKey: !!apiKey,
    errors: [
      !storeName && 'STYLE_GUIDES_STORE_NAME not set',
      !apiKey && 'GEMINI_API_KEY not set'
    ].filter(Boolean)
  };
}

export function getFileSearchStore() {
  return process.env.STYLE_GUIDES_STORE_NAME;
}
```

---

### Step 2: Create Unified Gemini Client

**File**: `shared/gemini/geminiClient.js` (NEW)

```javascript
/**
 * Unified Gemini Client with File Search Integration
 * Replaces scattered file search implementations
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { createFileSearchTool } from '../tools/fileSearchTool.js';

function getApiKey() {
  return process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
}

/**
 * Generate content with automatic file search grounding
 * @param {Object} params
 * @param {string} params.prompt - User prompt
 * @param {string} params.imageData - Base64 image (optional)
 * @param {string} params.mimeType - Image MIME type (optional)
 * @param {string} params.model - Model name (default: gemini-2.5-flash)
 * @param {boolean} params.enableFileSearch - Enable file search tool (default: true)
 * @returns {Promise<Object>} Response with text and grounding metadata
 */
export async function generateWithFileSearch(params) {
  const {
    prompt,
    imageData,
    mimeType,
    model = 'gemini-2.5-flash',
    enableFileSearch = true
  } = params;
  
  const client = new GoogleGenerativeAI(getApiKey());
  
  // Build model config with file search tool
  const modelConfig = {
    model: model
  };
  
  if (enableFileSearch) {
    modelConfig.tools = [createFileSearchTool()];
  }
  
  const geminiModel = client.getGenerativeModel(modelConfig);
  
  // Build content parts
  const contentParts = [{ text: prompt }];
  
  if (imageData && mimeType) {
    contentParts.push({
      inlineData: {
        mimeType: mimeType,
        data: imageData
      }
    });
  }
  
  // Generate content
  const result = await geminiModel.generateContent({
    contents: [{
      role: 'user',
      parts: contentParts
    }]
  });
  
  const response = result.response;
  const candidate = response.candidates[0];
  
  return {
    text: response.text(),
    grounding: {
      metadata: candidate.groundingMetadata || null,
      citations: candidate.groundingMetadata?.fileSearchResults || [],
      chunks: candidate.groundingMetadata?.groundingChunks || [],
      supports: candidate.groundingMetadata?.groundingSupports || []
    },
    usage: {
      promptTokens: response.usageMetadata?.promptTokenCount || 0,
      responseTokens: response.usageMetadata?.candidatesTokenCount || 0,
      totalTokens: response.usageMetadata?.totalTokenCount || 0
    },
    model: model
  };
}

/**
 * Extract and format citations for database storage
 */
export function extractCitations(groundingMetadata) {
  if (!groundingMetadata?.fileSearchResults) {
    return [];
  }
  
  return groundingMetadata.fileSearchResults.map((result, index) => ({
    index: index + 1,
    source: result.document?.displayName || result.document?.name || 'Unknown',
    excerpt: result.chunk?.text?.substring(0, 500) || '',
    relevanceScore: result.score || 0,
    uri: result.document?.uri || null
  }));
}
```

---

### Step 3: Update Analysis Pipeline

**File**: `api/analyze.js` (MODIFY lines 116-165)

**BEFORE** (lines 116-155):
```javascript
// Pull grounded context from Gemini File Search (RAG) if store configured
const storeName = process.env.STYLE_GUIDES_STORE_NAME || process.env.FILE_SEARCH_STORE_ID;
let fileSearchContext = null;

if (!storeName) {
  console.warn('[ANALYSIS] File Search: store env vars missing...');
} else {
  try {
    const ragPrompt = `Provide the most relevant facial aesthetics principles...`;
    fileSearchContext = await queryWithFileSearch({
      prompt: ragPrompt,
      storeName,
      imageData: sanitizedBase64,
      mimeType: sanitizedMimeType
    });
  } catch (ragError) {
    console.warn('[ANALYSIS] File Search lookup failed...');
  }
}

const promptWithContext = fileSearchContext?.text
  ? `${personalizedPrompt}\n\n# FILE SEARCH CONTEXT\n${fileSearchContext.text}\n\n...`
  : personalizedPrompt;
```

**AFTER** (NEW - lines 116-125):
```javascript
// Enable file search tool for grounded analysis
const fileSearchEnabled = !!(process.env.STYLE_GUIDES_STORE_NAME && process.env.FILE_SEARCH_ENABLED !== 'false');

if (fileSearchEnabled) {
  console.log('[ANALYSIS] File Search tool enabled - responses will be grounded in style guides');
} else {
  console.warn('[ANALYSIS] File Search disabled - using ungrounded analysis');
}

// Prompt already instructs model to use file search tool
// No need for separate RAG call
```

---

### Step 4: Update Gemini SDK Call

**File**: `shared/gemini/geminiClientSDK.js` (MODIFY `callGeminiCombinedAnalysis`)

**Option A: Use New Unified Client** (RECOMMENDED)

```javascript
import { generateWithFileSearch, extractCitations } from './geminiClient.js';

export async function callGeminiCombinedAnalysis({ prompt, imageData, mimeType, faceGeometry }) {
  try {
    console.log('[COMBINED ANALYSIS] Starting with file search grounding');
    
    // Use unified client with file search tool
    const result = await generateWithFileSearch({
      prompt: prompt,
      imageData: imageData,
      mimeType: mimeType,
      model: 'gemini-2.5-flash',
      enableFileSearch: true
    });
    
    // Parse JSON response
    const analysisObject = JSON.parse(result.text);
    
    // Attach grounding metadata
    analysisObject.fileSearchContext = {
      citations: extractCitations(result.grounding.metadata),
      citationCount: result.grounding.citations.length,
      isGrounded: result.grounding.citations.length > 0
    };
    
    // Attach usage metadata
    attachUsageMetadata(analysisObject, {
      model: result.model,
      operation: 'combined-analysis',
      ...result.usage
    });
    
    return analysisObject;
    
  } catch (error) {
    console.error('[COMBINED ANALYSIS] Error:', error);
    throw new Error(`Combined analysis failed: ${error.message}`);
  }
}
```

**Option B: Add File Search to Existing Vercel AI SDK Call** (FALLBACK)

If Zod validation is critical, keep Vercel AI SDK but add pre-retrieval:

```javascript
// Pre-retrieve context for complex queries
let groundedContext = '';
if (process.env.FILE_SEARCH_ENABLED === 'true') {
  const contextResult = await generateWithFileSearch({
    prompt: `Extract key style principles relevant to: ${prompt.substring(0, 200)}`,
    model: 'gemini-2.5-flash',
    enableFileSearch: true
  });
  groundedContext = `\n\nGROUNDED CONTEXT FROM STYLE GUIDES:\n${contextResult.text}\n`;
}

// Then use Vercel AI SDK with enriched prompt
const result = await generateObject({
  model: google('gemini-2.5-flash'),
  schema: CombinedAnalysisSchema,
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: prompt + groundedContext },
      { type: 'file', data: imageData, mediaType: mimeType }
    ]
  }],
  temperature: 0.4,
  maxTokens: 8192
});
```

---

### Step 5: Update Prompts with Grounding Instructions

**File**: `shared/prompts/combinedAnalysisPrompt.js` (ADD at top)

```javascript
export const COMBINED_ANALYSIS_PROMPT = `You are an advanced Facial Aesthetics Analysis AI with access to professional style guides and aesthetic documentation via File Search tool.

## 🔍 GROUNDING REQUIREMENTS:
- **ALWAYS** use the File Search tool to retrieve relevant information from style guides
- **CITE** specific sources when making style recommendations
- **BASE** all color theory, hairstyle, and grooming advice on documented best practices
- **REFERENCE** face shape guidelines, undertone analysis, and aesthetic principles from guides
- **VALIDATE** recommendations against professional styling documentation

## 📚 AVAILABLE DOCUMENTATION:
Your File Search tool has access to:
- Professional hairstyling guides by face shape
- Color theory and seasonal palettes
- Grooming and skincare best practices
- Facial aesthetics and proportion guidelines
- Style archetype frameworks

## ✅ CITATION FORMAT:
When referencing style guides, mention the source naturally:
- "According to professional styling guides, oval faces work well with..."
- "Color theory documentation suggests warm undertones pair best with..."
- "Grooming best practices recommend..."

---

## YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. GROUNDED RECOMMENDATIONS - Base on style guide documentation
3. CITED ADVICE - Reference sources for all style recommendations
4. SCIENTIFIC RIGOR - Base on peer-reviewed research and cephalometric data
...
`;
```

---

### Step 6: Save Citations to Database

**File**: `api/analyze.js` (UPDATE database insert)

**BEFORE** (lines 202-226):
```javascript
const enrichedAnalysis = {
  ...analysisWithGeometry,
  demographics,
  fileSearchContext: fileSearchContext
    ? {
        summary: fileSearchContext.text,
        citations: fileSearchContext.citations,
        model: fileSearchContext.model,
      }
    : null,
};
```

**AFTER**:
```javascript
const enrichedAnalysis = {
  ...analysisWithGeometry,
  demographics,
  fileSearchContext: combinedResult.fileSearchContext || null,
  groundingMetadata: {
    isGrounded: combinedResult.fileSearchContext?.isGrounded || false,
    citationCount: combinedResult.fileSearchContext?.citationCount || 0,
    citations: combinedResult.fileSearchContext?.citations || [],
    retrievedAt: new Date().toISOString()
  }
};
```

---

## 🧪 PHASE 4: TESTING STRATEGY

### Unit Tests

**File**: `tests/fileSearchIntegration.test.js` (NEW)

```javascript
import { generateWithFileSearch, extractCitations } from '../shared/gemini/geminiClient.js';
import { createFileSearchTool, validateFileSearchConfig } from '../shared/tools/fileSearchTool.js';

describe('File Search Integration', () => {
  test('Tool configuration is valid', () => {
    const config = validateFileSearchConfig();
    expect(config.isValid).toBe(true);
    expect(config.storeName).toBeTruthy();
  });
  
  test('Generate with file search returns grounded response', async () => {
    const result = await generateWithFileSearch({
      prompt: 'What hairstyles work for oval faces?',
      enableFileSearch: true
    });
    
    expect(result.text).toBeTruthy();
    expect(result.grounding.citations.length).toBeGreaterThan(0);
  });
  
  test('Citations are properly extracted', async () => {
    const result = await generateWithFileSearch({
      prompt: 'Recommend colors for warm undertones',
      enableFileSearch: true
    });
    
    const citations = extractCitations(result.grounding.metadata);
    expect(citations.length).toBeGreaterThan(0);
    expect(citations[0]).toHaveProperty('source');
    expect(citations[0]).toHaveProperty('excerpt');
  });
});
```

---

### Integration Tests

**File**: `tests/analysisWithFileSearch.test.js` (NEW)

```javascript
describe('Analysis with File Search', () => {
  test('Full analysis pipeline includes citations', async () => {
    const mockImage = 'base64encodedimage';
    const mockMimeType = 'image/jpeg';
    
    const result = await callGeminiCombinedAnalysis({
      prompt: COMBINED_ANALYSIS_PROMPT,
      imageData: mockImage,
      mimeType: mockMimeType
    });
    
    expect(result.legacy).toBeDefined();
    expect(result.signature).toBeDefined();
    expect(result.fileSearchContext).toBeDefined();
    expect(result.fileSearchContext.isGrounded).toBe(true);
    expect(result.fileSearchContext.citations.length).toBeGreaterThan(0);
  });
  
  test('Analysis works without file search (fallback)', async () => {
    process.env.FILE_SEARCH_ENABLED = 'false';
    
    const result = await callGeminiCombinedAnalysis({
      prompt: COMBINED_ANALYSIS_PROMPT,
      imageData: 'mockimage',
      mimeType: 'image/jpeg'
    });
    
    expect(result.legacy).toBeDefined();
    expect(result.fileSearchContext).toBeNull();
  });
});
```

---

### Manual Testing Checklist

```bash
# 1. Verify environment
node scripts/test-file-search.js

# 2. Test single query
node -e "
import { generateWithFileSearch } from './shared/gemini/geminiClient.js';
const result = await generateWithFileSearch({
  prompt: 'What hairstyles work for oval faces?',
  enableFileSearch: true
});
console.log('Citations:', result.grounding.citations.length);
console.log('Response:', result.text.substring(0, 200));
"

# 3. Test full analysis pipeline
curl -X POST http://localhost:3001/api/analyze \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"imageData": "...", "mimeType": "image/jpeg"}'

# 4. Verify citations in database
# Check analysis_reports.analysis_data.groundingMetadata
```

---

## 📊 PHASE 5: VALIDATION CRITERIA

### Success Metrics

1. **Grounding Rate**: ≥95% of responses include citations
2. **Citation Quality**: Average 3-5 citations per response
3. **Latency**: ≤2s increase vs ungrounded (single API call)
4. **Cost**: No increase (eliminates duplicate call)
5. **Accuracy**: Style recommendations match guide content

### Validation Queries

```javascript
const VALIDATION_QUERIES = [
  {
    query: 'Hairstyles for oval face',
    expectedCitations: ['face shape', 'hairstyle', 'oval'],
    minCitations: 2
  },
  {
    query: 'Colors for warm undertones',
    expectedCitations: ['warm', 'undertone', 'color'],
    minCitations: 2
  },
  {
    query: 'Grooming routine for men',
    expectedCitations: ['grooming', 'skincare', 'routine'],
    minCitations: 3
  }
];
```

---

## 🚀 PHASE 6: DEPLOYMENT PLAN

### Pre-Deployment Checklist

- [ ] All tests passing (unit + integration)
- [ ] File search store verified (has documents)
- [ ] Environment variables set correctly
- [ ] Backward compatibility confirmed (fallback works)
- [ ] Performance benchmarks acceptable
- [ ] Error handling comprehensive
- [ ] Logging and monitoring in place

### Rollout Strategy

**Stage 1: Canary (5% traffic)**
- Deploy to staging environment
- Monitor error rates, latency, citation quality
- Validate grounding metadata saved correctly
- Duration: 2-3 days

**Stage 2: Gradual Rollout (25% → 50% → 100%)**
- Increase traffic gradually
- Monitor Gemini API quota usage
- Track user feedback on recommendation quality
- Duration: 1 week

**Stage 3: Full Production**
- Enable for all users
- Deprecate old file search clients
- Update documentation
- Train support team on new features

### Rollback Plan

If issues arise:
1. Set `FILE_SEARCH_ENABLED=false` in environment
2. System falls back to ungrounded analysis
3. No data loss or breaking changes
4. Investigate and fix issues
5. Re-enable when stable

---

## 📝 FINAL VERIFICATION CHECKLIST

### Code Quality
- [ ] No duplicate file search implementations
- [ ] Centralized tool configuration
- [ ] Consistent error handling
- [ ] Comprehensive logging
- [ ] TypeScript types (if applicable)

### Functionality
- [ ] File search tool passed to model correctly
- [ ] Citations extracted and saved
- [ ] Grounding metadata in database
- [ ] Prompts include grounding instructions
- [ ] Fallback works without file search

### Performance
- [ ] Single API call (not two)
- [ ] Latency acceptable (≤2s increase)
- [ ] No quota issues
- [ ] Proper caching where applicable

### Documentation
- [ ] README updated with file search info
- [ ] API documentation includes grounding fields
- [ ] Environment variable guide updated
- [ ] Troubleshooting guide created

---

## 🎯 EXPECTED OUTCOMES

### Before (Current State)
```javascript
// TWO API calls
const context = await queryWithFileSearch({ prompt: '...', storeName });
const analysis = await callGeminiCombinedAnalysis({ prompt: prompt + context.text });

// Result:
// - 2x API calls
// - 2x latency
// - 2x cost
// - Manual context injection
// - No native citations
```

### After (Target State)
```javascript
// ONE API call with tool
const analysis = await generateWithFileSearch({
  prompt: prompt,
  imageData: imageData,
  mimeType: mimeType,
  enableFileSearch: true
});

// Result:
// - 1x API call
// - 1x latency
// - 1x cost
// - Automatic grounding
// - Native citations
// - Better quality
```

---

## 📚 REFERENCES

1. **Gemini File Search Documentation**: `reference/file_search_docs.md`
2. **Simple Example**: `reference/yt_gemini_file_search_tool_simple.py` (lines 67-79)
3. **Advanced Example**: `reference/yt_gemini_file_search_tool_advanced.py` (lines 144-156)
4. **Current Implementation**: `api/analyze.js` (lines 116-155)
5. **File Search Client**: `shared/gemini/geminiFileSearchClient.js`

---

## 🔧 TROUBLESHOOTING

### Common Issues

**Issue**: "File Search Store not found"
- **Cause**: STYLE_GUIDES_STORE_NAME not set or invalid
- **Fix**: Run `node scripts/test-file-search.js` to verify

**Issue**: "No citations in response"
- **Cause**: File search tool not passed to model
- **Fix**: Verify `tools` parameter in generateContent call

**Issue**: "Duplicate API calls"
- **Cause**: Using old queryWithFileSearch pattern
- **Fix**: Use new generateWithFileSearch function

**Issue**: "Schema validation failed"
- **Cause**: Response includes grounding metadata not in schema
- **Fix**: Update Zod schema or use @google/genai SDK directly

---

## ✅ IMPLEMENTATION SUMMARY

**Total Files to Modify**: 5
**Total Files to Create**: 3
**Total Files to Delete**: 1
**Breaking Changes**: 0 (backward compatible)
**Estimated Effort**: 2-3 days
**Risk Level**: LOW (fallback available)

**Priority Actions**:
1. Create `shared/tools/fileSearchTool.js`
2. Create `shared/gemini/geminiClient.js`
3. Update `api/analyze.js` (remove lines 116-155, add tool config)
4. Update `shared/prompts/combinedAnalysisPrompt.js` (add grounding instructions)
5. Delete `shared/gemini/geminiFileSearchClientREST.js`
6. Test with `scripts/test-file-search.js`
7. Deploy with feature flag

---

**Status**: READY FOR IMPLEMENTATION ✅
**Next Step**: Phase 3 - Begin Implementation
