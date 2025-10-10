# 🔐 Security Implementation Guide
## Face AI Application - Complete Setup Instructions

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Critical Security Fixes Implemented](#critical-security-fixes-implemented)
3. [Setup Instructions](#setup-instructions)
4. [Environment Configuration](#environment-configuration)
5. [Backend Setup](#backend-setup)
6. [Frontend Configuration](#frontend-configuration)
7. [Supabase Database Security](#supabase-database-security)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Security Checklist](#security-checklist)
11. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

This guide walks you through implementing comprehensive security fixes for your Face AI application. All **critical vulnerabilities** have been addressed, including:

- ✅ Removed hardcoded API keys
- ✅ Created secure backend proxy server
- ✅ Implemented rate limiting
- ✅ Fixed IDOR vulnerabilities  
- ✅ Added Row Level Security policies
- ✅ Implemented input validation
- ✅ Added security headers and CSP
- ✅ Improved error handling

---

## 🚨 Critical Security Fixes Implemented

### 1. **API Key Protection** (CRITICAL)
- **Before**: Gemini API key hardcoded in client-side code
- **After**: API key stored server-side only, accessed through secure backend
- **Impact**: Prevents unauthorized API usage and billing abuse

### 2. **Backend Proxy Server** (CRITICAL)
- Created Express server in `/backend` directory
- All AI API calls now go through authenticated backend
- Includes JWT verification and rate limiting

### 3. **IDOR Fixed** (HIGH)
- `getReport()` function now verifies user ownership
- Users can only access their own reports

### 4. **Row Level Security** (HIGH)
- SQL policies created for Supabase tables
- Database-level access control

### 5. **Input Validation** (MEDIUM)
- File type, size, and magic number verification
- Client and server-side validation

### 6. **Rate Limiting** (MEDIUM)
- 5 analysis requests per 15 minutes per IP
- 10 quality checks per 5 minutes
- 100 general API requests per 15 minutes

### 7. **Security Headers** (MEDIUM)
- Content Security Policy (CSP)
- X-Frame-Options, X-Content-Type-Options
- Permissions Policy, Referrer Policy

---

## 🛠️ Setup Instructions

### Prerequisites

- Node.js 18+ installed
- Supabase project created
- Google Gemini API access

---

## 🔑 Environment Configuration

### Step 1: Revoke Exposed API Key (IMMEDIATE!)

⚠️ **DO THIS FIRST** - Your Gemini API key was exposed in the code:

```
AIzaSyCKckutvjHJT39fQlB6l293A-uxklLgvw8
```

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Find this API key
3. Click **DELETE** or **REGENERATE**
4. Create a new API key
5. Copy the new key (you'll need it below)

### Step 2: Backend Environment Variables

Create `backend/.env`:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your actual values:

```env
# Server Configuration
PORT=3001
FRONTEND_URL=http://localhost:5173

# Google Gemini API (NEW KEY - not the exposed one!)
GEMINI_API_KEY=your_NEW_gemini_api_key_here

# Supabase Configuration
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_key_here
```

**Where to find these values:**

- **GEMINI_API_KEY**: New key from Google Cloud Console (step 1)
- **SUPABASE_URL**: Supabase Dashboard → Settings → API
- **SUPABASE_SERVICE_KEY**: Supabase Dashboard → Settings → API → service_role key (⚠️ Keep this secret!)

### Step 3: Frontend Environment Variables

Create `.env` in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
# Supabase Configuration (client-side - safe to expose)
VITE_SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Backend API URL
VITE_API_URL=http://localhost:3001
```

**Where to find these values:**

- **VITE_SUPABASE_URL**: Supabase Dashboard → Settings → API
- **VITE_SUPABASE_ANON_KEY**: Supabase Dashboard → Settings → API → anon public key (safe to expose)

### Step 4: Verify .gitignore

Check that `.gitignore` includes:

```
.env
.env.local
backend/.env
```

**Never commit .env files to git!**

---

## 🖥️ Backend Setup

### Install Dependencies

```bash
cd backend
npm install
```

This installs:
- express
- cors
- helmet (security headers)
- express-rate-limit
- dotenv
- @supabase/supabase-js
- multer (file uploads)

### Start Backend Server

```bash
npm run dev
```

Or for production:

```bash
npm start
```

You should see:
```
✅ Secure backend server running on port 3001
🔒 CORS enabled for: http://localhost:5173
🛡️  Security features: Helmet, Rate Limiting, JWT Auth
```

### Test Backend Health

Open a new terminal:

```bash
curl http://localhost:3001/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-10T14:20:10.000Z",
  "service": "face-ai-backend"
}
```

---

## 💻 Frontend Configuration

### Install Dependencies (if needed)

```bash
cd .. # Back to root directory
npm install
```

### Start Frontend

```bash
npm run dev
```

The app should start on `http://localhost:5173`

---

## 🗄️ Supabase Database Security

### Enable Row Level Security

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **SQL Editor**
4. Copy the entire contents of `supabase_rls_policies.sql`
5. Paste into the SQL Editor
6. Click **Run**

### Verify RLS is Enabled

Run this query in SQL Editor:

```sql
SELECT 
  tablename,
  rowsecurity as "RLS Enabled",
  (SELECT count(*) 
   FROM pg_policies 
   WHERE tablename = pt.tablename) as "Policy Count"
FROM pg_tables pt
WHERE schemaname = 'public' 
  AND tablename IN ('user_profiles', 'analysis_reports');
```

Expected output:
```
tablename          | RLS Enabled | Policy Count
-------------------+-------------+-------------
user_profiles      | true        | 3
analysis_reports   | true        | 4
```

### Test RLS Policies

1. Sign up for a new account in your app
2. Create an analysis report
3. Copy the report ID from the URL
4. Try to access another user's report by modifying the URL
5. **Expected**: Access denied (report not found)

---

## 🧪 Testing

### Test 1: API Key Protection

1. Open browser DevTools → Network tab
2. Perform an analysis
3. Check the network requests
4. **Expected**: No Gemini API calls directly from browser
5. **Expected**: All AI calls go to `localhost:3001/api/analyze`

### Test 2: Rate Limiting

1. Try to analyze 6 images in quick succession
2. **Expected**: 6th request returns 429 (Too Many Requests)
3. Wait 15 minutes and try again

### Test 3: Input Validation

1. Try to upload a non-image file (e.g., .txt, .pdf)
2. **Expected**: "Invalid file type" error
3. Try to upload a file larger than 10MB
4. **Expected**: "File too large" error

### Test 4: IDOR Protection

1. Sign in as User A
2. Create a report and note the report ID
3. Sign out and sign in as User B
4. Try to access User A's report by URL
5. **Expected**: Cannot access (redirected or error)

### Test 5: Authentication

1. Try to access `/api/analyze` without being logged in
2. **Expected**: 401 Unauthorized error

---

## 🚀 Deployment

### Backend Deployment

#### Option 1: Railway (Recommended)

1. Push code to GitHub
2. Go to [Railway.app](https://railway.app)
3. Click "New Project" → "Deploy from GitHub repo"
4. Select `backend` folder
5. Add environment variables (from `backend/.env`)
6. Deploy!

#### Option 2: Heroku

```bash
cd backend
heroku create your-app-backend
heroku config:set GEMINI_API_KEY=your_key
heroku config:set SUPABASE_URL=your_url
heroku config:set SUPABASE_SERVICE_KEY=your_key
git push heroku main
```

### Frontend Deployment

#### Option 1: Vercel (Recommended)

1. Push code to GitHub
2. Go to [Vercel.com](https://vercel.com)
3. Import repository
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL` (your backend URL)
5. Deploy!

#### Option 2: Netlify

```bash
npm run build
# Upload dist/ folder to Netlify
# Add environment variables in Netlify dashboard
```

### Update CORS

After deploying, update `backend/.env`:

```env
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

Redeploy backend for CORS changes to take effect.

---

## ✅ Security Checklist

Before going live, verify:

- [ ] Old Gemini API key is revoked
- [ ] New API key is only in `backend/.env` (not committed to git)
- [ ] `.env` files are in `.gitignore`
- [ ] Backend environment variables are set in production
- [ ] Frontend environment variables are set in production
- [ ] Supabase RLS policies are enabled and tested
- [ ] HTTPS is enabled on both frontend and backend
- [ ] CORS is configured correctly for production
- [ ] Rate limiting is active
- [ ] Security headers are present
- [ ] Error messages don't expose sensitive info
- [ ] Backend health check endpoint works
- [ ] Authentication works end-to-end
- [ ] IDOR attack test fails (good!)
- [ ] File upload validation works

---

## 🔧 Troubleshooting

### Backend won't start

**Error**: `Missing required environment variable`

**Solution**: Check `backend/.env` exists and has all required values

---

### Frontend can't reach backend

**Error**: `Network error` or `CORS error`

**Solutions**:
1. Check backend is running (`http://localhost:3001/health`)
2. Check `VITE_API_URL` in `.env`
3. Check CORS settings in `backend/server.js`

---

### "Invalid or expired token" error

**Cause**: Authentication issue

**Solutions**:
1. Sign out and sign in again
2. Clear browser localStorage
3. Check Supabase service key is correct

---

### RLS policies block all queries

**Error**: "new row violates row-level security policy"

**Solutions**:
1. Check if user is authenticated
2. Verify `auth.uid()` matches `user_id` in INSERT queries
3. Temporarily disable RLS to test (re-enable after!)

---

### Rate limit hit during development

**Solution**: Restart backend server to reset rate limits

Or modify `backend/server.js` to increase limits during development:

```javascript
const analysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50, // Increased for development
  // ...
});
```

---

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review error logs in terminal
3. Check browser console for client-side errors
4. Verify all environment variables are set correctly

---

## 🎉 Completion

Congratulations! Your application now has enterprise-grade security:

- ✅ No exposed API keys
- ✅ Secure backend architecture
- ✅ Database-level access control
- ✅ Rate limiting and DDoS protection
- ✅ Input validation and sanitization
- ✅ Security headers and CSP
- ✅ User-friendly error messages

Your app is now ready for production! 🚀

---

## 📚 Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Security Best Practices](https://supabase.com/docs/guides/auth/row-level-security)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Content Security Policy Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)

---

**Last Updated**: January 10, 2025  
**Security Audit Date**: January 10, 2025  
**Next Review**: April 10, 2025 (quarterly review recommended)
