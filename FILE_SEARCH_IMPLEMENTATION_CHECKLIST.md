# FILE SEARCH INTEGRATION - IMPLEMENTATION CHECKLIST

## 🎯 QUICK START GUIDE

**Goal**: Integrate file search tool into AI model for grounded, cited responses

**Current Issue**: Making TWO API calls (one for context, one for analysis)
**Target**: ONE API call with file search tool passed directly to model

---

## ✅ PRE-IMPLEMENTATION VERIFICATION

### Environment Check
```bash
# 1. Verify store exists
echo $STYLE_GUIDES_STORE_NAME
# Expected: fileSearchStores/style-guides-20251109-tgnyrn0h7ewa

# 2. Test file search
node scripts/test-file-search.js

# 3. Verify API key
echo $GEMINI_API_KEY
```

- [ ] STYLE_GUIDES_STORE_NAME is set
- [ ] File search test passes
- [ ] API key is valid
- [ ] Store contains documents

---

## 📝 IMPLEMENTATION STEPS

### STEP 1: Create Tool Configuration (30 min)

**File**: `shared/tools/fileSearchTool.js` (NEW)

```javascript
export function createFileSearchTool(storeName = null) {
  const store = storeName || process.env.STYLE_GUIDES_STORE_NAME;
  if (!store) throw new Error('STYLE_GUIDES_STORE_NAME not configured');
  return { fileSearch: { fileSearchStoreNames: [store] } };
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
```

**Checklist**:
- [ ] File created
- [ ] Functions exported correctly
- [ ] Environment validation works
- [ ] No syntax errors

---

### STEP 2: Create Unified Gemini Client (1 hour)

**File**: `shared/gemini/geminiClient.js` (NEW)

**Key Functions**:
1. `generateWithFileSearch()` - Main entry point
2. `extractCitations()` - Parse grounding metadata
3. `formatGroundingMetadata()` - Structure for database

**Implementation**:
```javascript
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createFileSearchTool } from '../tools/fileSearchTool.js';

export async function generateWithFileSearch(params) {
  const { prompt, imageData, mimeType, model = 'gemini-2.5-flash', enableFileSearch = true } = params;
  
  const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const modelConfig = { model };
  
  if (enableFileSearch) {
    modelConfig.tools = [createFileSearchTool()];
  }
  
  const geminiModel = client.getGenerativeModel(modelConfig);
  const contentParts = [{ text: prompt }];
  
  if (imageData && mimeType) {
    contentParts.push({ inlineData: { mimeType, data: imageData } });
  }
  
  const result = await geminiModel.generateContent({
    contents: [{ role: 'user', parts: contentParts }]
  });
  
  const response = result.response;
  const candidate = response.candidates[0];
  
  return {
    text: response.text(),
    grounding: {
      metadata: candidate.groundingMetadata || null,
      citations: candidate.groundingMetadata?.fileSearchResults || [],
      chunks: candidate.groundingMetadata?.groundingChunks || []
    },
    usage: {
      promptTokens: response.usageMetadata?.promptTokenCount || 0,
      responseTokens: response.usageMetadata?.candidatesTokenCount || 0,
      totalTokens: response.usageMetadata?.totalTokenCount || 0
    }
  };
}

export function extractCitations(groundingMetadata) {
  if (!groundingMetadata?.fileSearchResults) return [];
  return groundingMetadata.fileSearchResults.map((result, index) => ({
    index: index + 1,
    source: result.document?.displayName || 'Unknown',
    excerpt: result.chunk?.text?.substring(0, 500) || '',
    relevanceScore: result.score || 0
  }));
}
```

**Checklist**:
- [ ] File created
- [ ] generateWithFileSearch() works
- [ ] extractCitations() works
- [ ] Error handling added
- [ ] Logging added
- [ ] Test with simple query

**Test**:
```bash
node -e "
import { generateWithFileSearch } from './shared/gemini/geminiClient.js';
const result = await generateWithFileSearch({
  prompt: 'What hairstyles work for oval faces?',
  enableFileSearch: true
});
console.log('Text:', result.text.substring(0, 200));
console.log('Citations:', result.grounding.citations.length);
"
```

---

### STEP 3: Update Analysis Pipeline (45 min)

**File**: `api/analyze.js`

**Changes**:

