# Gemini 2.5 Flash Image (Nano Banana) Implementation Guide

## 🎯 **Executive Summary**

Integrate Google's **Gemini 2.5 Flash Image** (codename: Nano Banana) - the world's top-rated image editing AI model - to generate photorealistic before/after transformations showing users their potential appearance after implementing facial improvement recommendations.

### **What is Nano Banana?**
- State-of-the-art image editing model that maintains facial identity while making targeted improvements
- Preserves character consistency (unlike competitors that distort faces)
- Cost: $0.039 per image ($30/1M tokens, 1290 tokens/image)
- Available via Gemini API, OpenRouter.ai, fal.ai

---

## 📋 **Implementation Progress**

### ✅ **Completed**
- [x] Database schema (`database/transformation_images_schema.sql`)
- [x] Prompt engineering utility (`backend/utils/imagePromptBuilder.js`)

### 🚧 **Next Steps** (Follow this order)

---

## **STEP 1: Database Setup**

### Run in Supabase SQL Editor:

```sql
-- Run this file:
-- database/transformation_images_schema.sql
```

This creates:
- `transformation_images` table for storing generated images
- Usage tracking columns in `user_profiles` (credits_used, tier)
- Helper functions `check_transformation_credits()` and `increment_transformation_usage()`

**Verify:**
```sql
-- Check tables exist
SELECT * FROM transformation_images LIMIT 1;

-- Test credit checking
SELECT * FROM check_transformation_credits('your-user-id-here');
```

---

## **STEP 2: Backend API Endpoint**

### File to Create: `backend/server.js` (Add this endpoint)

<details>
<summary>📄 Click to expand `/api/generate-transformation` endpoint code</summary>

