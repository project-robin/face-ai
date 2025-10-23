# FACE│SCIENT v2.0

> AI-Powered Scientific Facial Analysis Platform with Supabase Authentication

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5.3-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3.1-61dafb.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.2-646cff.svg)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-2.57.4-3ecf8e.svg)](https://supabase.com/)

## 🎯 Overview

FACE│SCIENT is a cutting-edge facial analysis application that uses AI to provide scientific, evidence-based aesthetic assessments. Built with React, TypeScript, and powered by Google's Gemini 2.5 Flash AI, it analyzes 15+ cephalometric measurements based on peer-reviewed research standards.

![Landing Page](docs/screenshots/landing.png)
![Analysis Dashboard](docs/screenshots/dashboard.png)

### ✨ Key Features

- 🔬 **Scientific Accuracy** - Based on Farkas (1994), Powell (1984), and Wen et al. (2015) standards
- 📊 **Calibrated Scoring** - Population-normalized 0-10 scale with no grade inflation
- 🎨 **15+ Metrics Analysis** - Comprehensive facial measurements across 4 categories
- 📈 **Interactive Dashboard** - Visual charts and progress indicators with Recharts
- ✨ **AI Transformation Preview** - Photorealistic before/after with strict identity preservation
- 🎫 **Daily Credits** - 2/day (free) with RLS-enforced tracking; upgrade-ready tiers
- 🎯 **Direct Analysis Flow** - Streamlined upload and analysis workflow
- 🔒 **Secure Authentication** - Full user authentication with Supabase
- 👤 **User Profiles** - Save and track analysis history
- 💾 **Auto-Save Reports** - Automatic report storage for logged-in users
- 🎭 **Protected Routes** - Authentication-required analysis features
- 📱 **Responsive Design** - Beautiful Muse-inspired minimal UI
- ✅ **Enhanced Validation** - Robust file validation with magic byte verification

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account (free tier works)
- Gemini API key

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/face-ai-analysis.git
cd face-ai-analysis

# 2. Install dependencies
npm install

# 3. Frontend environment (.env)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key

# 4. Backend environment (backend/.env)
GEMINI_API_KEY=your_gemini_api_key
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key

# 5. Run database migrations (in Supabase SQL Editor)
# Copy and run setup-database.sql
# Then run database/transformation_images_schema.sql

# 6. Start services
# Terminal A (backend)
node backend/server.js
# Terminal B (frontend)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) 🎉

## 📖 Documentation

| Document | Description |
|----------|-------------|
| [**Setup Guide**](SETUP.md) | Complete setup instructions |
| [**Quick Start**](QUICKSTART.md) | Get running in 5 minutes |
| [**Authentication**](AUTH_PROTECTION.md) | Auth system documentation |
| [**Dependencies**](DEPENDENCIES.md) | Package documentation |
| [**Implementation**](IMPLEMENTATION_SUMMARY.md) | Technical details |
| [**Transformation Overview**](TRANSFORMATION_ARCHITECTURE.md) | System architecture |
| [**Transformation Implementation**](TRANSFORMATION_IMPLEMENTATION.md) | Developer guide |
| [**Transformation Quick Start**](TRANSFORMATION_QUICKSTART.md) | Use the feature |

## 🏗️ Project Structure

```
face-ai-analysis/
├── src/
│   ├── components/                  # React components
│   │   ├── dashboard/               # Interactive dashboard components
│   │   │   ├── InteractiveDashboard.tsx
│   │   │   ├── MetricCard.tsx
│   │   │   ├── ActionCard.tsx
│   │   │   └── ProgressBar.tsx
│   │   ├── infographics/            # Data visualization components
│   │   │   ├── CircularProgress.tsx
│   │   │   └── ComparisonChart.tsx
│   │   ├── ImageUpload.tsx
│   │   ├── Login.tsx
│   │   ├── Signup.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── ResultsView.tsx
│   │   └── TransformationView.tsx   # Before/After slider view
│   ├── contexts/                    # React contexts
│   │   └── AuthContext.tsx
│   ├── pages/                       # Page components
│   │   ├── LandingPage.tsx
│   │   ├── DirectAnalysisPage.tsx
│   │   ├── UploadPage.tsx
│   │   ├── AnalyzingPage.tsx
│   │   ├── ResultsPage.tsx          # Triggers transformation generation
│   │   ├── UserProfile.tsx
│   │   └── ReportDetail.tsx
│   ├── services/                    # API services
│   │   ├── supabaseClient.ts
│   │   ├── geminiService.ts
│   │   └── transformationService.ts # Transformation API client
│   ├── utils/                       # Utility functions
│   │   ├── fileValidation.ts
│   │   ├── errorHandler.ts
│   │   └── verifyRLS.ts
│   └── App.tsx                      # Main app
├── api/                             # Serverless API routes
│   ├── analyze.js
│   └── check-quality.js
├── backend/                         # Backend server (Express)
│   ├── server.js
│   └── utils/
│       ├── imagePromptBuilder.js    # Prompt builder for image edits
│       ├── imageProcessor.js        # EXIF stripping & processing
│       └── sanitizeFilename.js      # Filename validation/sanitization
├── database/                        # Database schemas
│   ├── product_recommendations_schema.sql
│   └── transformation_images_schema.sql
├── setup-database.sql               # Base database migration
└── package.json                     # Dependencies
```

## 🖼️ Image Transformation (Photorealistic)

- Trigger from the Results page via “✨ Visualize Your Potential”.
- Identity-preserving edits with Gemini 2.5 Flash Image; typical generation: 10–20s.
- Daily credits: Free tier gets 2/day; credits shown in UI and enforced with Supabase RLS.
- Backend: `POST /api/generate-transformation` (JWT required), EXIF stripping, input validation, and rate limiting.

## 🔒 Authentication & Security

### Features
✅ Email/Password authentication  
✅ Protected routes requiring login  
✅ Row Level Security (RLS)  
✅ Automatic profile creation  
✅ Session persistence  

### User Flow
1. **New User**: Landing Page → Sign Up → Upload/Analyze
2. **Returning**: Sign In → Upload/Analyze
3. **Authenticated**: Full access + saved reports

## 🎨 Tech Stack

**Frontend**
- React 18.3 + TypeScript 5.5
- Vite 5.4 (Build tool)
- React Router 6.26 (Routing)
- Tailwind CSS 3.4 (Styling)
- Framer Motion + GSAP (Animations)
- Recharts 3.2 (Data visualization)
- Lucide React (Icons)

**Backend**
- Supabase 2.57 (Auth + Database)
- Google Gemini 2.5 Flash (AI Analysis)
- PostgreSQL (via Supabase)

## 📊 Database Schema

### Tables

**`user_profiles`**
- Auto-created on signup
- Linked to auth.users
- RLS enabled

**`analysis_reports`**
- Stores analysis results
- JSONB for detailed data
- User-isolated with RLS

## 🔧 Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run preview      # Preview build
npm run lint         # Lint code
npm run typecheck    # Type checking
```

## 🌟 Features

### Analysis Categories
- **Eye Area**: Canthal tilt, palpebral fissure, under-eye support
- **Proportions**: Facial thirds, rule of fifths, facial index
- **Jaw & Profile**: Gonial angle, chin projection
- **Harmony**: Nose, lips, cheekbones, symmetry, skin

### Scoring
- **0-10 Scale**: Population-normalized
- **Percentile**: vs general population
- **Short/Long-Term**: Different contexts
- **Scientific**: Evidence-based markers

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Supabase key missing | Add to `.env` and restart |
| Auth not working | Check Email provider in Supabase |
| Database errors | Verify migrations ran successfully |

See [SETUP.md](SETUP.md) for more.

## 📈 Roadmap

- [ ] OAuth providers (Google, GitHub)
- [ ] Profile photo upload
- [ ] PDF export
- [ ] Photo comparison
- [ ] Mobile app
- [ ] Admin dashboard

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repo
2. Create feature branch (`git checkout -b feature/Amazing`)
3. Commit changes (`git commit -m 'Add Amazing'`)
4. Push (`git push origin feature/Amazing`)
5. Open Pull Request

## 📄 License

MIT License - see [LICENSE](LICENSE)

## 🙏 Acknowledgments

- Research: Farkas (1994), Powell (1984), Wen et al. (2015)
- AI: Google Gemini 2.5 Flash
- UI: Muse design principles
- Backend: Supabase

## 📞 Support

- 🐛 [Issues](https://github.com/yourusername/face-ai-analysis/issues)
- 📖 [Documentation](SETUP.md)
- 💬 [Discussions](https://github.com/yourusername/face-ai-analysis/discussions)

---

**Built with ❤️ using React, TypeScript, Supabase, and AI**

⭐ Star this repo if you find it useful!