**DELETE** (lines 116-155):
```javascript
// OLD: Separate file search call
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

**ADD** (lines 116-125):
```javascript
// NEW: Enable file search tool
const fileSearchEnabled = !!(
  process.env.STYLE_GUIDES_STORE_NAME && 
  process.env.FILE_SEARCH_ENABLED !== 'false'
);

if (fileSearchEnabled) {
  console.log('[ANALYSIS] File Search tool enabled - responses will be grounded');
} else {
  console.warn('[ANALYSIS] File Search disabled - using ungrounded analysis');
}

// Prompt already instructs model to use file search tool
// No need for separate RAG call - tool is passed to model
```

**Checklist**:
- [ ] Old code removed (lines 116-155)
- [ ] New code added
- [ ] No breaking changes
- [ ] Imports updated if needed
- [ ] Test analysis endpoint

---

### STEP 4: Update Gemini SDK Call (1 hour)

**File**: `shared/gemini/geminiClientSDK.js`

**Function**: `callGeminiCombinedAnalysis`

**ADD** at top:
```javascript
import { generateWithFileSearch, extractCitations } from './geminiClient.js';
```

**REPLACE** function body:
```javascript
export async function callGeminiCombinedAnalysis({ prompt, imageData, mimeType, faceGeometry }) {
  try {
    console.log('[COMBINED ANALYSIS] Starting with file search grounding');
    
    // Use unified client with file search tool
    const result = await generateWithFileSearch({
      prompt: prompt,
      imageData: imageData,
      mimeType: mimeType,
      model: 'gemini-2.5-flash',
      enableFileSearch: process.env.FILE_SEARCH_ENABLED !== 'false'
    });
    
    // Parse JSON response
    let analysisObject;
    try {
      analysisObject = JSON.parse(result.text);
    } catch (parseError) {
      console.error('[COMBINED ANALYSIS] JSON parse failed:', parseError);
      throw new Error('Invalid JSON response from model');
    }
    
    // Attach grounding metadata
    analysisObject.fileSearchContext = {
      citations: extractCitations(result.grounding.metadata),
      citationCount: result.grounding.citations.length,
      isGrounded: result.grounding.citations.length > 0,
      model: result.model
    };
    
    // Attach usage metadata
    attachUsageMetadata(analysisObject, {
      model: 'gemini-2.5-flash',
      operation: 'combined-analysis',
      promptTokens: result.usage.promptTokens,
      responseTokens: result.usage.responseTokens,
      totalTokens: result.usage.totalTokens
    });
    
    console.log('[COMBINED ANALYSIS] Success:', {
      citationCount: analysisObject.fileSearchContext.citationCount,
      isGrounded: analysisObject.fileSearchContext.isGrounded
    });
    
    return analysisObject;
    
  } catch (error) {
    console.error('[COMBINED ANALYSIS] Error:', error);
    
    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }
    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded');
    }
    
    throw new Error(`Combined analysis failed: ${error.message}`);
  }
}
```

**Checklist**:
- [ ] Import added
- [ ] Function updated
- [ ] Error handling preserved
- [ ] Usage tracking works
- [ ] Logging added
- [ ] Test with real image

---

### STEP 5: Update Prompts (30 min)

**File**: `shared/prompts/combinedAnalysisPrompt.js`

**ADD** at top (after line 12):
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

# PART 1: CLINICAL ANALYSIS (Legacy Format)

## YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. GROUNDED RECOMMENDATIONS - Base on style guide documentation
3. CITED ADVICE - Reference sources for all style recommendations
4. SCIENTIFIC RIGOR - Base on peer-reviewed research and cephalometric data
...
`;
```

**Checklist**:
- [ ] Grounding instructions added
- [ ] Citation format specified
- [ ] Available documentation listed
- [ ] No breaking changes to existing prompt structure
- [ ] Test prompt generates citations

---

### STEP 6: Update Database Schema (15 min)

**File**: `api/analyze.js` (UPDATE enrichedAnalysis object)

**REPLACE** (lines 202-212):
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

**Checklist**:
- [ ] groundingMetadata field added
- [ ] Citations saved to database
- [ ] Backward compatible (null if not grounded)
- [ ] Test database insert

---

### STEP 7: Cleanup Duplicate Files (15 min)

**DELETE**:
- [ ] `shared/gemini/geminiFileSearchClientREST.js` (redundant)

**DEPRECATE** (add warning comment):
- [ ] `shared/gemini/geminiFileSearchClient.js` (add deprecation notice)

**Add to top of geminiFileSearchClient.js**:
```javascript
/**
 * @deprecated Use shared/gemini/geminiClient.js instead
 * This file is kept for backward compatibility only
 * Will be removed in next major version
 */