```javascript
import { buildTransformationPrompt, validateAnalysisForTransformation } from './utils/imagePromptBuilder.js';

// Gemini 2.5 Flash Image API URL
const GEMINI_IMAGE_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent';

// Rate limiting for transformation generation (expensive operation)
const transformationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 transformations per hour per IP
  message: 'Too many transformation requests, please try again later.',
});

/**
 * POST /api/generate-transformation
 * Generate before/after transformation using Gemini 2.5 Flash Image
 */
app.post('/api/generate-transformation', authenticateUser, transformationLimiter, async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { imageData, mimeType, analysisResults, reportId } = req.body;
    
    // Validate inputs
    if (!imageData || !mimeType || !analysisResults) {
      return res.status(400).json({ 
        error: 'Missing required fields: imageData, mimeType, analysisResults',
        code: 'MISSING_FIELDS'
      });
    }
    
    // Validate image data
    validateImageData(imageData);
    
    // Check if user has credits remaining
    const { data: creditCheck, error: creditError } = await supabase
      .rpc('check_transformation_credits', { p_user_id: req.user.id });
    
    if (creditError) {
      throw new Error('Failed to check transformation credits');
    }
    
    if (!creditCheck[0].can_generate) {
      return res.status(429).json({
        error: 'Daily transformation limit reached. Upgrade to Premium for more credits.',
        code: 'CREDITS_EXHAUSTED',
        creditsRemaining: 0
      });
    }
    
    // Validate analysis results for transformation
    const validation = validateAnalysisForTransformation(analysisResults);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.reason,
        code: 'INVALID_ANALYSIS'
      });
    }
    
    // Strip EXIF and sanitize image
    console.log('[TRANSFORMATION] Stripping EXIF from original image');
    const processed = await processImageForAnalysis(imageData, mimeType);
    const sanitizedImageData = processed.base64;
    const sanitizedMimeType = processed.mimeType;
    
    // Build transformation prompt
    const { prompt, appliedFeatures, improvementsCount } = buildTransformationPrompt(analysisResults);
    
    console.log('[TRANSFORMATION] Generating transformation with prompt:', {
      userId: req.user.id,
      appliedFeatures,
      improvementsCount
    });
    
    // Call Gemini 2.5 Flash Image API
    const requestBody = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: sanitizedMimeType,
                data: sanitizedImageData,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3, // Lower for more consistent edits
        maxOutputTokens: 2048,
        responseModalities: ['Image'], // Image only (no text)
      },
    };
    
    const response = await fetch(`${GEMINI_IMAGE_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      logSecurityEvent('gemini_image_api_error', {
        status: response.status,
        error: errorData,
      }, req.user.id);
      
      throw new Error('Transformation generation service unavailable');
    }
    
    const data = await response.json();
    
    // Extract generated image from response
    let generatedImageBase64 = null;
    
    if (data.candidates?.[0]?.content?.parts) {
      for (const part of data.candidates[0].content.parts) {
        if (part.inline_data?.data) {
          generatedImageBase64 = part.inline_data.data;
          break;
        }
      }
    }
    
    if (!generatedImageBase64) {
      throw new Error('No image returned from transformation service');
    }
    
    const generationDuration = Date.now() - startTime;
    
    // Save transformation to database
    const { data: savedTransformation, error: saveError } = await supabase
      .from('transformation_images')
      .insert({
        user_id: req.user.id,
        report_id: reportId || null,
        original_image: sanitizedImageData,
        generated_image: generatedImageBase64,
        applied_improvements: appliedFeatures,
        generation_prompt: prompt,
        generation_duration_ms: generationDuration,
        cost_cents: 3.90, // $0.039
        model_version: 'gemini-2.5-flash-image'
      })
      .select()
      .single();
    
    if (saveError) {
      console.error('Failed to save transformation:', saveError);
      // Continue anyway - don't fail the request
    }
    
    // Increment user's usage counter
    const { error: incrementError } = await supabase
      .rpc('increment_transformation_usage', { p_user_id: req.user.id });
    
    if (incrementError) {
      console.error('Failed to increment usage:', incrementError);
    }
    
    // Get updated credits
    const { data: updatedCredits } = await supabase
      .rpc('check_transformation_credits', { p_user_id: req.user.id });
    
    logSecurityEvent('transformation_generated', {
      appliedFeatures,
      durationMs: generationDuration,
      creditsRemaining: updatedCredits?.[0]?.credits_remaining || 0
    }, req.user.id);
    
    res.json({
      success: true,
      generatedImage: generatedImageBase64,
      appliedImprovements: appliedFeatures,
      generationDuration,
      creditsRemaining: updatedCredits?.[0]?.credits_remaining || 0,
      transformationId: savedTransformation?.id
    });
    
  } catch (error) {
    console.error('Transformation error:', error);
    logSecurityEvent('transformation_failed', {
      error: error.message,
    }, req.user?.id);
    
    res.status(500).json({ 
      error: 'Failed to generate transformation. Please try again.',
      code: 'TRANSFORMATION_FAILED'
    });
  }
});
```

</details>

---

## **STEP 3: Frontend Transformation Service**

### File to Create: `src/services/transformationService.ts`

<details>
<summary>📄 Click to expand transformation service code</summary>

```typescript
import { supabase } from './supabaseClient';
import { AnalysisResult } from './geminiService';

const API_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

export interface TransformationResult {
  success: boolean;
  generatedImage: string; // base64
  appliedImprovements: string[];
  generationDuration: number;
  creditsRemaining: number;
  transformationId?: string;
  error?: string;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }
  
  return session.access_token;
}

/**
 * Convert File to base64
 */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = error => reject(error);
  });
}

/**
 * Generate transformation from original image + analysis results
 */
