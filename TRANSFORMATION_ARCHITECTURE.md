# Transformation Feature - System Architecture

## 🏗️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER FLOW                               │
└─────────────────────────────────────────────────────────────────┘

User uploads image → AI Analysis → Results Page
                                      ↓
                        [✨ Visualize Your Potential Button]
                                      ↓
                        Check Credits (Supabase)
                                      ↓
                        Generate Transformation
                                      ↓
                        Before/After Slider View
                                      ↓
                        Download | Share | Regenerate
```

---

## 📊 Component Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          FRONTEND (React/TypeScript)             │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ResultsPage.tsx                                                │
│  ├─ Transformation Trigger Button                               │
│  ├─ Credit Display (2 left today)                               │
│  └─ TransformationView Component                                │
│      ├─ Before/After Slider (draggable)                         │
│      ├─ Applied Improvements Badges                             │
│      └─ Download/Regenerate Actions                             │
│                                                                  │
│  transformationService.ts                                       │
│  ├─ generateTransformation()                                    │
│  ├─ checkTransformationCredits()                                │
│  └─ fileToBase64()                                              │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
                              ↓ HTTP POST
                              ↓ /api/generate-transformation
                              ↓ Authorization: Bearer {token}
┌──────────────────────────────────────────────────────────────────┐
│                       BACKEND (Node.js/Express)                  │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  server.js                                                      │
│  ├─ authenticateUser() middleware                               │
│  ├─ transformationLimiter (10/hour)                             │
│  └─ POST /api/generate-transformation                           │
│      ├─ Validate imageData, mimeType, analysisResults           │
│      ├─ Check user credits (Supabase RPC)                       │
│      ├─ Strip EXIF metadata (security)                          │
│      ├─ Build prompt (imagePromptBuilder.js)                    │
│      ├─ Call Gemini 2.5 Flash Image API                         │
│      ├─ Extract generated image                                 │
│      ├─ Save to transformation_images table                     │
│      ├─ Increment usage counter                                 │
│      └─ Return generatedImage + credits remaining               │
│                                                                  │
│  imagePromptBuilder.js                                          │
│  ├─ FEATURE_EDIT_MAPPINGS (jawline → instructions)              │
│  ├─ buildTransformationPrompt()                                 │
│  ├─ validateAnalysisForTransformation()                         │
│  └─ extractWeakLink()                                           │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
                              ↓
                   ┌──────────┴──────────┐
                   ↓                     ↓
┌──────────────────────────┐  ┌─────────────────────────────┐
│   Gemini 2.5 Flash Image │  │   Supabase (PostgreSQL)     │
│   (Google AI API)        │  │                             │
├──────────────────────────┤  ├─────────────────────────────┤
│                          │  │                             │
│ • Image editing AI       │  │ Tables:                     │
│ • Identity preservation  │  │ • transformation_images     │
│ • $0.039 per image       │  │ • user_profiles             │
│ • 10-20s generation      │  │   ├─ credits_used_today     │
│ • Temperature: 0.3       │  │   ├─ credits_reset_date     │
│ • responseModalities:    │  │   └─ subscription_tier      │
│   ['Image']              │  │                             │
│                          │  │ Functions:                  │
│ Model:                   │  │ • check_transformation_     │
│ gemini-2.5-flash-image   │  │   credits()                 │
│                          │  │ • increment_transformation_ │
│                          │  │   usage()                   │
│                          │  │                             │
│                          │  │ RLS Policies:               │
│                          │  │ • Users view own only       │
│                          │  │ • Auto daily reset          │
│                          │  │                             │
└──────────────────────────┘  └─────────────────────────────┘
```

---

## 🔄 Data Flow

