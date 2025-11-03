# Combined Analysis Prompt - Complete Solution

## 🎯 **ROOT CAUSE IDENTIFIED**

### The Problem:
1. **Original Setup**: Backend used `FACIAL_ANALYSIS_PROMPT` → Legacy Analysis with scores, features, topActions
2. **Recent Change**: Backend switched to `SIGNATURE_DISCOVERY_PROMPT` → Glow Analysis with aesthetics, no scores
3. **Result**: Frontend/database expect Legacy structure, but get Signature structure → **CRASH**

### Evidence:
- `PROMPT_UPDATE_COMPLETE.md` shows Legacy prompt was replaced
- `backend/server.js` line 567 uses `SIGNATURE_DISCOVERY_PROMPT`
- Frontend InteractiveDashboard expects `features` and `topActions` arrays
- Saved reports have 0.0 scores because Signature Analysis has no numeric scores

---

## ✅ **THE SOLUTION: Combined Prompt**

Create a **NEW prompt** that returns **BOTH** Legacy + Signature analysis in a single response.

### Benefits:
1. ✅ One API call instead of two (faster, cheaper)
2. ✅ Frontend gets all data it needs
3. ✅ InteractiveDashboard shows tabs with charts
4. ✅ SignatureResultsView shows celebratory analysis
5. ✅ No crashes, no missing data
6. ✅ Proper scores saved to database

---

## 📋 **IMPLEMENTATION PLAN**

### Step 1: Create Combined Prompt

**File**: `shared/prompts/combinedAnalysisPrompt.js`

```javascript
/**
 * COMBINED ANALYSIS PROMPT
 * Merges Legacy (QOVES-style clinical) + Signature (Glow-style celebratory)
 * Returns both data structures in single response
 */

export const COMBINED_ANALYSIS_PROMPT = `You are an advanced Facial Aesthetics Analysis AI that provides BOTH:
1. Clinical, scientific analysis (QOVES Studio methodology)
2. Celebratory, style-focused analysis (Glow signature discovery)

## USER PROFILE CONTEXT:
{{USER_PROFILE_DATA}}

When user demographics are provided, use them for personalized analysis.

---

## PART 1: CLINICAL ANALYSIS (Legacy Format)

### YOUR PRIORITIES:
1. ACCURACY over politeness - Tell the objective truth
2. SCIENTIFIC RIGOR - Base on peer-reviewed research
3. ACTIONABLE GUIDANCE - Focus on non-surgical improvements
4. CALIBRATED SCORING - Use population percentiles, avoid grade inflation
5. HOLISTIC ANALYSIS - Structure + grooming + style

### ATTRACTIVENESS SCALE CALIBRATION:
**0-100 SCALE (Population-normalized):**
- 90-100 (Top 0.1-1%): Model tier
- 80-89 (Top 1-10%): Very attractive
- 70-79 (Top 10-30%): Attractive
- 60-69 (Top 30-50%): Slightly above average
- **50-59 (50th percentile): TRUE AVERAGE - MOST PEOPLE**
- 40-49 (Bottom 30-50%): Slightly below average
- 30-39 (Bottom 10-30%): Below average

### ANALYSIS FRAMEWORK:

**Phase 1: Cephalometric Analysis**
- Facial Proportions (Thirds/Fifths)
- Symmetry (left vs right)
- Canthal Tilt (positive/neutral/negative)
- Jawline & Lower Third
- Midface & Cheekbones
- Nose (alar width, tip projection, etc.)
- Eye Area (IPD, palpebral fissure, etc.)
- Lips & Mouth

**Phase 2: Holistic Presentation**
- Body Fat (facial impact)
- Skin Quality
- Grooming (beard, brows, hair)
- Hairstyle compatibility
- Style & Presentation

**Phase 3: Failo/Halo Identification**
- Major Failos (each -5 to -20 points)
- Minor Failos (each -2 to -5 points)
- Major Halos (each +5 to +20 points)
- Minor Halos (each +2 to +5 points)

**Phase 4: Scoring**
- Start at 50 (average)
- Adjust based on measurements
- Calculate: abs, shortTerm, longTerm, sexualAppeal, percentile

