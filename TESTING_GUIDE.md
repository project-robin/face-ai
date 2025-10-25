# 🧪 Testing Guide - FACE│SCIENT Application

## 📋 Overview

The application has **two environments**:
- **Development**: Frontend (Vite) + Backend (Express) - requires running both
- **Production**: Vercel (frontend + serverless API) - single deployment

---

## 🔧 Development Testing (Local)

### Prerequisites

1. **Environment Variables Setup**

**Root `.env` file** (for frontend):
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
VITE_API_URL=http://localhost:3001
```

**`backend/.env` file** (for backend):
```bash
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key_here
PORT=3001
```

⚠️ **CRITICAL**: Never commit `.env` files! They're in `.gitignore`.

---

### Step 1: Install Dependencies

```bash
# Root dependencies (frontend + Vercel AI SDK)
npm install

# Backend dependencies
cd backend
npm install
cd ..
```

---

### Step 2: Start Backend Server

**Terminal 1:**
```bash
cd backend
npm start
```

**Expected output:**
```
✅ Backend server running on http://localhost:3001
✅ CORS enabled for http://localhost:5173
✅ Rate limiting active
✅ Security middleware loaded
```

**Backend provides:**
- `/api/analyze` - Facial analysis endpoint
- `/api/check-quality` - Image quality check
- `/api/quota-status` - User quota checking
- All other endpoints (transformation, timeline, etc.)

---

### Step 3: Start Frontend Dev Server

**Terminal 2:**
```bash
npm run dev
```

**Expected output:**
```
VITE v5.4.2  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

**Frontend provides:**
- React app with Vite hot reload
- Proxies API calls to `http://localhost:3001`

---

### Step 4: Test the Application

1. **Open browser**: http://localhost:5173
2. **Sign up/Login** with Supabase auth
3. **Upload an image** for analysis
4. **Verify**:
   - Quality check runs first
   - Analysis completes successfully
   - Results display correctly
   - No console errors

---

## 🚀 Production Testing (Vercel)

### Build and Test Locally

```bash
# Build production bundle
npm run build

# Preview production build
npm run preview
```

This tests the **production build** but still uses local backend.

---

### Deploy to Vercel

1. **Set environment variables in Vercel dashboard:**
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

2. **Deploy:**
   ```bash
   vercel --prod
   ```

3. **Test production URL**: https://your-app.vercel.app

In production, `/api/*` routes are handled by Vercel Serverless Functions (no separate backend needed).

---

## 🧪 Testing Checklist

### Phase 4: Vercel AI SDK Integration Testing

- [ ] **Backend starts without errors**
  - Check for "GEMINI_API_KEY" loaded
  - No import errors for `ai`, `@ai-sdk/google`, `zod`

- [ ] **Frontend connects to backend**
  - Check Network tab for API calls to `localhost:3001`
  - CORS headers present

- [ ] **Authentication works**
  - Sign up new user
  - Login existing user
  - Token passed in Authorization header

- [ ] **Quality check endpoint**
  - Upload valid frontal face image → `{ valid: true }`
  - Upload invalid image (side view) → `{ valid: false, reason: "..." }`
  - Check response is JSON (not raw text)

- [ ] **Analysis endpoint**
  - Upload valid image
  - Verify response structure matches `AnalysisResultSchema`:
    - `abs`, `percentile`, `shortTerm`, `longTerm` are numbers
    - `features` array has 6-8 items
    - `topActions` array has 3-5 items
    - No parsing errors in console

- [ ] **Zod validation working**
  - Check backend logs for validation errors (should be none)
  - Malformed responses should be caught by Zod

- [ ] **Error handling**
  - Invalid API key → "Invalid Gemini API key"
  - Quota exceeded → "Gemini API quota exceeded"
  - Network error → Proper error message

- [ ] **Performance**
  - Analysis completes in <10 seconds
  - No memory leaks
  - Cold start time acceptable

---

## 🐛 Troubleshooting

### Backend won't start

**Error: "Cannot find module 'ai'"**
```bash
cd backend
npm install ai @ai-sdk/google zod
```

**Error: "GEMINI_API_KEY is not defined"**
- Check `backend/.env` exists
- Verify `GEMINI_API_KEY=...` is set

---

### Frontend can't connect to backend

**Error: "Network Error" or "Failed to fetch"**
- Verify backend is running on port 3001
- Check `VITE_API_URL=http://localhost:3001` in root `.env`
- Check CORS is enabled in backend

---

### Zod validation errors

**Error: "Invalid response format from Gemini API"**
- Check Gemini API response in backend logs
- Verify schema matches actual response structure
- May need to adjust `AnalysisResultSchema` if Gemini output changed

---

### API returns raw text instead of JSON

**Old behavior (before Vercel AI SDK):**
- Gemini sometimes returned markdown code blocks
- Manual regex parsing would fail

**New behavior (with Vercel AI SDK):**
- `generateObject()` forces JSON output
- Zod validates structure
- Should never happen now

---

## 📊 Monitoring

### Backend Logs to Watch

```bash
# Good logs:
[SECURITY] Stripping EXIF metadata from analysis image
[BACKEND] Gemini API returned: { abs: 52, percentile: 52, ... }

# Bad logs:
Vercel AI SDK Gemini API error: Invalid API key
Zod validation error: Expected number, received string
```

### Frontend Console

```javascript
// Good:
[API] Gemini returned: { abs: 52, percentile: 52, ... }

// Bad:
Analysis error: Failed to analyze image
```

---

## 🎯 Success Criteria

✅ **Phase 3 integration successful if:**
1. Backend starts without import errors
2. Quality check returns valid JSON
3. Analysis returns structured data matching Zod schema
4. No manual JSON parsing errors
5. Error messages are specific (not generic)
6. Performance is comparable to old implementation

---

## 📝 Quick Test Script

Run this to verify everything works:

```bash
# Terminal 1
cd backend && npm start

# Terminal 2 (new terminal)
npm run dev

# Terminal 3 (new terminal)
curl -X POST http://localhost:3001/health
# Should return: {"status":"healthy","timestamp":"...","service":"face-ai-backend"}
```

Then test in browser at http://localhost:5173

---

## 🚀 Next Steps After Testing

If all tests pass:
1. ✅ Mark Phase 4 as complete
2. 🧹 Remove old files (`geminiClient.js`, `responseParser.js`)
3. 📝 Update documentation
4. 🚀 Deploy to production
5. 🎉 Celebrate successful migration!

