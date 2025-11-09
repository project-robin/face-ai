# 🎯 Phase 2: Outfit Feedback Feature - Implementation Plan

**Date:** November 9, 2025  
**Status:** 🚧 In Progress  
**Goal:** Enable users to upload outfit photos and receive AI-powered feedback with style guide citations

---

## ✅ PHASE 1 COMPLETION STATUS

### What's Working:
- ✅ File Search Store created: `fileSearchStores/style-guides-20251109-tgnyrn0h7ewa`
- ✅ 4 PDFs uploaded and indexed:
  - Hairstyle Guide (0.15 MB)
  - Clothing Style Guide (0.38 MB)
  - Color Theory Guide (0.29 MB)
  - Accessory Matching Guide (0.14 MB)
- ✅ Python test passed (4/4 queries successful)
- ✅ Backend API endpoint exists (`api/style-recommendations.js`)
- ✅ Prompts ready (`shared/prompts/styleRecommendationPrompt.js`)

### What Needs Attention:
⚠️ **Citation Issue:** Queries return answers but no grounding metadata/citations
- This needs investigation - might be API response format issue
- Answers ARE coming from style guides (content matches)
- Citations object exists but empty

---

## 📦 PHASE 2: FILES TO CREATE

### 1. Database Migration
**File:** `database/migrations/002_style_system_setup.sql`
**Action:** Run style_system_schema.sql in Supabase SQL Editor
- Creates outfit_feedback table
- Creates user_style_profiles table
- Sets up RLS policies
- Creates triggers for automatic learning

### 2. Frontend Service
**File:** `src/services/styleGuideService.ts`
**Purpose:** API client for style recommendations and outfit feedback
**Functions:**
- `analyzeOutfit(imageFile, requestType)` - Submit outfit for feedback
- `rateOutfitFeedback(feedbackId, rating)` - Rate AI feedback
- `getUserOutfitHistory()` - Get past feedback
- `getStyleProfile()` - Get user's learned preferences

### 3. Main Page Component
**File:** `src/pages/StyleCheckPage.tsx`
**Purpose:** Main outfit feedback interface
**Features:**
- Image upload component
- Request type selector (outfit/hairstyle/grooming/overall)
- Loading state with progress
- Feedback display with citations
- Rating system (1-5 stars)
- History of past feedback

### 4. Sub-Components
**File:** `src/components/style-check/OutfitUploadCard.tsx`
- Drag-and-drop image upload
- Camera capture option (mobile)
- Preview before analysis

**File:** `src/components/style-check/FeedbackDisplay.tsx`
- Overall assessment display
- What works well (positive feedback)
- Improvements with reasoning
- Citations from style guides
- Quick wins vs long-term suggestions

**File:** `src/components/style-check/RatingWidget.tsx`
- Star rating (1-5)
- Optional text notes
- Applied suggestion checkbox

**File:** `src/components/style-check/FeedbackHistory.tsx`
- List of past feedback
- Filter by type/rating
- View details modal

### 5. Types
**File:** `src/types/styleGuide.ts`
**Purpose:** TypeScript interfaces for style system
```typescript
export interface OutfitFeedback {
  id: string;
  overall_assessment: string;
  what_works: string[];
  improvements: Improvement[];
  quick_wins: string[];
  long_term: string[];
  confidence: number;
}

export interface Improvement {
  category: 'hair' | 'clothing' | 'grooming' | 'accessories';
  current: string;
  suggestion: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  citation?: Citation;
}

export interface Citation {
  source: string;
  page?: string;
  principle: string;
}
```

### 6. Routing
**File:** `src/App.tsx` (modification)
- Add route: `/style-check`
- Add to navigation menu
- Add protected route wrapper

---

## 🔧 IMPLEMENTATION SEQUENCE

### Step 1: Database Setup (5 min)
```sql
-- Run in Supabase SQL Editor
-- Copy content from database/style_system_schema.sql
-- Verify tables created:
SELECT tablename FROM pg_tables 
WHERE schemaname = 'public' 
AND (tablename LIKE '%style%' OR tablename LIKE '%outfit%');
```

### Step 2: Create TypeScript Types (10 min)
- Define all interfaces
- Export from types/index.ts
- Ensure consistency with database schema

### Step 3: Create Frontend Service (20 min)
- Implement API client functions
- Add error handling
- Add TypeScript types
- Test with existing API endpoint

### Step 4: Create Sub-Components (60 min)
**Priority Order:**
1. OutfitUploadCard (reuse ImageUpload component)
2. FeedbackDisplay (most complex)
3. RatingWidget (simple)
4. FeedbackHistory (can be Phase 2.5)

### Step 5: Create Main Page (30 min)
- Compose all sub-components
- Add state management
- Handle loading/error states
- Add responsive design

### Step 6: Add Routing (10 min)
- Import StyleCheckPage
- Add route in App.tsx
- Add navigation link
- Test navigation flow

### Step 7: Testing (30 min)
- Upload test outfit image
- Verify API call works
- Check feedback display
- Test rating system
- Verify database save

**Total Implementation Time:** ~3 hours

---

## 🎯 SUCCESS CRITERIA