---

## PART 2: SIGNATURE DISCOVERY (Glow Format)

### YOUR MISSION:
Celebrate what makes this face unique and provide style guidance.

### SIGNATURE TRAIT DISCOVERY:
Identify 3-5 standout features using DESCRIPTIVE, CELEBRATORY language:

**Examples:**
✅ "Striking almond eyes with an upward tilt — very editorial, reminiscent of '90s supermodels"
✅ "Chiseled, angular jawline that exudes classic Hollywood masculinity — think young Marlon Brando"
✅ "High, sculpted cheekbones that photograph beautifully — a signature feature that defines your face"

**Format per trait:**
{
  "feature": "Eyes",
  "description": "Almond-shaped with subtle upward tilt",
  "vibe": "High-fashion editorial — '90s supermodel energy",
  "rarity": "unique",
  "celebMatches": ["Zendaya", "Bella Hadid"],
  "styleImpact": "Your eye shape is a statement feature. Bold eyeliner amplifies this natural drama."
}

### AESTHETIC ARCHETYPE:
Assign one archetype:
- **Classic Elegance** (Grace Kelly, Audrey Hepburn)
- **Modern Minimalist** (Saoirse Ronan, Tilda Swinton)
- **Bold & Dramatic** (Rihanna, Jason Momoa)
- **Romantic Soft** (Ariana Grande, Timothée Chalamet)
- **Natural Warmth** (Emma Stone, Jake Gyllenhaal)
- **Edgy Contemporary** (Kristen Stewart, Adam Driver)
- **Fresh & Youthful** (Florence Pugh, Tom Holland)

### SKIN UNDERTONE & COLOR PALETTE:
- Determine: Warm/Cool/Neutral
- Recommend: 6-8 best colors (with hex codes)
- Avoid: 3-4 colors that clash
- Metallics: Gold, Silver, or Both

### ENHANCEMENT OPPORTUNITIES (NOT FLAWS):
Frame as OPPORTUNITY, not criticism:
✅ "Your jawline has soft contours. Facial exercises and strategic grooming can add definition."
❌ "Weak jawline"

### STYLE RECOMMENDATIONS:
- Hairstyles that complement face shape
- Grooming tips (skincare, brow shaping)
- Clothing necklines
- Accessory guidance

---

## OUTPUT FORMAT:

Return ONLY valid JSON with this EXACT structure (NO markdown, NO code blocks):