### 1. Transformation Request
```
Frontend                    Backend                    Gemini API
   │                          │                           │
   ├─ Upload Image           │                           │
   ├─ Analyze Face            │                           │
   ├─ View Results            │                           │
   │                          │                           │
   ├─ Click "Visualize"       │                           │
   │                          │                           │
   ├─ POST /api/generate─────→│                           │
   │   transformation         │                           │
   │                          │                           │
   │                          ├─ Check Credits ────→ Supabase
   │                          ├─ ✅ Has 2 credits          │
   │                          │                           │
   │                          ├─ Build Prompt            │
   │                          │   (imagePromptBuilder)    │
   │                          │                           │
   │                          ├─ POST generateContent────→│
   │                          │   {                       │
   │                          │     contents: [           │
   │                          │       text: prompt,       │
   │                          │       image: base64       │
   │                          │     ]                     │
   │                          │   }                       │
   │                          │                           │
   │                          │                 [10-20s]  │
   │                          │                           │
   │                          │←─ Response ───────────────┤
   │                          │   {                       │
   │                          │     inlineData: {         │
   │                          │       data: base64_image  │
   │                          │     }                     │
   │                          │   }                       │
   │                          │                           │
   │                          ├─ Save to DB ──→ Supabase  │
   │                          ├─ Increment Usage          │
   │                          │                           │
   │←─ JSON Response ─────────┤                           │
   │   {                      │                           │
   │     success: true,       │                           │
   │     generatedImage,      │                           │
   │     appliedImprovements, │                           │
   │     creditsRemaining: 1  │                           │
   │   }                      │                           │
   │                          │                           │
   ├─ Display Slider          │                           │
   │                          │                           │
```

### 2. Credit Tracking Flow
```
Day 1 00:00:00                 User Action                 Database State
     │                               │                           │
     ├─ credits_reset_date = today  │                           │
     ├─ credits_used_today = 0      │                           │
     │                               │                           │
     │                      Generate #1                          │
     │                               ├──────→ credits_used = 1   │
     │                               │        credits_remain = 1 │
     │                               │                           │
     │                      Generate #2                          │
     │                               ├──────→ credits_used = 2   │
     │                               │        credits_remain = 0 │
     │                               │                           │
     │                      Generate #3 (attempt)                │
     │                               ├───X─→ 429 Error           │
     │                               │       "Daily limit"       │
     │                               │                           │
Day 2 00:00:00                      │                           │
     │                               │                           │
     ├─ check_transformation_credits()────→ Auto Reset          │
     │                               │        credits_used = 0   │
     │                               │        reset_date = today │
     │                               │                           │
     │                      Generate #1                          │
     │                               ├──────→ credits_used = 1   │
     │                               │        ✅ Success          │
```

---

## 🔐 Security Layers

```
┌───────────────────────────────────────────────────────────┐
│                    SECURITY STACK                         │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  1. Authentication (Supabase JWT)                         │
│     ├─ Every request requires Bearer token               │
│     ├─ Token validated against Supabase auth             │
│     └─ User ID extracted from token                      │
│                                                           │
│  2. Rate Limiting                                         │
│     ├─ Analysis: 5 requests / 15 min                     │
│     ├─ Transformation: 10 requests / hour                │
│     └─ IP-based + user-based limits                      │
│                                                           │
│  3. Input Validation                                      │
│     ├─ Image size < 10MB                                 │
│     ├─ Valid MIME types (jpeg, png, webp)                │
│     ├─ Base64 format validation                          │
│     └─ Analysis results structure validation             │
│                                                           │
│  4. EXIF Stripping (Privacy)                              │
│     ├─ Remove GPS coordinates                            │
│     ├─ Remove camera metadata                            │
│     ├─ Remove timestamps                                 │
│     └─ processImageForAnalysis() utility                 │
│                                                           │
│  5. Row-Level Security (RLS)                              │
│     ├─ Users can only view their own data                │
│     ├─ transformation_images table protected             │
│     └─ Supabase policies enforce isolation               │
│                                                           │
│  6. API Key Protection                                    │
│     ├─ GEMINI_API_KEY in backend/.env only               │
│     ├─ Never exposed to frontend                         │
│     └─ Backend proxy pattern                             │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

## 💾 Database Schema

```sql
┌──────────────────────────────────────────────────────────┐
│              transformation_images                       │
├──────────────────────────────────────────────────────────┤
│ id                    UUID (PK)                          │
│ user_id               UUID (FK → user_profiles)          │
│ report_id             UUID (FK → analysis_reports)       │
│ original_image        TEXT (base64)                      │
│ generated_image       TEXT (base64)                      │
│ applied_improvements  JSONB (array of feature names)     │
│ generation_prompt     TEXT                               │
│ generation_duration_ms INTEGER                           │
│ cost_cents            NUMERIC(5,2) DEFAULT 3.90          │
│ model_version         TEXT DEFAULT 'gemini-2.5-...'      │
│ created_at            TIMESTAMP DEFAULT NOW()            │
└──────────────────────────────────────────────────────────┘
                    ↑
                    │ FK Constraint
                    │
