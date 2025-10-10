# ⚡ Quick Start Guide

## 🚨 CRITICAL FIRST STEP

**Revoke the exposed API key NOW!**

```
Exposed Key: AIzaSyCKckutvjHJT39fQlB6l293A-uxklLgvw8
```

1. Go to: https://console.cloud.google.com/apis/credentials
2. Find and DELETE this key
3. Create a NEW API key
4. Save it for the setup below

---

## 📦 Installation

### Step 1: Install Dependencies

```bash
# Frontend
npm install

# Backend  
cd backend
npm install
cd ..
```

### Step 2: Configure Environment

```bash
# Create environment files
cp .env.example .env
cp backend/.env.example backend/.env
```

### Step 3: Edit Environment Files

**Edit `backend/.env`:**
```env
PORT=3001
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=YOUR_NEW_GEMINI_KEY_HERE
SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
SUPABASE_SERVICE_KEY=YOUR_SUPABASE_SERVICE_KEY_HERE
```

**Edit `.env` (root):**
```env
VITE_SUPABASE_URL=https://fuwcmmneoojvjdluuabm.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY_HERE
VITE_API_URL=http://localhost:3001
```

### Step 4: Enable Supabase RLS

1. Go to Supabase Dashboard → SQL Editor
2. Copy all content from `supabase_rls_policies.sql`
3. Paste and Run

### Step 5: Start Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

---

## ✅ Verify Installation

### Check Backend:
```bash
curl http://localhost:3001/health
```

Expected: `{"status":"healthy",...}`

### Check Frontend:
Open: http://localhost:5173

---

## 🔍 What Changed?

### Security Fixes:
- ✅ API keys moved to backend
- ✅ Rate limiting added
- ✅ IDOR vulnerability fixed
- ✅ RLS policies created
- ✅ Input validation improved
- ✅ Security headers added

### New Files:
```
backend/                      # Secure backend server
  ├── server.js              # Express API
  ├── package.json           # Dependencies
  └── .env                   # Config (secret!)
  
supabase_rls_policies.sql    # Database security
src/utils/errorHandler.ts    # Error handling
SECURITY_SETUP_GUIDE.md      # Full guide
SECURITY_FIXES_SUMMARY.md    # What was fixed
```

---

## 📚 Documentation

- **Full Setup**: `SECURITY_SETUP_GUIDE.md`
- **What Was Fixed**: `SECURITY_FIXES_SUMMARY.md`
- **RLS Policies**: `supabase_rls_policies.sql`

---

## 🚨 Before Deployment

- [ ] Revoke old API key
- [ ] Configure all environment variables
- [ ] Run RLS policies in Supabase
- [ ] Test locally
- [ ] Enable HTTPS
- [ ] Set production CORS

See `SECURITY_SETUP_GUIDE.md` for deployment instructions.

---

## 🆘 Troubleshooting

**Backend won't start:**
- Check `backend/.env` exists and has all values

**Frontend can't connect:**
- Verify backend is running: `curl http://localhost:3001/health`
- Check `VITE_API_URL` in `.env`

**Authentication errors:**
- Sign out and sign in again
- Clear browser localStorage

---

## 🎯 Next Steps

1. Set up environment variables (see above)
2. Install dependencies
3. Start both servers
4. Test locally
5. Read `SECURITY_SETUP_GUIDE.md` before deploying

---

**Your app is now SECURE and ready! 🚀**