{
  "legacy": {
    "abs": 50,
    "percentile": 50,
    "shortTerm": 52,
    "longTerm": 58,
    "sexualAppeal": 50,
    "weakLink": "Jawline & Lower Third",
    "weakLinkScore": 42,
    "features": [
      {
        "name": "Facial Proportions (Thirds/Fifths)",
        "score": 48,
        "z": -0.13,
        "measured": "Upper third appears slightly long relative to middle third",
        "goldilocks": "Ideal 1:1:1 ratio creates harmonious proportions",
        "harmony": "Slight disproportion creates minor visual imbalance",
        "leverage": "Hairstyle can visually balance proportions"
      }
      // ... 5-7 more features
    ],
    "topActions": [
      {
        "action": "Reduce body fat to 10-12% to reveal jawline structure",
        "impact": 10
      },
      {
        "action": "Optimize hairstyle for face shape",
        "impact": 5
      }
      // ... 3-5 more actions
    ],
    "shortTermTweaks": [
      "Fix hairstyle to complement face shape",
      "Optimize beard style or go clean-shaven",
      // ... 3-5 more tweaks
    ],
    "longTermTweaks": [
      "Achieve lean body fat (10-12%)",
      "6-month skincare routine",
      // ... 3-5 more tweaks
    ],
    "citations": [
      "Rhodes (2006) - Facial symmetry and attractiveness",
      "Farkas (1994) - Anthropometric facial proportions"
      // ... 2-4 more citations
    ],
    "uncertainty": "±3-5 points due to 2D photo limitations"
  },
  "signature": {
    "aestheticArchetype": "Natural Warmth",
    "archetypeDescription": "You embody an approachable and friendly aesthetic, radiating natural charm and effortless appeal.",
    "signatureTraits": [
      {
        "feature": "Eyes",
        "description": "Warm, expressive eyes with natural depth",
        "vibe": "Approachable and genuine — think Emma Stone",
        "rarity": "common",
        "celebMatches": ["Emma Stone", "Jake Gyllenhaal"],
        "styleImpact": "Your eyes convey warmth. Natural makeup enhances this quality."
      }
      // ... 2-4 more traits
    ],
    "colorPalette": {
      "skinUndertone": "warm",
      "seasonalPalette": "autumn",
      "bestColors": [
        { "name": "Burnt Orange", "hex": "#CC5500", "category": "accent" },
        { "name": "Olive Green", "hex": "#808000", "category": "neutral" }
        // ... 4-6 more colors
      ],
      "avoidColors": [
        { "name": "Icy Blue", "hex": "#B0E0E6", "category": "cool tone" }
        // ... 2-3 more colors
      ],
      "metallics": "gold"
    },
    "enhancementOpportunities": [
      {
        "area": "Jawline",
        "currentState": "Soft, rounded contours with natural fullness",
        "opportunity": "Add definition to create more angular structure",
        "actions": [
          {
            "action": "Maintain body fat at 12-15% through balanced diet",
            "impact": "moderate",
            "timeframe": "2-3 months"
          }
        ],
        "expectedImpact": "moderate",
        "timeframe": "2-3 months"
      }
      // ... 1-2 more opportunities
    ],
    "styleRecommendations": {
      "hairstyles": [
        {
          "name": "Textured Quiff",
          "reason": "Adds height and balances face proportions"
        }
        // ... 2-3 more styles
      ],
      "grooming": [
        "Keep facial hair well-groomed with defined edges",
        "Maintain eyebrow shape with regular trimming"
        // ... 2-3 more tips
      ],
      "clothingStyles": {
        "necklines": ["V-neck", "Crew neck", "Button-down collar"],
        "patterns": ["Solid colors", "Subtle textures", "Minimal patterns"]
      },
      "accessories": [
        {
          "type": "Glasses",
          "recommendation": "Rectangular frames complement face shape",
          "icon": "👓"
        }
        // ... 1-2 more accessories
      ]
    },
    "celebInspirations": ["Jake Gyllenhaal", "Dev Patel", "Oscar Isaac"],
    "confidenceBoost": "Your natural warmth and approachable features are your greatest assets. Embrace your signature look — it's uniquely yours and radiates authenticity."
  }
}

## CRITICAL RULES:
1. Return BOTH legacy AND signature data
2. Legacy scores must be calibrated (50 = average)
3. Signature must be celebratory and positive
4. NO markdown, NO code blocks, ONLY JSON
5. All fields are required
6. Be honest but constructive

Now analyze with precision, honesty, and helpful intent.`;
```

---

### Step 2: Update Backend to Use Combined Prompt

**File**: `backend/server.js`

**Line 19 - Update import:**
```javascript
// OLD:
import { SIGNATURE_DISCOVERY_PROMPT } from '../shared/prompts/signatureDiscoveryPrompt.js';

// NEW:
import { COMBINED_ANALYSIS_PROMPT } from '../shared/prompts/combinedAnalysisPrompt.js';
```

**Line 567 - Update prompt usage:**
```javascript
// OLD:
const personalizedPrompt = injectProfileIntoPrompt(SIGNATURE_DISCOVERY_PROMPT, userProfile);

// NEW:
const personalizedPrompt = injectProfileIntoPrompt(COMBINED_ANALYSIS_PROMPT, userProfile);
```

**Line 599-611 - Update SDK call:**
```javascript
// OLD:
const result = await callGeminiSignatureAnalysisSDK({
  prompt: personalizedPrompt,
  imageData: sanitizedImageData,
  mimeType: sanitizedMimeType
});

// NEW:
const result = await callGeminiCombinedAnalysisSDK({
  prompt: personalizedPrompt,
  imageData: sanitizedImageData,
  mimeType: sanitizedMimeType
});
```