export async function generateTransformation(
  imageFile: File,
  analysisResults: AnalysisResult,
  reportId?: string
): Promise<TransformationResult> {
  try {
    const token = await getAuthToken();
    const base64Image = await fileToBase64(imageFile);
    
    const response = await fetch(`${API_URL}/api/generate-transformation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageData: base64Image,
        mimeType: imageFile.type,
        analysisResults,
        reportId,
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      if (response.status === 429) {
        throw new Error('Daily transformation limit reached. Upgrade to Premium for 50 transformations per day!');
      } else if (response.status === 401) {
        throw new Error('Session expired. Please sign in again.');
      } else {
        throw new Error(errorData.error || 'Failed to generate transformation');
      }
    }
    
    const result = await response.json();
    return result;
    
  } catch (error) {
    console.error('Transformation generation error:', error);
    
    if (error instanceof Error) {
      return {
        success: false,
        generatedImage: '',
        appliedImprovements: [],
        generationDuration: 0,
        creditsRemaining: 0,
        error: error.message
      };
    }
    
    return {
      success: false,
      generatedImage: '',
      appliedImprovements: [],
      generationDuration: 0,
      creditsRemaining: 0,
      error: 'Failed to generate transformation'
    };
  }
}

/**
 * Check user's remaining transformation credits
 */
export async function checkTransformationCredits(): Promise<{creditsRemaining: number; canGenerate: boolean}> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    
    const { data, error } = await supabase
      .rpc('check_transformation_credits', { p_user_id: user.id });
    
    if (error) throw error;
    
    return {
      creditsRemaining: data[0].credits_remaining,
      canGenerate: data[0].can_generate
    };
  } catch (error) {
    console.error('Failed to check credits:', error);
    return { creditsRemaining: 0, canGenerate: false };
  }
}
```

</details>

---

## **STEP 4: Before/After Slider Component**

### File to Create: `src/components/TransformationView.tsx`

<details>
<summary>📄 Click to expand TransformationView component (React)</summary>

```typescript
import { useState } from 'react';

interface TransformationViewProps {
  beforeImage: string; // base64
  afterImage: string; // base64
  appliedImprovements: string[];
  onDownload?: () => void;
  onRegenerate?: () => void;
}

export function TransformationView({
  beforeImage,
  afterImage,
  appliedImprovements,
  onDownload,
  onRegenerate
}: TransformationViewProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };
  
  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);
  
  const downloadComparison = () => {
    // Create canvas and combine images
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const img1 = new Image();
    const img2 = new Image();
    
    img1.src = `data:image/jpeg;base64,${beforeImage}`;
    img2.src = `data:image/jpeg;base64,${afterImage}`;
    
    Promise.all([
      new Promise((res) => { img1.onload = res; }),
      new Promise((res) => { img2.onload = res; })
    ]).then(() => {
      canvas.width = img1.width * 2;
      canvas.height = img1.height;
      
      ctx.drawImage(img1, 0, 0);
      ctx.drawImage(img2, img1.width, 0);
      
      // Add labels
      ctx.font = '30px Arial';
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 3;
      
      ctx.strokeText('BEFORE', 20, 50);
      ctx.fillText('BEFORE', 20, 50);
      
      ctx.strokeText('AFTER', img1.width + 20, 50);
      ctx.fillText('AFTER', img1.width + 20, 50);
      
      // Download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'transformation-comparison.jpg';
          a.click();
          URL.revokeObjectURL(url);
        }
      }, 'image/jpeg', 0.95);
    });
    
    if (onDownload) onDownload();
  };
  
  return (
    <div className="transformation-container max-w-4xl mx-auto p-6">
      <h3 className="text-2xl font-bold mb-4">✨ Your Transformation Preview</h3>
      
      {/* Before/After Slider */}
      <div 
        className="relative w-full aspect-square rounded-2xl overflow-hidden cursor-ew-resize select-none"
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* After Image (Full) */}
        <img 
          src={`data:image/jpeg;base64,${afterImage}`}
          alt="After Transformation"
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
        
        {/* Before Image (Clipped) */}
        <div 
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
        >
          <img 
            src={`data:image/jpeg;base64,${beforeImage}`}
            alt="Before Transformation"
            className="w-full h-full object-cover"
            draggable={false}
          />
        </div>
        
        {/* Slider Line */}
        <div 
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </div>
        </div>
        
        {/* Labels */}
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          BEFORE
        </div>
        <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          AFTER
        </div>
      </div>
      
      {/* Applied Improvements */}
      <div className="mt-6 bg-blue-50 rounded-xl p-4">
        <h4 className="font-semibold mb-3">✓ Applied Enhancements:</h4>
        <div className="flex flex-wrap gap-2">
          {appliedImprovements.map((improvement, idx) => (
            <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
              {improvement}
            </span>
          ))}
        </div>
      </div>
      
      {/* Actions */}
      <div className="mt-6 flex gap-4">
        <button 
          onClick={downloadComparison}
          className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold shadow-lg hover:bg-primary-700 transition-colors"
        >
          💾 Download Comparison
        </button>
        
        {onRegenerate && (
          <button 
            onClick={onRegenerate}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
          >
            🔄 Try Different Edits
          </button>
        )}
      </div>
      
      <p className="mt-4 text-sm text-gray-500 text-center">
        This is an AI-generated preview showing potential improvements. Results may vary with actual changes.
      </p>
    </div>
  );
}
```

</details>

---

## **STEP 5: Update ResultsPage to Show Transformation Button**

### Modify: `src/pages/ResultsPage.tsx`

Add this above the existing `ResultsView`:

```typescript
import { useState } from 'react';
import { generateTransformation, checkTransformationCredits } from '../services/transformationService';
import { TransformationView } from '../components/TransformationView';

export function ResultsPage() {
  // ... existing code ...
  
  const [showTransformation, setShowTransformation] = useState(false);
  const [transformationData, setTransformationData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);
  
  // Original image file (you'll need to store this in location.state or context)
  const originalImageFile = location.state?.originalImage;
  
  // Check credits on mount
  useEffect(() => {
    checkTransformationCredits().then(({ creditsRemaining }) => {
      setCreditsRemaining(creditsRemaining);
    });
  }, []);
  
  const handleGenerateTransformation = async () => {
    if (!results || !originalImageFile) {
      alert('Missing required data');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      const result = await generateTransformation(
        originalImageFile,
        results,
        saved ? undefined : undefined // Add reportId if saved
      );
      
      if (result.success) {
        setTransformationData(result);
        setShowTransformation(true);
        setCreditsRemaining(result.creditsRemaining);
      } else {
        alert(result.error || 'Failed to generate transformation');
      }
    } catch (error) {
      console.error('Transformation error:', error);
      alert('Failed to generate transformation. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };
  
  if (!results) {
    // ... existing no results UI ...
  }
  
  return (
    <div>
      {/* Existing saved notification */}
      
      {!showTransformation && (
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl p-6 mb-6">
            <h3 className="text-xl font-bold mb-2">✨ See Your Transformation</h3>
            <p className="text-gray-700 mb-4">
              Generate a photorealistic preview showing how you'd look after implementing these improvements!
            </p>
            
            <button
              onClick={handleGenerateTransformation}
              disabled={isGenerating || creditsRemaining === 0}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>🔄 Generating Transformation...</>
              ) : creditsRemaining === 0 ? (
                <>🔒 Daily Limit Reached - Upgrade to Premium</>
              ) : (
                <>✨ Visualize Your Potential ({creditsRemaining} credits left today)</>
              )}
            </button>
            
            {creditsRemaining !== null && creditsRemaining < 2 && (
              <p className="mt-3 text-sm text-orange-600">
                ⚠️ Limited credits remaining. <a href="/upgrade" className="underline font-semibold">Upgrade to Premium</a> for 50/day!
              </p>
            )}
          </div>
        </div>
      )}
      
      {showTransformation && transformationData && originalImageFile && (
        <TransformationView
          beforeImage={transformationData.originalImage}
          afterImage={transformationData.generatedImage}
          appliedImprovements={transformationData.appliedImprovements}
          onRegenerate={() => {
            setShowTransformation(false);
            setTransformationData(null);
          }}
        />
      )}
      
      {!showTransformation && <ResultsView results={results} onReset={() => navigate('/upload')} />}
    </div>
  );
}
```

---

## **STEP 6: Environment Variables**

### Update: `backend/.env` (DO NOT COMMIT)

```bash
# Existing variables...
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_service_key_here

# NEW: Image generation model
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
GEMINI_IMAGE_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent
```

### Update: `backend/.env.example`

```bash
# Add this line:
# Gemini 2.5 Flash Image API (for transformation generation)
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
```

---

## **STEP 7: Testing Checklist**

### Manual Testing:

1. **Database Setup:**
```sql
-- Run in Supabase SQL Editor
\i database/transformation_images_schema.sql

-- Verify
SELECT * FROM transformation_images LIMIT 1;
SELECT * FROM user_profiles;
```

2. **Backend Testing:**
```bash
cd backend
npm install # If needed
node server.js

# Test endpoint (using curl or Postman):
curl -X POST http://localhost:3001/api/generate-transformation \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "imageData": "BASE64_IMAGE_HERE",
    "mimeType": "image/jpeg",
    "analysisResults": {...}
  }'
```

3. **Frontend Testing:**
```bash
npm run dev
# Navigate to /results after analysis
# Click "✨ Visualize Your Potential"
# Wait 10-20 seconds
# Verify before/after slider works
```

4. **Test Cases:**
   - [ ] Free tier: 2 transformations/day works
   - [ ] 3rd transformation shows "upgrade" message
   - [ ] Credits reset at midnight
   - [ ] Slider works smoothly
   - [ ] Download creates side-by-side comparison
   - [ ] Facial identity preserved (compare faces)
   - [ ] Works with diverse ethnicities/ages/genders

---

## **Cost & Scaling Considerations**

### Per-User Costs:
- **Free Tier:** 2 images/day = $0.078/user/day max
- **Premium Tier:** 50 images/day = $1.95/user/day max

### Monthly Costs (1000 users):
- **Free:** $2,340/month ($0.078 × 1000 × 30)
- **Premium:** $58,500/month ($1.95 × 1000 × 30)

### Optimization Strategies:
1. **Caching:** Store generated images, don't regenerate same analysis
2. **Rate Limiting:** Already implemented (10/hour per IP)
3. **Premium Upsells:** Limit free tier aggressively to drive conversions
4. **Bulk Discounts:** Negotiate with Google for volume discounts
5. **Alternative Providers:** OpenRouter.ai or fal.ai for redundancy

---

## **Next Features (Phase 2)**

- [ ] **A/B Intensity Options:** Generate 3 versions (subtle/moderate/bold)
- [ ] **Multi-Turn Editing:** Allow iterative refinements
- [ ] **Before/After Gallery:** Show past transformations in profile
- [ ] **Social Sharing:** Twitter/Instagram integration
- [ ] **Affiliate Product Matching:** Recommend skincare/tools based on improvements
- [ ] **Progress Tracking:** Upload new photos to compare over time

---

## **Troubleshooting**

### Issue: "Transformation service unavailable"
- **Check:** Gemini API key is valid
- **Check:** API endpoint URL is correct
- **Check:** Rate limits not exceeded

### Issue: "Credits exhausted"
- **Check:** User's `transformation_credits_used_today` column
- **Reset manually:** `UPDATE user_profiles SET transformation_credits_used_today = 0 WHERE id = 'user-id';`

### Issue: "Face looks different"
- **Fix:** Strengthen prompt preservation instructions
- **Fix:** Lower temperature to 0.2 for more consistency
- **Fix:** Add more explicit ethnic/facial feature preservation

### Issue: Slow generation (>30s)
- **Expected:** 10-20 seconds is normal
- **Check:** Network latency
- **Consider:** Add progress indicator with 15s estimated time

---

## **Resources**

- **Gemini 2.5 Flash Image Docs:** https://ai.google.dev/gemini-api/docs/image-generation
- **OpenRouter Alternative:** https://openrouter.ai/models/google/gemini-2.5-flash-image
- **Code Examples:** https://github.com/google-gemini/cookbook
- **MCP Deep Wiki Tool:** Use for detailed documentation research

---

## **Questions?**

Run this prompt with Deep Wiki MCP for detailed answers:
```
"How do I optimize Gemini 2.5 Flash Image prompts for facial identity preservation while making skin texture improvements?"
```

---

**Built with ❤️ using Gemini 2.5 Flash Image - The world's best image editing AI**
