# Quick Start Guide - FACE│SCIENT v2

## 🚀 Get Running in 5 Minutes

### Step 1: Add Your Supabase Key (2 mins)

Edit `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://gqfiymyuvmwfhnqvdv.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_KEY_HERE  👈 Add your key here
VITE_GEMINI_API_KEY=YOUR_GEMINI_KEY_HERE
```

**Where to get your Supabase key:**
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **Settings** → **API**
4. Copy the **anon/public** key (starts with `eyJ...`)

### Step 2: Install & Run (3 mins)

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open http://localhost:5173 in your browser.

## ✅ Test the Features

### 1. Sign Up (New User)
- Click **Sign Up** in the navigation
- Fill in your name, email, and password
- Check your email for verification link
- Click the verification link

### 2. Sign In
- Click **Sign In** in the navigation
- Enter your email and password
- You'll be redirected to your profile

### 3. Analyze a Photo
- Click **Home** or **New Analysis**
- Upload a frontal face photo
- Wait for analysis (15-30 seconds)
- View your results
- Results are automatically saved to your profile!

### 4. View Your Profile
- Click **Profile** in the navigation
- See your analysis history
- Click any report to view details
- Click **New Analysis** to analyze another photo

### 5. Sign Out
- Click **Sign Out** in the navigation
- You'll be redirected to the home page

## 🎨 Key Features

✨ **Authentication**
- Secure login/signup with email
- Session persistence (stays logged in)
- Protected user data

✨ **User Profile**
- Dashboard with statistics
- Analysis history
- View past reports anytime

✨ **Facial Analysis**
- AI-powered with Gemini 2.5 Flash
- 15+ scientific measurements
- Calibrated 0-10 scoring
- Detailed recommendations

✨ **Auto-Save**
- Analysis results automatically saved when logged in
- Access reports anytime from profile
- Guest users can analyze without saving

## 🐛 Common Issues

**Problem:** "Supabase anonymous key is missing"
**Solution:** Add your VITE_SUPABASE_ANON_KEY to .env and restart server

**Problem:** Can't sign up or login
**Solution:** 
- Check Supabase dashboard → Authentication → Providers
- Make sure Email provider is enabled

**Problem:** Email verification not working
**Solution:**
- Check spam folder
- In Supabase dashboard → Authentication → Settings
- Temporarily disable email confirmation for testing

## 📚 More Documentation

- Full setup instructions: See `SETUP.md`
- Implementation details: See `IMPLEMENTATION_SUMMARY.md`
- Supabase docs: https://supabase.com/docs

## 🎯 Architecture Overview

```
┌─────────────────────────────────────────────┐
│           FACE│SCIENT v2 App                │
├─────────────────────────────────────────────┤
│                                             │
│  Frontend (React + TypeScript)              │
│  ├── Authentication (Supabase Auth)         │
│  ├── User Profile Pages                     │
│  ├── Facial Analysis Flow                   │
│  └── Results Display                        │
│                                             │
│  Backend Services                           │
│  ├── Supabase (Auth + Database)             │
│  │   ├── user_profiles table               │
│  │   └── analysis_reports table            │
│  └── Gemini AI (Analysis Engine)            │
│                                             │
└─────────────────────────────────────────────┘
```

## 🎊 You're All Set!

Your FACE│SCIENT application is now ready with:
- ✅ Complete authentication system
- ✅ User profiles and report history
- ✅ Secure data storage
- ✅ Beautiful UI with Muse-inspired design
- ✅ Production-ready code

Enjoy analyzing! 🚀