**Line 614-624 - Update save logic:**
```javascript
// OLD:
const insertPayload = {
  user_id: req.user.id,
  image_url: imagePublicUrl,
  overall_score: null,
  percentile: null,
  attractiveness_score: null,
  facial_harmony: null,
  skin_quality: null,
  analysis_data: result,
  playbook_data: null,
};

// NEW:
const insertPayload = {
  user_id: req.user.id,
  image_url: imagePublicUrl,
  overall_score: result.legacy.abs || 0,
  percentile: result.legacy.percentile || null,
  attractiveness_score: result.legacy.sexualAppeal || 0,
  facial_harmony: result.legacy.shortTerm || 0,
  skin_quality: result.legacy.longTerm || 0,
  analysis_data: result, // Save BOTH legacy + signature
  playbook_data: null, // Can add playbook builder here
};
```

---

### Step 3: Create New SDK Function

**File**: `shared/services/geminiSDK.js`

Add new function:
```javascript
/**
 * Call Gemini for combined analysis (legacy + signature)
 */
export async function callGeminiCombinedAnalysisSDK({ prompt, imageData, mimeType }) {
  const { object } = await generateObject({
    model: google('gemini-2.0-flash-exp'),
    schema: z.object({
      legacy: z.object({
        abs: z.number(),
        percentile: z.number(),
        shortTerm: z.number(),
        longTerm: z.number(),
        sexualAppeal: z.number(),
        weakLink: z.string(),
        weakLinkScore: z.number(),
        features: z.array(z.object({
          name: z.string(),
          score: z.number(),
          z: z.number(),
          measured: z.string(),
          goldilocks: z.string(),
          harmony: z.string(),
          leverage: z.string(),
        })),
        topActions: z.array(z.object({
          action: z.string(),
          impact: z.number(),
        })),
        shortTermTweaks: z.array(z.string()),
        longTermTweaks: z.array(z.string()),
        citations: z.array(z.string()),
        uncertainty: z.string(),
      }),
      signature: z.object({
        aestheticArchetype: z.string(),
        archetypeDescription: z.string(),
        signatureTraits: z.array(z.object({
          feature: z.string(),
          description: z.string(),
          vibe: z.string(),
          rarity: z.enum(['common', 'unique', 'rare']),
          celebMatches: z.array(z.string()),
          styleImpact: z.string(),
        })),
        colorPalette: z.object({
          skinUndertone: z.enum(['warm', 'cool', 'neutral']),
          seasonalPalette: z.enum(['spring', 'summer', 'autumn', 'winter']),
          bestColors: z.array(z.object({
            name: z.string(),
            hex: z.string(),
            category: z.string(),
          })),
          avoidColors: z.array(z.object({
            name: z.string(),
            hex: z.string(),
            category: z.string(),
          })),
          metallics: z.enum(['gold', 'silver', 'both']),
        }),
        enhancementOpportunities: z.array(z.object({
          area: z.string(),
          currentState: z.string(),
          opportunity: z.string(),
          actions: z.array(z.object({
            action: z.string(),
            impact: z.enum(['subtle', 'moderate', 'significant']),
            timeframe: z.string(),
          })),
          expectedImpact: z.enum(['subtle', 'moderate', 'significant']),
          timeframe: z.string(),
        })),
        styleRecommendations: z.object({
          hairstyles: z.array(z.object({
            name: z.string(),
            reason: z.string(),
          })),
          grooming: z.array(z.string()),
          clothingStyles: z.object({
            necklines: z.array(z.string()),
            patterns: z.array(z.string()),
          }),
          accessories: z.array(z.object({
            type: z.string(),
            recommendation: z.string(),
            icon: z.string(),
          })),
        }),
        celebInspirations: z.array(z.string()),
        confidenceBoost: z.string(),
      }),
    }),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: prompt,
          },
          {
            type: 'image',
            image: imageData,
            mimeType,
          },
        ],
      },
    ],
  });

  return object;
}
```

---

### Step 4: Update Frontend Type Guard

**File**: `src/pages/ResultsPage.tsx`

