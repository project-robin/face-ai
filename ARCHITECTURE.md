# FACE│SCIENT - Architecture Documentation

> Comprehensive architecture guide for junior developers

## 📋 Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [System Architecture](#system-architecture)
4. [Project Structure](#project-structure)
5. [Frontend Architecture](#frontend-architecture)
6. [Backend Architecture](#backend-architecture)
7. [Database Design](#database-design)
8. [Authentication Flow](#authentication-flow)
9. [AI Integration](#ai-integration)
10. [Image Processing Pipeline](#image-processing-pipeline)
11. [API Endpoints](#api-endpoints)
12. [State Management](#state-management)
13. [Routing & Navigation](#routing--navigation)
14. [Security Measures](#security-measures)
15. [Testing Strategy](#testing-strategy)
16. [Environment Configuration](#environment-configuration)
17. [Build & Deployment](#build--deployment)
18. [Key Files Reference](#key-files-reference)
19. [Common Patterns](#common-patterns)
20. [Troubleshooting](#troubleshooting)

---

## Overview

**FACE│SCIENT** is a full-stack AI-powered facial analysis application that provides scientific, evidence-based aesthetic assessments. The application combines modern web technologies with advanced AI capabilities to deliver real-time facial analysis and transformation previews.

### Core Features

- 🔬 **Scientific Facial Analysis** - 15+ cephalometric measurements based on peer-reviewed research
- 🎨 **AI Transformation Preview** - Photorealistic before/after visualization
- 🔒 **Secure Authentication** - Email/password with Supabase Auth
- 📊 **Interactive Dashboard** - Data visualization with charts and metrics
- 💾 **Report Management** - Save and track analysis history
- 🎫 **Credit System** - Daily transformation credits with RLS enforcement
- 📱 **Responsive Design** - Mobile-first, minimalist UI

### Design Principles

- **Security First** - All sensitive operations happen server-side
- **User Privacy** - Row Level Security (RLS) ensures data isolation
- **Performance** - Optimized image processing and lazy loading
- **Accessibility** - WCAG 2.1 AA compliant
- **Scalability** - Serverless architecture for auto-scaling

---

## Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3.1 | UI library for building component-based interfaces |
| **TypeScript** | 5.5.3 | Type-safe JavaScript with enhanced IDE support |
| **Vite** | 5.4.2 | Fast build tool and dev server |
| **React Router** | 6.26.2 | Client-side routing and navigation |
| **Tailwind CSS** | 3.4.1 | Utility-first CSS framework |
| **Framer Motion** | 12.23.22 | Animation library for smooth transitions |
| **GSAP** | 3.13.0 | Professional-grade animation engine |
| **Recharts** | 3.2.1 | Composable charting library |
| **Lucide React** | 0.344.0 | Icon library with 1000+ icons |

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Supabase** | 2.57.4 | BaaS providing PostgreSQL, Auth, and RLS |
| **Node.js** | 18+ | JavaScript runtime for serverless functions |
| **Express** | Latest | Web framework for backend server |
| **PostgreSQL** | 15+ | Relational database via Supabase |
| **Google Gemini** | 2.5 Flash | AI model for analysis and image generation |
| **Sharp** | 0.34.4 | High-performance image processing |

### Development Tools

| Tool | Purpose |
|------|---------|
| **ESLint** | Code linting and quality checks |
| **TypeScript** | Static type checking |
| **PostCSS** | CSS processing and optimization |
| **Git** | Version control |

---

## System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │  Pages   │  │Components│  │ Services │  │ Contexts │       │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘       │
│       │             │              │             │              │
│       └─────────────┴──────────────┴─────────────┘              │
│                            │                                     │
└────────────────────────────┼─────────────────────────────────────┘
                             │
                             │ HTTPS
                             │
┌────────────────────────────┼─────────────────────────────────────┐
│                  API LAYER (Serverless)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │ /api/analyze │  │ /api/generate│  │ /api/check   │         │
│  │              │  │-transformation│  │-quality      │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                  │                  │                  │
│         └──────────────────┴──────────────────┘                  │
│                            │                                     │
│         ┌──────────────────┴──────────────────┐                 │
│         │                                      │                 │
└─────────┼──────────────────────────────────────┼─────────────────┘
          │                                      │
          │                                      │
┌─────────▼───────────┐              ┌──────────▼─────────────────┐
│   SUPABASE (BaaS)   │              │   AI SERVICES              │
│  ┌────────────────┐ │              │  ┌──────────────────────┐ │
│  │  PostgreSQL DB │ │              │  │  Google Gemini 2.5   │ │
│  │    + RLS       │ │              │  │  Flash (Analysis)    │ │
│  └────────────────┘ │              │  └──────────────────────┘ │
│  ┌────────────────┐ │              │  ┌──────────────────────┐ │
│  │  Auth Service  │ │              │  │  Gemini Flash Image  │ │
│  │  (JWT tokens)  │ │              │  │  (Transformation)    │ │
│  └────────────────┘ │              │  └──────────────────────┘ │
│  ┌────────────────┐ │              │  ┌──────────────────────┐ │
│  │  Storage API   │ │              │  │  KIE.AI (Optional)   │ │
│  └────────────────┘ │              │  │  (Alternative Gen)   │ │
└─────────────────────┘              │  └──────────────────────┘ │
                                     └────────────────────────────┘
```

### Request Flow

1. **User Interaction** → Frontend React component
2. **Service Call** → Frontend service layer
3. **Authentication** → Supabase client (JWT token)
4. **API Request** → Serverless function (Vercel/Node)
5. **Validation** → Backend validates request and checks credits
6. **AI Processing** → Google Gemini API for analysis/transformation
7. **Data Storage** → Supabase PostgreSQL with RLS
8. **Response** → JSON data back to frontend
9. **UI Update** → React re-renders with new data

---

## Project Structure

```
face-ai-dev/
│
├── api/                              # Serverless API routes (Vercel Functions)
│   ├── analyze.js                    # Main facial analysis endpoint
│   ├── generate-transformation.js    # Image transformation endpoint
│   ├── check-quality.js              # Image quality validation
│   └── quota-status.js               # User quota and credits check
│
├── backend/                          # Optional backend server (Express)
│   ├── server.js                     # Express server with REST API
│   ├── utils/
│   │   ├── imageProcessor.js         # EXIF stripping and image processing
│   │   ├── imagePromptBuilder.js     # AI prompt generation for transformations
│   │   └── sanitizeFilename.js       # Filename security validation
│   └── .env                          # Backend environment variables
│
├── shared/                           # Shared modules (used by API & backend)
│   ├── auth/
│   │   └── supabaseAuth.js           # Authentication utilities
│   ├── gemini/
│   │   ├── geminiClientSDK.js        # Gemini API client (Vercel AI SDK)
│   │   └── geminiImageClientREST.js  # Alternative REST client
│   ├── kie/
│   │   └── kieImageClient.js         # KIE.AI integration (optional)
│   ├── prompts/
│   │   └── facialAnalysisPrompt.js   # Scientific analysis prompts
│   ├── schemas/
│   │   └── analysisSchema.js         # Zod validation schemas
│   ├── utils/
│   │   ├── imagePromptBuilder.js     # Transformation prompt builder
│   │   ├── imageProcessor.js         # Image security processing
│   │   └── profileFormatter.js       # User profile data formatting
│   └── validation/
│       └── imageValidator.js         # Image validation utilities
│
├── src/                              # Frontend source code
│   ├── components/                   # React components
│   │   ├── dashboard/                # Dashboard-specific components
│   │   │   ├── InteractiveDashboard.tsx
│   │   │   ├── MetricCard.tsx
│   │   │   ├── ActionCard.tsx
│   │   │   └── ProgressBar.tsx
│   │   ├── infographics/             # Data visualization
│   │   │   ├── CircularProgress.tsx
│   │   │   └── ComparisonChart.tsx
│   │   ├── features/                 # Feature-specific components
│   │   │   ├── AgingForecaster/
│   │   │   └── CommunityHub/
│   │   ├── ImageUpload.tsx           # Image upload component
│   │   ├── ImageDisplay.tsx          # Image display with validation
│   │   ├── TransformationView.tsx    # Before/after slider
│   │   ├── Login.tsx                 # Login form
│   │   ├── Signup.tsx                # Signup form
│   │   └── ProtectedRoute.tsx        # Route guard for auth
│   │
│   ├── contexts/                     # React Context providers
│   │   └── AuthContext.tsx           # Global auth state management
│   │
│   ├── pages/                        # Page-level components (routes)
│   │   ├── LandingPage.tsx           # Marketing landing page
│   │   ├── DirectAnalysisPage.tsx    # Main analysis upload page
│   │   ├── AnalyzingPage.tsx         # Analysis in-progress page
│   │   ├── ResultsPage.tsx           # Analysis results display
│   │   ├── UserProfile.tsx           # User dashboard and history
│   │   ├── ReportDetail.tsx          # Individual report view
│   │   └── OnboardingPage.tsx        # User onboarding flow
│   │
│   ├── services/                     # API service layer
│   │   ├── supabaseClient.ts         # Supabase client and helpers
│   │   ├── geminiService.ts          # Frontend AI service proxy
│   │   ├── imageStorageService.ts    # Image upload/storage
│   │   └── transformationService.ts  # Transformation API client
│   │
│   ├── utils/                        # Utility functions
│   │   ├── fileValidation.ts         # Client-side file validation
│   │   ├── imageCompression.ts       # Image optimization
│   │   ├── errorHandler.ts           # Error handling utilities
│   │   └── verifyRLS.ts              # RLS verification (dev only)
│   │
│   ├── config/                       # Configuration files
│   │   └── api.ts                    # API URLs and endpoints
│   │
│   ├── App.tsx                       # Root component with routing
│   ├── main.tsx                      # Application entry point
│   ├── index.css                     # Global styles (Tailwind)
│   └── vite-env.d.ts                 # TypeScript environment types
│
├── database/                         # Database schemas and migrations
│   ├── transformation_images_schema.sql
│   └── product_recommendations_schema.sql
│
├── scripts/                          # Automation scripts
│   └── run-migration.js              # Database migration runner
│
├── security-tests/                   # Security testing suite
│   ├── MASTER_SECURITY_REPORT.md
│   └── PROOF_OF_CONCEPT_EXPLOITS.md
│
├── public/                           # Static assets
│   └── vite.svg                      # Favicon
│
├── .env                              # Frontend environment variables
├── .env.example                      # Example environment file
├── setup-database.sql                # Initial database setup
├── supabase_rls_policies.sql         # Row Level Security policies
├── components.json                   # Shadcn/UI configuration
├── tailwind.config.js                # Tailwind CSS configuration
├── vite.config.ts                    # Vite build configuration
├── tsconfig.json                     # TypeScript configuration
├── package.json                      # Dependencies and scripts
└── README.md                         # Project overview
```

---

## Frontend Architecture

### Component Hierarchy

```
App (Router Provider)
└── AuthProvider (Context)
    └── Navigation (Header)
    └── Routes
        ├── LandingPage (Public)
        ├── Login (Public)
        ├── Signup (Public)
        ├── ProtectedRoute (Auth Guard)
        │   ├── DirectAnalysisPage
        │   │   └── ImageUpload
        │   ├── AnalyzingPage
        │   ├── ResultsPage
        │   │   ├── InteractiveDashboard
        │   │   │   ├── MetricCard
        │   │   │   ├── ActionCard
        │   │   │   └── ProgressBar
        │   │   └── TransformationView
        │   ├── UserProfile
        │   │   └── ReportsList
        │   └── ReportDetail
        └── Footer
```

### State Management Strategy

**Context API for Global State:**
- `AuthContext` - User authentication state, session, and profile
- Centralized auth logic (login, logout, session management)
- Automatic session persistence with Supabase

**Local Component State:**
- Component-specific state using `useState` and `useReducer`
- Form state managed locally
- UI state (modals, dropdowns) kept local

**Why this approach?**
- Simple applications don't need Redux/Zustand complexity
- Context API sufficient for auth state
- Local state keeps components independent and testable

### Key Frontend Patterns

#### 1. Service Layer Pattern

All API calls go through service modules:

```typescript
// src/services/geminiService.ts
export async function analyzeImage(imageFile: File): Promise<AnalysisResult> {
  // 1. Validate image
  const validation = await validateImageFile(imageFile);
  
  // 2. Get auth token
  const token = await getAuthToken();
  
  // 3. Call backend API
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ imageData, mimeType })
  });
  
  // 4. Return typed response
  return await response.json();
}
```

**Benefits:**
- Centralized API logic
- Easy to mock for testing
- Type-safe with TypeScript
- Error handling in one place

#### 2. Protected Route Pattern

Authentication-required pages use route guards:

```typescript
// src/components/ProtectedRoute.tsx
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" />;
  
  return <>{children}</>;
}
```

**Usage:**
```tsx
<Route 
  path="/analysis" 
  element={<ProtectedRoute><DirectAnalysisPage /></ProtectedRoute>} 
/>
```

#### 3. Compound Component Pattern

Complex UI components use composition:

```typescript
// InteractiveDashboard with sub-components
<InteractiveDashboard>
  <MetricCard metric={eyeArea} />
  <MetricCard metric={facialHarmony} />
  <ActionCard actions={topActions} />
</InteractiveDashboard>
```

---

## Backend Architecture

### API Layer Design

The backend uses **serverless functions** (Vercel Functions) for scalability:

```javascript
// api/analyze.js
export default async function handler(req, res) {
  // 1. CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // 2. Authenticate user
  const user = await authenticateUser(req);
  
  // 3. Validate input
  validateImageData(imageData);
  
  // 4. Call AI service
  const result = await callGeminiAnalysisSDK({ prompt, imageData, mimeType });
  
  // 5. Return response
  res.status(200).json(result);
}
```

### Shared Modules Architecture

Shared code between API functions lives in `/shared`:

```
shared/
├── auth/supabaseAuth.js          # JWT verification
├── gemini/geminiClientSDK.js     # AI SDK client
├── validation/imageValidator.js   # Input validation
├── schemas/analysisSchema.js      # Zod schemas
└── utils/imageProcessor.js        # Image security
```

**Why shared modules?**
- DRY (Don't Repeat Yourself) principle
- Consistent validation across endpoints
- Easy to update security logic
- Reusable between serverless and Express

### Backend Security Layers

```
Request → CORS Check → JWT Verification → Input Validation 
    → Rate Limiting → Business Logic → Database (RLS) → Response
```

1. **CORS** - Cross-origin request validation
2. **JWT** - Supabase token verification
3. **Validation** - Zod schemas for type safety
4. **Rate Limiting** - Prevent abuse (daily credits)
5. **RLS** - Database-level access control

---

## Database Design

### Schema Overview

#### 1. **user_profiles** Table

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  age INTEGER,
  date_of_birth DATE,
  gender TEXT,
  ethnicity TEXT,
  skin_type TEXT,
  lifestyle_factors TEXT,
  health_goals TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Purpose:** Store user account information and demographics for personalized analysis.

**Relationships:**
- `id` links to Supabase `auth.users` table
- Cascade delete when user account deleted

**Indexes:**
- Primary key on `id` (automatic)

#### 2. **analysis_reports** Table

```sql
CREATE TABLE analysis_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  image_url TEXT,
  overall_score NUMERIC(3,1),
  percentile NUMERIC(3,1),
  attractiveness_score NUMERIC(3,1),
  facial_harmony NUMERIC(3,1),
  skin_quality NUMERIC(3,1),
  analysis_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Purpose:** Store facial analysis results for user history.

**Key Features:**
- `JSONB` column for flexible analysis data
- Numeric scores for consistent precision
- Foreign key ensures data belongs to valid user

**Indexes:**
```sql
CREATE INDEX idx_analysis_reports_user_id ON analysis_reports(user_id);
CREATE INDEX idx_analysis_reports_created_at ON analysis_reports(created_at DESC);
```

#### 3. **transformation_images** Table

```sql
CREATE TABLE transformation_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  report_id UUID REFERENCES analysis_reports(id) ON DELETE CASCADE,
  original_image TEXT,
  generated_image TEXT,
  applied_improvements TEXT[],
  generation_prompt TEXT,
  generation_duration_ms INTEGER,
  cost_cents NUMERIC(5,2),
  model_version TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Purpose:** Store AI-generated transformation images and metadata.

**Key Features:**
- Links to both user and report
- Stores both original and generated images (base64)
- Tracks generation cost and duration for analytics
- Records which AI model was used

### Row Level Security (RLS)

RLS ensures users can only access their own data:

```sql
-- Users can only view their own profile
CREATE POLICY "Users can view their own profile" 
  ON user_profiles FOR SELECT 
  USING (auth.uid() = id);

-- Users can only view their own reports
CREATE POLICY "Users can view their own reports" 
  ON analysis_reports FOR SELECT 
  USING (auth.uid() = user_id);

-- Users can only insert their own reports
CREATE POLICY "Users can insert their own reports" 
  ON analysis_reports FOR INSERT 
  WITH CHECK (auth.uid() = user_id);
```

**How it works:**
1. Every query automatically filters by `auth.uid()`
2. Supabase extracts user ID from JWT token
3. PostgreSQL enforces policies at database level
4. Impossible to bypass (even with SQL injection)

### Database Functions

#### Credit Check Function

```sql
CREATE OR REPLACE FUNCTION check_transformation_credits(p_user_id UUID)
RETURNS TABLE (
  can_generate BOOLEAN,
  credits_remaining INTEGER,
  credits_reset_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  -- Check daily transformation limit (2 per day for free tier)
  -- Returns credit availability
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### Auto-Profile Creation Trigger

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

**Purpose:** Automatically create user profile when account is created.

---

## Authentication Flow

### Registration Flow

```
User submits signup form
    ↓
Frontend: Validate email/password
    ↓
Call authService.signUp()
    ↓
Supabase: Create user in auth.users
    ↓
Database Trigger: Create user_profiles entry
    ↓
Supabase: Send confirmation email
    ↓
User confirms email (optional)
    ↓
Redirect to /onboarding
```

### Login Flow

```
User submits login form
    ↓
Frontend: Call authService.signIn()
    ↓
Supabase: Verify credentials
    ↓
Supabase: Generate JWT access token
    ↓
AuthContext: Store user & session in state
    ↓
LocalStorage: Persist session
    ↓
Redirect to /analysis
```

### Protected Request Flow

```
User triggers API call
    ↓
Frontend: Get session from AuthContext
    ↓
Extract access_token from session
    ↓
Add Authorization: Bearer <token> header
    ↓
Backend: Verify JWT signature
    ↓
Backend: Extract user_id from token
    ↓
Backend: Check user exists in database
    ↓
Backend: Process request
    ↓
Database: Apply RLS using auth.uid()
    ↓
Return data to frontend
```

### Session Management

**Token Lifecycle:**
- Access token expires in 1 hour
- Refresh token valid for 7 days
- Auto-refresh happens before expiration
- Manual refresh on app load

**Implementation:**
```typescript
// Supabase handles auto-refresh
export const supabase = createClient(url, key, {
  auth: {
    autoRefreshToken: true,      // Auto-refresh before expiry
    persistSession: true,         // Save to localStorage
    detectSessionInUrl: true      // Handle OAuth callbacks
  }
});
```

---

## AI Integration

### Google Gemini Integration

FACE│SCIENT uses **Gemini 2.5 Flash** for two purposes:

#### 1. Facial Analysis (Text + Vision)

**Endpoint:** `api/analyze.js`

**Process:**
1. User uploads image (JPEG/PNG)
2. Frontend converts to base64
3. Backend sends to Gemini with analysis prompt
4. Gemini analyzes 15+ facial features
5. Returns structured JSON with scores

**Prompt Structure:**
```javascript
const FACIAL_ANALYSIS_PROMPT = `
You are an expert facial aesthetics analyst...

Analyze these 15 cephalometric features:
1. Canthal Tilt - Measure angle between...
2. Palpebral Fissure - Measure width...
...

Return STRICT JSON matching this schema:
{
  "abs": <0-10 number>,
  "percentile": <0-100 number>,
  ...
}

Base scoring on peer-reviewed research:
- Farkas (1994) anthropometric standards
- Powell (1984) aesthetic proportions
...
`;
```

**Response Validation:**
```typescript
// Zod schema ensures type safety
const AnalysisSchema = z.object({
  abs: z.number().min(0).max(10),
  percentile: z.number().min(0).max(100),
  features: z.array(FeatureSchema),
  // ...
});
```

#### 2. Image Transformation (Image Generation)

**Endpoint:** `api/generate-transformation.js`

**Process:**
1. User clicks "Visualize Your Potential"
2. Backend builds prompt from analysis weaknesses
3. Gemini edits original image (identity-preserving)
4. Returns base64 transformed image

**Prompt Building:**
```javascript
function buildTransformationPrompt(analysisResults) {
  const improvements = [];
  
  // Find low-scoring features (< 7.0)
  analysisResults.features.forEach(feature => {
    if (feature.score < 7.0) {
      improvements.push(feature.leverage); // How to improve
    }
  });
  
  return `
    Edit this portrait to enhance:
    ${improvements.join(', ')}
    
    STRICT REQUIREMENTS:
    - Keep person's identity 100% intact
    - Maintain natural appearance
    - Subtle, realistic changes only
    - No AI artifacts or distortions
  `;
}
```

### KIE.AI Integration (Optional)

**Alternative to Gemini for image generation.**

**Advantages:**
- Faster generation (~10s vs ~20s)
- Lower cost per image
- Specialized for portrait edits

**Configuration:**
```javascript
// .env
USE_KIE_IMAGE=true
KIE_API_KEY=your_kie_api_key

// Backend checks for KIE first, falls back to Gemini
const useKieImage = isKieIntegrationEnabled();
if (useKieImage) {
  result = await generateKieImageTransformation({ ... });
} else {
  result = await callGeminiTransformationSDK({ ... });
}
```

### AI Safety Measures

1. **Input Validation** - File size, type, dimensions checked
2. **EXIF Stripping** - Removes metadata before sending to AI
3. **Rate Limiting** - 2 transformations per day (free tier)
4. **Prompt Injection Protection** - User input sanitized
5. **Content Filtering** - Inappropriate images rejected

---

## Image Processing Pipeline

### Upload Flow

```
User selects file
    ↓
Frontend: Client-side validation
    ├── Check file size (< 5MB)
    ├── Check file type (JPEG/PNG/WebP)
    ├── Verify magic bytes (not spoofed)
    └── Check dimensions (min 512x512)
    ↓
Display preview to user
    ↓
User confirms and submits
    ↓
Convert to base64 for transmission
    ↓
Send to backend API
    ↓
Backend: Server-side validation (repeat checks)
    ↓
Backend: EXIF stripping (remove metadata)
    ↓
Backend: Send to AI service
    ↓
Save results to database
```

### Image Security

**EXIF Stripping:**
```javascript
// shared/utils/imageProcessor.js
async function processImageForAnalysis(base64Image, mimeType) {
  // Decode base64
  const buffer = Buffer.from(base64Image, 'base64');
  
  // Strip EXIF with Sharp
  const processedBuffer = await sharp(buffer)
    .rotate() // Auto-rotate based on EXIF
    .jpeg({ quality: 90 }) // Re-encode without metadata
    .toBuffer();
  
  return {
    base64: processedBuffer.toString('base64'),
    mimeType: 'image/jpeg'
  };
}
```

**Why strip EXIF?**
- Removes GPS coordinates
- Removes camera/device info
- Removes timestamps
- Prevents privacy leaks
- Reduces file size

### Image Storage Strategy

**Current:** Base64 in database (PostgreSQL)

**Pros:**
- Simple to implement
- No external storage needed
- Automatic backups with database

**Cons:**
- Increases database size by ~33%
- Slower queries with large images

**Future:** Migrate to Supabase Storage

```typescript
// Upload to storage bucket
const { data, error } = await supabase.storage
  .from('analysis-images')
  .upload(`${userId}/${reportId}.jpg`, file);

// Store URL in database instead
await supabase.from('analysis_reports')
  .insert({ image_url: data.path });
```

---

## API Endpoints

### Frontend API Service

**Base URL Configuration:**
```typescript
// src/config/api.ts
export const API_URL = import.meta.env.PROD 
  ? 'https://your-domain.vercel.app'
  : 'http://localhost:5173';
```

### 1. `/api/analyze` - Facial Analysis

**Method:** POST

**Authentication:** Required (Bearer token)

**Request:**
```json
{
  "imageData": "base64_encoded_image_string",
  "mimeType": "image/jpeg"
}
```

**Response (Success - 200):**
```json
{
  "abs": 7.2,
  "percentile": 73.5,
  "shortTerm": 8.1,
  "longTerm": 8.9,
  "sexualAppeal": 7.8,
  "weakLink": "Canthal Tilt",
  "weakLinkScore": 5.2,
  "features": [
    {
      "name": "Canthal Tilt",
      "score": 5.2,
      "z": -0.8,
      "measured": "Slightly negative (-2°)",
      "goldilocks": "+4° to +8°",
      "harmony": "Below optimal",
      "leverage": "Enhance eye area with makeup"
    }
  ],
  "topActions": [
    { "action": "Improve skin quality", "impact": 1.2 }
  ],
  "citations": ["Farkas (1994)"],
  "uncertainty": "±0.5 points"
}
```

**Error Responses:**
- `401` - Unauthorized (no/invalid token)
- `400` - Invalid image data
- `429` - Rate limit exceeded
- `500` - Analysis failed

### 2. `/api/generate-transformation` - Image Transformation

**Method:** POST

**Authentication:** Required (Bearer token)

**Request:**
```json
{
  "imageData": "base64_encoded_image",
  "mimeType": "image/jpeg",
  "analysisResults": { /* full analysis object */ },
  "reportId": "uuid-of-report"
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "originalImage": "base64_original",
  "generatedImage": "base64_transformed",
  "appliedImprovements": [
    "Enhanced eye area symmetry",
    "Improved skin texture"
  ],
  "generationDuration": 12500,
  "creditsRemaining": 1,
  "transformationId": "uuid",
  "modelVersion": "gemini-2.5-flash-image"
}
```

**Error Responses:**
- `401` - Unauthorized
- `429` - Credits exhausted
- `400` - Invalid analysis data
- `500` - Generation failed

### 3. `/api/check-quality` - Image Quality Check

**Method:** POST

**Authentication:** Required

**Request:**
```json
{
  "imageData": "base64_encoded_image",
  "mimeType": "image/jpeg"
}
```

**Response (Success - 200):**
```json
{
  "valid": true,
  "reason": "Image quality is excellent"
}
```

**Error Response:**
```json
{
  "valid": false,
  "reason": "Image is too dark. Please use better lighting."
}
```

---

## State Management

### Global State (AuthContext)

**Provider Setup:**
```typescript
// src/contexts/AuthContext.tsx
interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: any | null;
  loading: boolean;
  signUp: (email, password, fullName) => Promise<{error}>;
  signIn: (email, password) => Promise<{error}>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Initialize auth state
    const initAuth = async () => {
      const { data } = await authService.getSession();
      setSession(data.session);
      setUser(data.session?.user ?? null);
      
      if (data.session?.user) {
        await loadProfile(data.session.user.id);
      }
    };
    
    initAuth();
    
    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
      }
    );
    
    return () => subscription?.unsubscribe();
  }, []);
  
  return (
    <AuthContext.Provider value={{ user, session, profile, loading, ... }}>
      {children}
    </AuthContext.Provider>
  );
}
```

**Usage in Components:**
```typescript
function MyComponent() {
  const { user, profile, loading } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" />;
  
  return <div>Welcome, {profile.full_name}!</div>;
}
```

### Local State Patterns

**Form State:**
```typescript
const [formData, setFormData] = useState({
  email: '',
  password: ''
});

const handleChange = (e) => {
  setFormData(prev => ({
    ...prev,
    [e.target.name]: e.target.value
  }));
};
```

**Loading/Error State:**
```typescript
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

const handleSubmit = async () => {
  setIsLoading(true);
  setError(null);
  
  try {
    await apiCall();
  } catch (err) {
    setError(err.message);
  } finally {
    setIsLoading(false);
  }
};
```

---

## Routing & Navigation

### Route Configuration

```typescript
// src/App.tsx
function AppContent() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      
      {/* Protected routes */}
      <Route 
        path="/analysis" 
        element={<ProtectedRoute><DirectAnalysisPage /></ProtectedRoute>} 
      />
      <Route 
        path="/analyzing" 
        element={<ProtectedRoute><AnalyzingPage /></ProtectedRoute>} 
      />
      <Route 
        path="/results" 
        element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} 
      />
      <Route 
        path="/profile" 
        element={<ProtectedRoute><UserProfile /></ProtectedRoute>} 
      />
      <Route 
        path="/report/:reportId" 
        element={<ProtectedRoute><ReportDetail /></ProtectedRoute>} 
      />
      <Route 
        path="/onboarding" 
        element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} 
      />
    </Routes>
  );
}
```

### Navigation Patterns

**Programmatic Navigation:**
```typescript
import { useNavigate } from 'react-router-dom';

function MyComponent() {
  const navigate = useNavigate();
  
  const handleSuccess = () => {
    navigate('/results', { 
      state: { analysisData: result }  // Pass data via state
    });
  };
  
  return <button onClick={handleSuccess}>Continue</button>;
}
```

**Link Navigation:**
```typescript
import { Link } from 'react-router-dom';

<Link to="/profile" className="...">
  View Profile
</Link>
```

**Conditional Redirect:**
```typescript
import { Navigate } from 'react-router-dom';

if (!user) {
  return <Navigate to="/login" replace />;
}
```

---

## Security Measures

### 1. Authentication Security

- **JWT Tokens** - Signed by Supabase, verified on every request
- **Secure Storage** - Tokens stored in httpOnly cookies (via Supabase)
- **Auto-Expiry** - Tokens expire after 1 hour
- **Refresh Tokens** - Secure token renewal without re-login

### 2. Input Validation

**Client-Side (Frontend):**
```typescript
// File validation
const validateImageFile = async (file: File) => {
  // Size check
  if (file.size > 5 * 1024 * 1024) {
    return { valid: false, error: 'File too large (max 5MB)' };
  }
  
  // Type check
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return { valid: false, error: 'Invalid file type' };
  }
  
  // Magic byte verification (prevents MIME spoofing)
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isJPEG = bytes[0] === 0xFF && bytes[1] === 0xD8;
  const isPNG = bytes[0] === 0x89 && bytes[1] === 0x50;
  
  if (!isJPEG && !isPNG) {
    return { valid: false, error: 'File header mismatch' };
  }
  
  return { valid: true };
};
```

**Server-Side (Backend):**
```javascript
// Duplicate validation + additional checks
function validateImageData(base64Image) {
  // Check base64 format
  if (!/^[A-Za-z0-9+/=]+$/.test(base64Image)) {
    throw new Error('Invalid base64 data');
  }
  
  // Check decoded size
  const buffer = Buffer.from(base64Image, 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error('Image too large');
  }
  
  // Verify magic bytes again
  // ...
}
```

### 3. SQL Injection Prevention

**Row Level Security (RLS):**
```sql
-- Automatic filtering by authenticated user
CREATE POLICY "users_own_data" ON analysis_reports
  FOR SELECT USING (auth.uid() = user_id);
```

**Parameterized Queries:**
```typescript
// SAFE: Uses parameterized query
const { data } = await supabase
  .from('analysis_reports')
  .select('*')
  .eq('id', reportId); // Parameter binding prevents injection

// UNSAFE: Never do this
const { data } = await supabase
  .rpc('raw_query', { 
    sql: `SELECT * FROM reports WHERE id = '${reportId}'` 
  });
```

### 4. XSS Prevention

**React's Built-in Protection:**
```typescript
// SAFE: React escapes user input automatically
<div>{userInput}</div>

// UNSAFE: dangerouslySetInnerHTML bypasses protection
<div dangerouslySetInnerHTML={{ __html: userInput }} />
```

**Content Security Policy (CSP):**
```typescript
// vite.config.ts
server: {
  headers: {
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval'", // Vite needs unsafe-eval in dev
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https: blob:"
    ].join('; ')
  }
}
```

### 5. Rate Limiting

**Database-Level Credit System:**
```sql
-- Check daily transformation limit
CREATE OR REPLACE FUNCTION check_transformation_credits(p_user_id UUID)
RETURNS TABLE (can_generate BOOLEAN, credits_remaining INTEGER) AS $$
DECLARE
  v_usage_count INTEGER;
  v_daily_limit INTEGER := 2; -- Free tier limit
BEGIN
  -- Count transformations today
  SELECT COUNT(*) INTO v_usage_count
  FROM transformation_images
  WHERE user_id = p_user_id
    AND created_at >= CURRENT_DATE;
  
  RETURN QUERY
  SELECT 
    (v_usage_count < v_daily_limit) AS can_generate,
    (v_daily_limit - v_usage_count) AS credits_remaining;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**API Enforcement:**
```javascript
// Check before allowing transformation
const { data: creditCheck } = await supabase
  .rpc('check_transformation_credits', { p_user_id: user.id });

if (!creditCheck[0].can_generate) {
  return res.status(429).json({
    error: 'Daily limit reached',
    code: 'CREDITS_EXHAUSTED'
  });
}
```

### 6. HTTPS Enforcement

**Production:**
- All traffic over HTTPS (Vercel default)
- HSTS header forces HTTPS
- No mixed content allowed

**Security Headers:**
```javascript
headers: {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block'
}
```

---

## Testing Strategy

### Current Testing Approach

**Manual Testing:**
- Security test suite in `/security-tests`
- Manual API testing with Postman/Thunder Client
- Browser-based end-to-end testing

**Security Tests:**
```
security-tests/
├── MASTER_SECURITY_REPORT.md         # Comprehensive security analysis
├── PROOF_OF_CONCEPT_EXPLOITS.md      # Penetration testing results
├── PHASE2_FILE_UPLOAD_TESTS.md       # File upload security tests
├── PHASE3_AUTH_AUTHORIZATION_TESTS.md # Auth flow tests
└── PHASE4_XSS_INJECTION_TESTS.md     # XSS vulnerability tests
```

### Testing Best Practices

**Backend Testing:**
```javascript
// backend/test-security-suite.js
async function testAuthenticationBypass() {
  console.log('[TEST] Authentication Bypass...');
  
  try {
    const response = await fetch('http://localhost:3001/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData: 'test', mimeType: 'image/jpeg' })
    });
    
    if (response.status === 401) {
      console.log('✅ PASS: Auth required');
    } else {
      console.log('❌ FAIL: No auth check');
    }
  } catch (error) {
    console.error('Test error:', error);
  }
}
```

### Future Testing Roadmap

**Unit Tests:**
- Jest for utility functions
- React Testing Library for components
- Vitest integration tests

**E2E Tests:**
- Playwright or Cypress
- Critical user flows (signup → analyze → results)
- Cross-browser testing

**Example Unit Test:**
```typescript
// __tests__/utils/fileValidation.test.ts
import { validateImageFile } from '../utils/fileValidation';

describe('validateImageFile', () => {
  it('should reject files larger than 5MB', async () => {
    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'large.jpg');
    const result = await validateImageFile(largeFile);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('too large');
  });
  
  it('should accept valid JPEG files', async () => {
    // Mock JPEG file with correct magic bytes
    const buffer = new Uint8Array([0xFF, 0xD8, 0xFF, ...]);
    const jpegFile = new File([buffer], 'photo.jpg', { type: 'image/jpeg' });
    const result = await validateImageFile(jpegFile);
    expect(result.valid).toBe(true);
  });
});
```

---

## Environment Configuration

### Frontend Environment Variables

**File:** `.env` (root directory)

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_public_key_here

# AI Service (for client-side config only - not used directly)
VITE_GEMINI_API_KEY=your_gemini_api_key
```

**Usage:**
```typescript
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
```

### Backend Environment Variables

**File:** `backend/.env`

```bash
# Supabase (Service Role - NEVER expose to frontend)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_secret_key

# Google Gemini AI
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
GEMINI_API_KEY=your_gemini_api_key  # Alias

# KIE.AI (Optional)
USE_KIE_IMAGE=true
KIE_API_KEY=your_kie_api_key

# Server Configuration
PORT=3001
NODE_ENV=production
```

**Security Rules:**
- ✅ `VITE_*` variables are safe for frontend
- ❌ `SUPABASE_SERVICE_KEY` must NEVER be in frontend
- ❌ API keys should only be in backend
- ✅ Use `.env.example` for templates (no secrets)

### Environment File Structure

```
face-ai-dev/
├── .env                    # Frontend variables (VITE_*)
├── .env.example            # Frontend template
├── backend/
│   ├── .env                # Backend variables (secrets)
│   └── .env.example        # Backend template
└── .gitignore              # Excludes .env files
```

**Example `.gitignore`:**
```
.env
.env.local
.env.*.local
backend/.env
backend/.env.local
```

---

## Build & Deployment

### Development Workflow

```bash
# 1. Install dependencies
npm install

# 2. Start frontend dev server
npm run dev  # Runs on http://localhost:5173

# 3. Start backend server (separate terminal)
cd backend
node server.js  # Runs on http://localhost:3001
```

### Production Build

```bash
# Type check
npm run typecheck

# Lint code
npm run lint

# Build for production
npm run build

# Output: dist/ directory with optimized static files
```

### Deployment Architecture

**Hosting:** Vercel (recommended)

**Why Vercel?**
- Zero-config deployment
- Serverless functions for API routes
- Automatic HTTPS
- Edge network (fast globally)
- Git integration (auto-deploy on push)

**Deployment Steps:**

1. **Install Vercel CLI:**
```bash
npm i -g vercel
```

2. **Link Project:**
```bash
vercel link
```

3. **Set Environment Variables:**
```bash
# Production variables
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production
vercel env add GOOGLE_GENERATIVE_AI_API_KEY production
```

4. **Deploy:**
```bash
vercel --prod
```

**Vercel Configuration:**
```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "vite",
  "functions": {
    "api/**/*.js": {
      "memory": 1024,
      "maxDuration": 300
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" }
  ]
}
```

### Database Deployment

**Initial Setup:**
1. Create Supabase project
2. Copy connection strings
3. Run migrations in SQL Editor

**Migrations:**
```bash
# 1. Run base schema
# Copy setup-database.sql → Supabase SQL Editor → Execute

# 2. Run additional schemas
# Copy database/transformation_images_schema.sql → Execute
```

**Backup Strategy:**
- Supabase automatic daily backups
- Manual backups via Supabase dashboard
- Export SQL for local copies

---

## Key Files Reference

### Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | Dependencies, scripts, and project metadata |
| `vite.config.ts` | Vite build configuration and dev server |
| `tailwind.config.js` | Tailwind CSS customization (colors, fonts) |
| `tsconfig.json` | TypeScript compiler options |
| `tsconfig.app.json` | TypeScript app-specific config |
| `tsconfig.node.json` | TypeScript Node.js config |
| `vercel.json` | Vercel deployment configuration |
| `components.json` | Shadcn/UI component library config |
| `.env` | Frontend environment variables |
| `backend/.env` | Backend secrets and API keys |

### Entry Points

| File | Purpose |
|------|---------|
| `index.html` | HTML template (loads main.tsx) |
| `src/main.tsx` | React app initialization |
| `src/App.tsx` | Root component with routing |
| `api/analyze.js` | Facial analysis API endpoint |
| `api/generate-transformation.js` | Image transformation endpoint |
| `backend/server.js` | Express server (alternative to serverless) |

### Core Components

| Component | Purpose |
|-----------|---------|
| `AuthContext.tsx` | Global authentication state |
| `ProtectedRoute.tsx` | Route guard for authenticated pages |
| `ImageUpload.tsx` | File upload with validation |
| `InteractiveDashboard.tsx` | Analysis results visualization |
| `TransformationView.tsx` | Before/after image slider |
| `Login.tsx` / `Signup.tsx` | Authentication forms |

### Service Modules

| Service | Purpose |
|---------|---------|
| `supabaseClient.ts` | Database and auth client |
| `geminiService.ts` | AI analysis proxy |
| `imageStorageService.ts` | Image upload/download |
| `transformationService.ts` | Transformation API client |

### Shared Utilities

| Module | Purpose |
|--------|---------|
| `shared/auth/supabaseAuth.js` | JWT verification |
| `shared/validation/imageValidator.js` | Image validation |
| `shared/gemini/geminiClientSDK.js` | Gemini API client |
| `shared/utils/imageProcessor.js` | EXIF stripping |
| `shared/schemas/analysisSchema.js` | Zod type schemas |

---

## Common Patterns

### 1. API Request Pattern

```typescript
// Pattern: Service → Auth → API → Error Handling

async function makeApiRequest() {
  try {
    // 1. Get auth token
    const token = await getAuthToken();
    
    // 2. Make request
    const response = await fetch(API_URL + '/api/endpoint', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    
    // 3. Handle errors
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Request failed');
    }
    
    // 4. Return data
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}
```

### 2. Form Submission Pattern

```typescript
const [formData, setFormData] = useState({ email: '', password: '' });
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setError(null);
  
  try {
    await submitForm(formData);
    navigate('/success');
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};
```

### 3. Data Fetching Pattern

```typescript
// Pattern: useEffect → Fetch → Update State

const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

useEffect(() => {
  let mounted = true;
  
  async function fetchData() {
    try {
      const result = await apiService.getData();
      if (mounted) {
        setData(result);
      }
    } catch (err) {
      if (mounted) {
        setError(err.message);
      }
    } finally {
      if (mounted) {
        setLoading(false);
      }
    }
  }
  
  fetchData();
  
  return () => { mounted = false; };
}, [/* dependencies */]);
```

### 4. Conditional Rendering Pattern

```typescript
// Pattern: Loading → Error → Data

if (loading) {
  return <LoadingSpinner />;
}

if (error) {
  return (
    <ErrorMessage 
      message={error} 
      onRetry={() => refetch()} 
    />
  );
}

if (!data) {
  return <EmptyState />;
}

return <DataView data={data} />;
```

---

## Troubleshooting

### Common Issues

#### 1. Supabase Connection Errors

**Symptom:** "Failed to fetch" or "Network error"

**Solutions:**
- Check `.env` file has correct `VITE_SUPABASE_URL`
- Verify Supabase project is active (not paused)
- Check browser console for CORS errors
- Ensure anon key is correct (not service role key)

**Debug:**
```typescript
// Test Supabase connection
console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);
const { data, error } = await supabase.from('user_profiles').select('count');
console.log('Test query:', { data, error });
```

#### 2. Authentication Not Persisting

**Symptom:** User logged out on page refresh

**Solutions:**
- Check `persistSession: true` in Supabase config
- Verify localStorage not blocked (private browsing)
- Check for conflicting auth state updates
- Clear browser cache and try again

**Debug:**
```typescript
// Check stored session
const session = localStorage.getItem('supabase.auth.token');
console.log('Stored session:', session);
```

#### 3. RLS Policy Blocking Queries

**Symptom:** "Row level security policy violation"

**Solutions:**
- Verify user is authenticated (`auth.uid()` not null)
- Check policy matches query type (SELECT/INSERT/UPDATE/DELETE)
- Ensure user owns the data being accessed
- Test with service role key (bypass RLS for debugging)

**Debug:**
```sql
-- Test if user is authenticated
SELECT auth.uid();

-- Test query with explicit user_id
SELECT * FROM analysis_reports WHERE user_id = auth.uid();
```

#### 4. Image Upload Fails

**Symptom:** "Invalid image" or "Upload failed"

**Solutions:**
- Check file size < 5MB
- Verify file type is JPEG/PNG/WebP
- Ensure image dimensions are reasonable
- Test with a different image

**Debug:**
```typescript
console.log('File size:', file.size);
console.log('File type:', file.type);
console.log('File name:', file.name);

// Read first bytes
const buffer = await file.arrayBuffer();
const bytes = new Uint8Array(buffer);
console.log('Magic bytes:', bytes.slice(0, 4));
```

#### 5. Transformation Generation Timeout

**Symptom:** Request hangs or times out after 60s

**Solutions:**
- Increase Vercel function timeout (max 300s)
- Check Gemini API quota not exceeded
- Verify image size is reasonable (< 5MB)
- Try KIE.AI as alternative (faster)

**Debug:**
```javascript
// Check timeout configuration
// vercel.json
{
  "functions": {
    "api/generate-transformation.js": {
      "maxDuration": 300
    }
  }
}
```

---

## Next Steps for Junior Developers

### Learning Path

1. **Week 1: Frontend Basics**
   - Explore React components in `src/components`
   - Understand routing in `App.tsx`
   - Study Tailwind CSS classes used

2. **Week 2: State Management**
   - Analyze `AuthContext.tsx`
   - Trace user login flow
   - Understand service layer pattern

3. **Week 3: Backend Integration**
   - Read API endpoints in `/api`
   - Understand authentication flow
   - Study image validation logic

4. **Week 4: Database**
   - Review database schema
   - Understand RLS policies
   - Practice writing queries

5. **Week 5: AI Integration**
   - Study Gemini prompt engineering
   - Understand image processing pipeline
   - Analyze transformation logic

### Suggested First Tasks

**Easy:**
- [ ] Add a new color to Tailwind config
- [ ] Create a simple React component
- [ ] Add a new route to App.tsx

**Medium:**
- [ ] Add a new field to user profile
- [ ] Create a new dashboard metric card
- [ ] Implement a loading skeleton

**Hard:**
- [ ] Add a new analysis feature
- [ ] Implement OAuth login (Google/GitHub)
- [ ] Add image comparison feature

### Resources

- **React:** https://react.dev
- **TypeScript:** https://www.typescriptlang.org/docs
- **Tailwind CSS:** https://tailwindcss.com/docs
- **Supabase:** https://supabase.com/docs
- **Vite:** https://vitejs.dev/guide

---

## Conclusion

FACE│SCIENT is a modern, secure, and scalable web application built with industry-standard technologies. This architecture supports rapid feature development while maintaining security and performance.

Key architectural strengths:
- ✅ Type-safe with TypeScript
- ✅ Secure by default (RLS, JWT, HTTPS)
- ✅ Scalable serverless architecture
- ✅ Modern React patterns
- ✅ Well-organized codebase

For questions or contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).

---

**Last Updated:** October 28, 2025  
**Version:** 2.0  
**Maintained By:** Project Robin Team