Phase 2 is complete when:
- [ ] User can navigate to /style-check
- [ ] User can upload outfit photo
- [ ] AI returns structured feedback with reasoning
- [ ] Citations display (if available from API)
- [ ] User can rate feedback (1-5 stars)
- [ ] Feedback saves to database
- [ ] User style profile updates automatically
- [ ] Past feedback viewable in history
- [ ] Mobile responsive
- [ ] No console errors

---

## 🐛 KNOWN ISSUES TO ADDRESS

### Issue 1: Citations Not Returning
**Problem:** Python test shows "No grounding metadata"  
**Possible Causes:**
- API response format different than expected
- Need to explicitly request grounding metadata
- File Search query structure needs adjustment

**Solution Path:**
1. Check geminiFileSearchClientREST.js response parsing
2. Verify groundingMetadata extraction logic
3. Test with direct REST API call
4. Update response handling if needed

### Issue 2: SDK vs REST Client Confusion
**Problem:** Two file search clients exist
- `geminiFileSearchClient.js` - Uses @google/genai SDK
- `geminiFileSearchClientREST.js` - Pure REST API

**Current Usage:**
- `api/style-recommendations.js` imports from `geminiFileSearchClient.js`
- Test script uses same
- @google/genai installed in root but not backend

**Recommendation:** 
- Vercel serverless functions have access to root node_modules
- SDK version should work fine for Vercel deployment
- REST version better for standalone backend
- **Keep current setup** - no changes needed

---

## 📊 ARCHITECTURE DECISIONS

### 1. Image Storage Strategy
**Decision:** Store base64 in database initially
**Reasoning:**
- Simpler implementation
- No additional Supabase Storage setup needed
- Can migrate to Storage later if needed
- Outfit images typically smaller than analysis images

**Future Optimization:** Move to Supabase Storage when:
- Database size becomes concern
- Need CDN benefits
- Want to implement image gallery

### 2. Request Types
**Supported:**
- `outfit` - Full outfit analysis
- `hairstyle` - Hair-specific feedback
- `grooming` - Grooming advice
- `overall` - Comprehensive style check

**Default:** `outfit`

### 3. Rating Impact on Style Profile
**Logic:**
- Rating ≥ 4 → Add to liked_styles
- Rating ≤ 2 → Add to avoided_styles
- Rating 3 → Neutral (no learning)
- Confidence score = positive_count / total_count

### 4. Feedback Structure
**Format:** JSON with semantic structure
```json
{
  "overall_assessment": "2-3 sentence summary",
  "what_works": ["positive point 1", "positive point 2"],
  "improvements": [
    {
      "category": "clothing",
      "current": "black shoes",
      "suggestion": "brown leather shoes",
      "reason": "Better contrast with warm undertones",
      "priority": "high",
      "citation": {
        "source": "Color Theory Guide",
        "principle": "Warm undertones pair best with warm accessories"
      }
    }
  ],
  "quick_wins": ["Easy immediate changes"],
  "long_term": ["Bigger investments"],
  "confidence": 0.85
}
```

---

## 🚀 DEPLOYMENT CHECKLIST

Before deploying Phase 2:
- [ ] Run database migration in production Supabase
- [ ] Verify File Search Store accessible from production
- [ ] Test API endpoint in Vercel (not just local)
- [ ] Verify environment variables set in Vercel
- [ ] Check RLS policies work correctly
- [ ] Test on mobile devices
- [ ] Verify image upload size limits
- [ ] Test authentication flow
- [ ] Monitor API costs (Gemini usage)
- [ ] Set up error tracking (Sentry optional)

---

## 📈 METRICS TO TRACK

Once live, monitor:
- **Usage:**
  - Number of outfit analyses per day
  - Average rating per feedback
  - Most common request types
  
- **Quality:**
  - Percentage of 4-5 star ratings
  - Citation availability rate
  - Average response time
  
- **Learning:**
  - User style profile confidence growth
  - Repeat usage rate
  - Improvement in personalization over time

---

## 🔮 FUTURE ENHANCEMENTS (Post Phase 2)

### Phase 2.5: Enhanced Feedback
- [ ] Before/After comparison slider
- [ ] Visual annotations on image (arrow pointing to improvements)
- [ ] "Try This" button → Opens product search
- [ ] Save favorite feedbacks
- [ ] Share feedback (social media)

### Phase 3: User Context Learning
- [ ] Automatic style profile updates
- [ ] "Your Style DNA" dashboard
- [ ] Style evolution timeline
- [ ] Preference-aware recommendations

### Phase 4: Agentic Shopping
- [ ] MCP integrations (Shopify, Amazon, etc.)
- [ ] Product recommendations based on feedback
- [ ] Affiliate revenue tracking
- [ ] Price comparison
- [ ] Size/fit recommendations

---

## ✅ NEXT ACTION

**Immediate:** Create database migration script and run in Supabase
**Command:** Open Supabase SQL Editor → Run style_system_schema.sql

**Then:** Create styleGuideService.ts and test API integration

**Timeline:** Phase 2 MVP ready in 1 day of focused development

---

**Document Version:** 1.0  
**Last Updated:** November 9, 2025  
**Owner:** Development Team