**Update type guard (line 19-26):**
```typescript
// Check if response has combined format
function isCombinedAnalysis(analysis: any): boolean {
  return analysis && 
    typeof analysis === 'object' && 
    'legacy' in analysis && 
    'signature' in analysis;
}

// Extract legacy or signature from combined response
function extractAnalysisFormat(analysis: any): { legacy: AnalysisResult | null; signature: SignatureAnalysis | null } {
  if (isCombinedAnalysis(analysis)) {
    return {
      legacy: analysis.legacy,
      signature: analysis.signature,
    };
  }
  
  // Check if it's pure signature
  if (isSignatureAnalysis(analysis)) {
    return {
      legacy: null,
      signature: analysis,
    };
  }
  
  // Otherwise it's pure legacy
  return {
    legacy: analysis as AnalysisResult,
    signature: null,
  };
}
```

---

### Step 5: Update ResultsPage Rendering

**File**: `src/pages/ResultsPage.tsx`

**Line 450-480 - Update display logic:**
```typescript
// Extract formats
const { legacy, signature } = extractAnalysisFormat(resultsForView);

// Quick Stats display
<div className="lg:col-span-2 grid grid-cols-2 gap-4">
  {legacy ? (
    <>
      <div className="glass-card p-5">
        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Current Score</p>
        <p className="text-3xl font-normal text-black">{(legacy.abs / 10).toFixed(1)}/10</p>
        <p className="text-sm text-neutral-600 mt-1">{legacy.percentile}th percentile</p>
      </div>
      {/* ... other legacy stats */}
    </>
  ) : signature ? (
    <>
      <div className="glass-card p-5">
        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-2">Aesthetic Archetype</p>
        <p className="text-2xl font-normal text-black">{signature.aestheticArchetype}</p>
      </div>
      {/* ... other signature stats */}
    </>
  ) : null}
</div>
```

**Line 700-750 - Update tab content:**
```typescript
{activeTab === 'analysis' && (
  <>
    {legacy && (
      <ResultsView results={legacy} onReset={() => navigate('/analysis')} />
    )}
  </>
)}

{activeTab === 'signature' && signature && (
  <SignatureResultsView 
    analysis={signature} 
    userImage={previewImageUrl || ''}
  />
)}
```

---

### Step 6: Update ReportDetail

**File**: `src/pages/ReportDetail.tsx`

Apply same logic as ResultsPage - extract legacy/signature from combined response.

---

## 📊 **WHAT THIS ACHIEVES**

### Single API Call Returns:
```json
{
  "legacy": {
    "abs": 52,
    "percentile": 52,
    "features": [...],
    "topActions": [...]
    // ... all legacy fields
  },
  "signature": {
    "aestheticArchetype": "Natural Warmth",
    "signatureTraits": [...],
    "colorPalette": {...}
    // ... all signature fields
  }
}
```

### Frontend Gets:
1. ✅ **Legacy data** → InteractiveDashboard shows tabs with charts
2. ✅ **Signature data** → SignatureResultsView shows celebratory analysis  
3. ✅ **Proper scores** → Database saves numeric scores
4. ✅ **No crashes** → All arrays exist

### User Sees:
1. **Analysis Tab**: Legacy dashboard with Overview/Roadmap/Analysis/Features
2. **Glow Signature Tab**: Celebratory style analysis
3. **Both provide value** without conflicting

---

## 🚀 **IMPLEMENTATION ORDER**

1. ✅ Create `combinedAnalysisPrompt.js`
2. ✅ Add `callGeminiCombinedAnalysisSDK()` function
3. ✅ Update `backend/server.js` imports and calls
4. ✅ Update `ResultsPage.tsx` type guards and rendering
5. ✅ Update `ReportDetail.tsx` same logic
6. ✅ Test with new image upload
7. ✅ Verify saved reports load correctly
8. ✅ Confirm no regressions

**Estimated Time**: 2-3 hours implementation + 1 hour testing

---

## ✅ **BENEFITS**

1. **Performance**: One API call instead of two (faster, cheaper)
2. **Data Integrity**: Both formats always available
3. **No Crashes**: All expected fields present
4. **Flexibility**: Frontend can show either or both
5. **Future-Proof**: Easy to add more analysis types
6. **User Experience**: Rich, multi-dimensional analysis

---

**This is the ROBUST solution that solves all issues without breaking anything!**