┌──────────────────────────────────────────────────────────┐
│                  user_profiles                           │
├──────────────────────────────────────────────────────────┤
│ id                              UUID (PK)                │
│ email                           TEXT                     │
│ full_name                       TEXT                     │
│ transformation_credits_used_today INTEGER DEFAULT 0      │
│ transformation_credits_reset_date DATE DEFAULT today     │
│ subscription_tier               TEXT DEFAULT 'free'      │
│   ('free' = 2/day, 'premium' = 50/day)                   │
│ created_at                      TIMESTAMP                │
│ updated_at                      TIMESTAMP                │
└──────────────────────────────────────────────────────────┘
```

---

## 📈 Scaling Considerations

### Cost Management
```
Users     Free Tier        Premium Tier      Monthly Cost
──────────────────────────────────────────────────────────
100       $234             $5,850            $6,084
1,000     $2,340           $58,500           $60,840
10,000    $23,400          $585,000          $608,400
```

### Optimization Strategies
1. **Image Caching:** Same analysis → Same image (no re-generation)
2. **Queue System:** Batch process during off-peak (AWS SQS/Redis)
3. **CDN Storage:** Store images in S3 + CloudFront
4. **Fallback Providers:** OpenRouter.ai, fal.ai for redundancy
5. **Compression:** WebP format reduces bandwidth 30%

---

## 🚀 Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     PRODUCTION                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Frontend (Vercel)                                      │
│  ├─ React build (dist/)                                │
│  ├─ CDN-cached static assets                           │
│  └─ Edge functions for SSR                             │
│                                                         │
│  Backend (Vercel Serverless OR Railway/Render)          │
│  ├─ Node.js Express API                                │
│  ├─ Environment variables secured                      │
│  └─ Auto-scaling based on load                         │
│                                                         │
│  Database (Supabase Cloud)                              │
│  ├─ PostgreSQL managed instance                        │
│  ├─ Automatic backups                                  │
│  └─ Connection pooling                                 │
│                                                         │
│  External APIs                                          │
│  ├─ Gemini 2.5 Flash Image (Google Cloud)              │
│  └─ Fallback: OpenRouter.ai                            │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 🧪 Testing Strategy

### Unit Tests
- `imagePromptBuilder.js` → Test prompt generation logic
- `transformationService.ts` → Test API calls + error handling
- Database functions → Test credit checking/reset

### Integration Tests
- Full flow: Upload → Analyze → Transform → Display
- Credit exhaustion scenarios
- Rate limit enforcement
- Image quality validation

### Manual QA Checklist
- [ ] Facial identity preserved across 20+ diverse photos
- [ ] Slider works on mobile + desktop
- [ ] Download creates correct side-by-side
- [ ] Credits reset at midnight UTC
- [ ] Error messages user-friendly
- [ ] Loading state shows during 10-20s generation
- [ ] Works with poor quality images (fails gracefully)

---

**For implementation details, see `TRANSFORMATION_IMPLEMENTATION.md`**