console.warn('[DEPRECATED] geminiFileSearchClient.js - Use geminiClient.js instead');
```

**Checklist**:
- [ ] REST client deleted
- [ ] Deprecation notice added
- [ ] No imports broken
- [ ] Update imports in other files

---

## 🧪 TESTING CHECKLIST

### Unit Tests

**Create**: `tests/fileSearchIntegration.test.js`

```javascript
import { generateWithFileSearch, extractCitations } from '../shared/gemini/geminiClient.js';
import { validateFileSearchConfig } from '../shared/tools/fileSearchTool.js';

describe('File Search Integration', () => {
  test('Config validation works', () => {
    const config = validateFileSearchConfig();
    expect(config.isValid).toBe(true);
  });
  
  test('Generate with file search returns citations', async () => {
    const result = await generateWithFileSearch({
      prompt: 'What hairstyles work for oval faces?',
      enableFileSearch: true
    });
    expect(result.grounding.citations.length).toBeGreaterThan(0);
  });
  
  test('Citations are properly formatted', async () => {
    const result = await generateWithFileSearch({
      prompt: 'Recommend colors for warm undertones',
      enableFileSearch: true
    });
    const citations = extractCitations(result.grounding.metadata);
    expect(citations[0]).toHaveProperty('source');
    expect(citations[0]).toHaveProperty('excerpt');
  });
});
```

**Run**:
```bash
npm test tests/fileSearchIntegration.test.js
```

- [ ] All unit tests pass
- [ ] Config validation works
- [ ] Citations extracted correctly
- [ ] Error handling works

---

### Integration Tests

**Test Full Pipeline**:
```bash
# 1. Test file search directly
node scripts/test-file-search.js

# 2. Test analysis endpoint
curl -X POST http://localhost:3001/api/analyze \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "imageData": "BASE64_IMAGE_HERE",
    "mimeType": "image/jpeg"
  }'

# 3. Verify response includes citations
# Check response.analysis.fileSearchContext.citations
```

**Checklist**:
- [ ] File search test passes
- [ ] Analysis endpoint works
- [ ] Response includes citations
- [ ] Citations saved to database
- [ ] No errors in logs

---

### Manual Testing

**Test Cases**:

1. **Hairstyle Recommendation**
   - Query: "What hairstyles work for oval faces?"
   - Expected: 2+ citations from style guides
   - Verify: Response mentions specific hairstyles

2. **Color Theory**
   - Query: "What colors suit warm undertones?"
   - Expected: 3+ citations about color theory
   - Verify: Specific color recommendations with hex codes

3. **Grooming Advice**
   - Query: "Essential grooming practices for men"
   - Expected: 2+ citations from grooming guides
   - Verify: Step-by-step recommendations

**Checklist**:
- [ ] All test cases pass
- [ ] Citations are relevant
- [ ] Recommendations match guide content
- [ ] No hallucinations
- [ ] Response quality high

---

## 🚀 DEPLOYMENT CHECKLIST

### Pre-Deployment

- [ ] All tests passing
- [ ] Code review complete
- [ ] No console errors
- [ ] Performance acceptable (<2s increase)
- [ ] Error handling comprehensive
- [ ] Logging added
- [ ] Documentation updated

### Environment Setup

**Add to `.env`**:
```bash
# File Search Configuration
STYLE_GUIDES_STORE_NAME=fileSearchStores/style-guides-20251109-tgnyrn0h7ewa
FILE_SEARCH_ENABLED=true
FILE_SEARCH_MODEL=gemini-2.5-flash
```

- [ ] Environment variables set
- [ ] Store name correct
- [ ] Feature flag configured

### Deployment Steps

1. **Stage 1: Staging Environment**
   ```bash
   # Deploy to staging
   git checkout staging
   git merge feature/file-search-integration
   npm run deploy:staging
   ```
   - [ ] Deployed to staging
   - [ ] Smoke tests pass
   - [ ] Monitor for 24 hours

2. **Stage 2: Canary (5% traffic)**
   ```bash
   # Enable for 5% of users
   FILE_SEARCH_ENABLED=true
   CANARY_PERCENTAGE=5
   ```
   - [ ] Canary deployed
   - [ ] Monitor error rates
   - [ ] Check citation quality
   - [ ] Duration: 2-3 days

3. **Stage 3: Gradual Rollout**
   - [ ] 25% traffic (day 1)
   - [ ] 50% traffic (day 2)
   - [ ] 100% traffic (day 3)

4. **Stage 4: Full Production**
   - [ ] All users enabled
   - [ ] Monitoring stable
   - [ ] No regressions
   - [ ] Documentation updated

---

## 🔧 ROLLBACK PLAN

If issues arise:

```bash
# 1. Disable file search
FILE_SEARCH_ENABLED=false

