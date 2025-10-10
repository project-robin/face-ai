# Complete Supabase Project Setup Guide

## Current Situation
The MCP tools are configured for a project that doesn't exist in your account (`gqfiymyuvmwfhnqvdv`). We need to create a new project in your account.

## Step-by-Step Instructions

### Step 1: Create New Supabase Project (5 minutes)

1. **Go to your Supabase dashboard:**
   - Open: https://supabase.com/dashboard/org/exowgjovfvdharisjyxz
   
2. **Click "New project" button**

3. **Fill in project details:**
   - **Name:** `face-ai-analysis` (or your choice)
   - **Database Password:** Create a strong password (SAVE THIS!)
   - **Region:** Choose closest to you (e.g., US East, Europe West)
   - **Pricing Plan:** Free (perfect for development)

4. **Click "Create new project"**
   - Wait 1-2 minutes for project to be created

5. **Once created, note down:**
   - Project URL (will look like: `https://xxxxxxxx.supabase.co`)
   - Project Reference ID (the `xxxxxxxx` part)

### Step 2: Get Your API Keys (2 minutes)

1. **In your new project dashboard:**
   - Click on **Settings** (gear icon on left sidebar)
   - Click on **API**

2. **Copy these values:**
   - **Project URL:** `https://xxxxxxxx.supabase.co`
   - **anon public key:** (starts with `eyJ...`)
   
   Keep these handy for the next step!

### Step 3: Update Application Configuration (1 minute)

**Option A: Use the interactive script (Recommended)**

Run this command in PowerShell:
```powershell
.\setup-supabase.ps1
```

The script will prompt you for:
- Your Project URL
- Your anon public key

**Option B: Manual setup**

1. Edit the `.env` file and replace with your values:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
VITE_GEMINI_API_KEY=your_gemini_key_here
```

2. Edit `src/services/supabaseClient.ts` line 3:
```typescript
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR_PROJECT_ID.supabase.co';
```

### Step 4: Create Database Tables (3 minutes)

1. **Go to SQL Editor in your project:**
   - Click **SQL Editor** in the left sidebar
   - Click **New query**

2. **Copy and paste this entire SQL script:**

```sql
-- Create user profiles table
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create analysis reports table
CREATE TABLE IF NOT EXISTS public.analysis_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  image_url TEXT,
  overall_score NUMERIC(3,1),
  percentile NUMERIC(3,1),
  attractiveness_score NUMERIC(3,1),
  facial_harmony NUMERIC(3,1),
  skin_quality NUMERIC(3,1),
  analysis_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id)
);

-- Enable Row Level Security
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_reports ENABLE ROW LEVEL SECURITY;

-- Create policies for user_profiles
CREATE POLICY "Users can view their own profile" ON public.user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create policies for analysis_reports
CREATE POLICY "Users can view their own reports" ON public.analysis_reports
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reports" ON public.analysis_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reports" ON public.analysis_reports
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_analysis_reports_user_id ON public.analysis_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_reports_created_at ON public.analysis_reports(created_at DESC);

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

3. **Click "Run" button** (or press Ctrl+Enter)

4. **Verify success:**
   - You should see "Success. No rows returned"
   - Check the **Table Editor** to see your new tables

### Step 5: Enable Email Authentication (1 minute)

1. **Go to Authentication settings:**
   - Click **Authentication** in left sidebar
   - Click **Providers**

2. **Enable Email provider:**
   - Make sure **Email** is toggled ON
   - Configure email settings if needed

3. **(Optional) Disable email confirmation for testing:**
   - Click **Settings** under Authentication
   - Scroll to **Email Auth**
   - Toggle OFF "Enable email confirmations" (for testing only!)

### Step 6: Install Dependencies and Run (2 minutes)

```powershell
# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:5173 in your browser.

### Step 7: Test Everything! 🎉

1. **Click "Sign Up"**
   - Enter name, email, password
   - Check email for verification (or skip if disabled)

2. **Click "Sign In"**
   - Enter credentials
   - Should redirect to profile

3. **Upload a photo**
   - Go to Home
   - Upload a frontal face photo
   - Wait for analysis
   - Results should auto-save!

4. **View Profile**
   - Click "Profile" in navigation
   - See your saved analysis
   - Click report to view details

## Troubleshooting

### "Supabase anonymous key is missing"
- Make sure you updated the `.env` file
- Restart the dev server: Stop it (Ctrl+C) and run `npm run dev` again

### "Invalid API key"
- Double-check you copied the **anon public** key (not service_role)
- Make sure there are no extra spaces
- The key should start with `eyJ`

### Tables not created
- Make sure you ran ALL the SQL in Step 4
- Check SQL Editor for error messages
- Verify you're in the correct project

### Can't sign up
- Check that Email provider is enabled
- Look at browser console for errors (F12)
- Check Supabase dashboard **Logs** section

## Summary

Once completed, you'll have:
- ✅ New Supabase project created
- ✅ Database tables with RLS policies
- ✅ Application configured with your keys
- ✅ Full authentication working
- ✅ User profiles and report storage

## Need Help?

If you encounter any issues:
1. Check the browser console (F12 → Console tab)
2. Check Supabase dashboard Logs section
3. Verify all environment variables are set correctly
4. Make sure dev server is running with the new config

---

**Total Time: ~15 minutes**
**Difficulty: Easy** (just follow the steps!)
