# ⚡ Execute Migration NOW

## Step 1: Run Migration in Supabase

In the Supabase SQL Editor tab where you pasted:

```sql
ALTER TABLE public.analysis_reports
ADD COLUMN IF NOT EXISTS playbook_data JSONB DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_analysis_reports_playbook_data
ON public.analysis_reports USING GIN (playbook_data);

COMMENT ON COLUMN public.analysis_reports.playbook_data IS
'Stores adaptive playbook data generated from analysis results.';
```

**→ Click the green "Run" button (top right)**

**Expected:** "Success. No rows returned"

---

## Step 2: Verify Column Added

Create another new query:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'analysis_reports' 
AND column_name = 'playbook_data';
```

**Click "Run"**

**Expected:**
```
column_name    | data_type
playbook_data  | jsonb
```

---

## Step 3: Test with New Analysis

1. Go to http://localhost:5173/analysis
2. Upload the user's image
3. Check consent boxes
4. Click "Analyze Photo"
5. Wait for results

**Expected:**
- "Adaptive Playbook" tab appears on results page
- Click tab → see 3 phases with steps

---

## Step 4: Check Profile

1. Go to http://localhost:5173/profile
2. Click the newest report (just created)

**Expected:**
- "Adaptive Playbook" tab appears
- Click tab → playbook data persists

---

## If Migration Fails

**Error: "column already exists"**
→ Column was already added (success!)

**Error: "permission denied"**
→ Use Supabase Dashboard (not CLI)

**Error: "syntax error"**
→ Copy EXACTLY from migration file (check quotes)

---

## Quick Verification

After clicking "Run", execute:

```sql
-- Check if playbook data exists in newest report
SELECT id, created_at, playbook_data IS NOT NULL as has_playbook
FROM public.analysis_reports
ORDER BY created_at DESC
LIMIT 5;
```

**Old reports:** `has_playbook = false` (expected)
**New reports (after migration):** `has_playbook = true` ✅

---

**ACTION REQUIRED:** Click "Run" button in Supabase SQL Editor now.
