# TEST PLAN: Verify Real Gemini Data Display

## 🎯 Objective
Confirm ResultsPage displays **real Gemini API data**, not hardcoded mock data.

## 📋 Test Steps

### 1. Start Backend Server
```powershell
cd "D:\building apps\face ai\face-ai-dev"
node backend/server.js
```
**Expected**: Server starts on port 3001

### 2. Start Frontend
```powershell
npm run dev
```
**Expected**: Vite server starts on port 5173

### 3. Open Browser DevTools
- Open Chrome
- Navigate to `http://localhost:5173`
- Open DevTools (F12)
- Go to Console tab

### 4. Upload Test Image
- Login to app
- Navigate to `/analysis` or `/upload`
- Upload a test face image
- Wait for analysis

### 5. Check Console Logs

**Look for these log entries:**

#### Frontend (AnalyzingPage):
```
[AnalyzingPage] Received result from Gemini API: {
  hasResult: true,
  absScore: <NUMBER>,
  percentile: <NUMBER>,
  featuresCount: <NUMBER>
}
[AnalyzingPage] Navigating to results with data
```

#### Frontend (ResultsPage):
```
[ResultsPage] Received results: {
  hasResults: true,
  resultsType: 'real-api-data',
  absScore: <NUMBER>,
  source: 'location.state.results'
}
```

#### Backend (Terminal):
```
[BACKEND] Gemini API returned: {
  abs: <NUMBER>,
  percentile: <NUMBER>,
  shortTerm: <NUMBER>,
  longTerm: <NUMBER>,
  ...
}
```

### 6. Verify Results Page Display

**Check these values on screen:**
- Current Rating: `X.X/10` 
- Percentile: `XXth percentile`
- Short-term score
- Long-term score
- Feature breakdown with scores

**CRITICAL**: The values should **match** the console logs, NOT the old hardcoded values:
- OLD (mock): abs: 52, percentile: 56
- NEW (real): Should vary based on actual image

### 7. Check Network Tab
- Go to Network tab
- Look for `/api/analyze` request
- Click on it
- Check Response tab
- Verify JSON structure matches interface

## ✅ Success Criteria

1. Console shows all 3 log entries with **same data**
2. Results page displays **matching values**
3. Backend terminal shows Gemini response
4. Values are **different** from hardcoded mock (52, 56, etc.)
5. No errors in console

## ❌ Failure Indicators

- Console shows `resultsType: 'no-data'`
- Results page shows familiar mock values (52/56)
- Backend logs missing
- Network request fails

## 🔧 Debugging

If test fails:
1. Check backend is running
2. Check .env has GEMINI_API_KEY
3. Check auth token is valid
4. Check CORS settings
5. Check rate limits not exceeded