# 2. Verify fallback works
curl -X POST http://localhost:3001/api/analyze \
  -H "Authorization: Bearer TOKEN" \
  -d '{"imageData": "...", "mimeType": "image/jpeg"}'

# 3. Check logs
tail -f logs/application.log | grep "ANALYSIS"
```

- [ ] Rollback procedure tested
- [ ] Fallback works correctly
- [ ] No data loss
- [ ] Users not impacted

---

## 📊 SUCCESS METRICS

### Performance

- [ ] Latency: ≤2s increase vs baseline
- [ ] API calls: Reduced from 2 to 1
- [ ] Cost: No increase (eliminated duplicate call)
- [ ] Error rate: <1%

### Quality

- [ ] Grounding rate: ≥95% of responses include citations
- [ ] Citation count: Average 3-5 per response
- [ ] Relevance: Citations match query context
- [ ] Accuracy: Recommendations align with guides

### Monitoring

```javascript
// Add to monitoring dashboard
{
  "file_search_metrics": {
    "grounding_rate": "percentage of responses with citations",
    "avg_citations": "average citations per response",
    "latency_p95": "95th percentile latency",
    "error_rate": "percentage of failed requests"
  }
}
```

- [ ] Monitoring dashboard updated
- [ ] Alerts configured
- [ ] Logs searchable
- [ ] Metrics tracked

---

## 📝 FINAL VERIFICATION

### Code Quality

- [ ] No duplicate implementations
- [ ] Centralized configuration
- [ ] Consistent error handling
- [ ] Comprehensive logging
- [ ] Clean code (no commented code)

### Functionality

- [ ] File search tool integrated
- [ ] Citations extracted correctly
- [ ] Grounding metadata saved
- [ ] Prompts updated
- [ ] Fallback works

### Documentation

- [ ] README updated
- [ ] API docs updated
- [ ] Environment guide updated
- [ ] Troubleshooting guide created
- [ ] Team trained

---

## ✅ COMPLETION CRITERIA

**Definition of Done**:
1. ✅ All code changes implemented
2. ✅ All tests passing
3. ✅ Deployed to production
4. ✅ Monitoring shows healthy metrics
5. ✅ Documentation complete
6. ✅ Team trained
7. ✅ No regressions

**Sign-off**:
- [ ] Tech Lead approval
- [ ] QA approval
- [ ] Product approval
- [ ] Security review (if needed)

---

## 🎯 QUICK REFERENCE

### Key Files Modified
1. `shared/tools/fileSearchTool.js` (NEW)
2. `shared/gemini/geminiClient.js` (NEW)
3. `api/analyze.js` (MODIFY lines 116-155)
4. `shared/gemini/geminiClientSDK.js` (MODIFY callGeminiCombinedAnalysis)
5. `shared/prompts/combinedAnalysisPrompt.js` (ADD grounding instructions)

### Key Commands
```bash
# Test file search
node scripts/test-file-search.js

# Test integration
npm test tests/fileSearchIntegration.test.js

# Deploy
npm run deploy:staging
npm run deploy:production
```

### Environment Variables
```bash
STYLE_GUIDES_STORE_NAME=fileSearchStores/style-guides-20251109-tgnyrn0h7ewa
FILE_SEARCH_ENABLED=true
FILE_SEARCH_MODEL=gemini-2.5-flash
```

---

**Status**: READY TO IMPLEMENT ✅
**Estimated Time**: 4-6 hours
**Risk Level**: LOW (backward compatible)
**Breaking Changes**: NONE
