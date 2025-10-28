# 🐛 Issue: Playbook Not Showing on Profile Reports

## Root Cause Identified

**Issue:** User's saved reports don't show "Adaptive Playbook" tab when viewing from profile.

**Root Cause:** Database migration NOT executed - `playbook_data` column doesn't exist in `analysis_reports` table.

**Evidence:**
1. ✅ Reports ARE saving to profile (10 reports found)
2. ✅ Report detail page loads correctly
3. ❌ "Adaptive Playbook" tab is MISSING from tabs
4. ❌ Database column `playbook_data` doesn't exist yet

---

## Why This Happens

```typescript
// ReportDetail.tsx line 110
const savedPlaybook: AdaptivePlaybook | null = report.playbook_data;

// ReportDetail.tsx line 206-210  
{savedPlaybook && (
  <TabButton active={activeTab === 'playbook'} onClick={() => setActiveTab('playbook')}>
    Adaptive Playbook
  </TabButton>
)}
```

**Logic:** Tab only shows if `report.playbook_data` exists.

**Current State:** 
- `playbook_data` column doesn't exist in database
- All existing reports have `playbook_data = undefined`
- Conditional rendering hides the tab

---

## Solution Steps

### Step 1: Run Database Migration

**Go to Supabase Dashboard:**
1. Open https://supabase.com/dashboard
2. Navigate to your project: `fuwcmmneoojvjdluuabm`
3. Click **SQL Editor** in left sidebar
4. Click **New Query**

**Paste and Execute:**

```sql
-- Add playbook_data column to store adaptive playbooks
ALTER TABLE public.analysis_reports
ADD COLUMN IF NOT EXISTS playbook_data JSONB DEFAULT NULL;

-- Create GIN index for efficient JSONB queries
CREATE INDEX IF NOT EXISTS idx_analysis_reports_playbook_data 
ON public.analysis_reports USING GIN (playbook_data);

-- Add column documentation
COMMENT ON COLUMN public.analysis_reports.playbook_data IS 
'Stores adaptive playbook data generated from analysis results. JSONB format with phases, steps, metrics, and check-ins.';
```

**Click "Run"**

**Expected Output:** "Success. No rows returned"

---

### Step 2: Verify Migration

```sql
-- Check if column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'analysis_reports' 
AND column_name = 'playbook_data';
```

**Expected Output:**
```
column_name    | data_type
---------------|----------
playbook_data  | jsonb
```

---

### Step 3: Create New Analysis

1. Go to http://localhost:5173/analysis
2. Upload the user's image
3. Check consent boxes
4. Click "Analyze Photo"
5. Wait for results (15-30 seconds)

**Expected:**
- "Analysis saved to your profile" banner appears
- "Adaptive Playbook" tab is visible
- Clicking tab shows 3 phases with steps

---

### Step 4: Verify on Profile

1. Navigate to http://localhost:5173/profile
2. Find the NEW report (created after migration)
3. Click "View Details"

**Expected:**
- "Adaptive Playbook" tab appears in navigation
- Clicking tab loads saved playbook from database
- All phases, steps, metrics intact

---

## Important Notes

### Old Reports (Before Migration)
- **Will NOT have playbook tab** (expected behavior)
- `playbook_data` field is NULL for all pre-migration reports
- This is CORRECT - we only save playbooks for NEW analyses

### New Reports (After Migration)
- **Will have playbook tab** (if column exists)
- Code already saves playbook automatically on ResultsPage
- Playbook persists with report in database

---

## Testing Checklist

- [ ] Run SQL migration in Supabase
- [ ] Verify column exists in database
- [ ] Create new analysis with test image
- [ ] Verify playbook tab shows on ResultsPage
- [ ] Navigate to profile
- [ ] Click newly created report
- [ ] Verify playbook tab shows on ReportDetail
- [ ] Click playbook tab
- [ ] Verify all phases/steps render correctly
- [ ] Check old reports - no playbook tab (expected)

---

## Code Already Implemented

### ✅ ResultsPage.tsx
```typescript
// Generate playbook
const playbook = useMemo(() => 
  (results ? buildAdaptivePlaybook(results) : null), 
  [results]
);

// Save with report
await reportsService.saveReport(user.id, {
  analysis_data: results,
  playbook_data: playbook, // ✅ Already saving
  // ... other fields
});
```

### ✅ ReportDetail.tsx
```typescript
// Load playbook
const savedPlaybook: AdaptivePlaybook | null = report.playbook_data;

// Conditional tab
{savedPlaybook && (
  <TabButton onClick={() => setActiveTab('playbook')}>
    Adaptive Playbook
  </TabButton>
)}

// Render playbook
{activeTab === 'playbook' && savedPlaybook && (
  <AdaptivePlaybookPanel playbook={savedPlaybook} />
)}
```

### ✅ supabaseClient.ts
```typescript
saveReport: async (
  userId: string,
  reportData: {
    analysis_data: any;
    playbook_data?: any; // ✅ Type already added
  }
) => {
  // Saves to database
}
```

---

## Summary

**Status:** ✅ Code is production-ready, just needs database migration

**Issue:** Database schema outdated (missing `playbook_data` column)

**Solution:** Run SQL migration (30 seconds)

**After Migration:**
- All NEW analyses will automatically save playbooks
- OLD analyses won't have playbooks (expected)
- Playbook tab appears only when data exists

---

## Quick Fix Command

```bash
# Connect to Supabase via CLI (if installed)
psql $SUPABASE_DB_URL -f database/migration_add_playbook_data.sql

# OR use Supabase Dashboard SQL Editor (recommended)
```

---

**Next Steps:** Run migration → Create new analysis → Verify playbook saves
