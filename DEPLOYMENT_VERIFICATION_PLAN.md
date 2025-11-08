# Deployment Verification & Testing Plan

## Current Situation

**Date**: November 8, 2025 at 09:15 AM IST
**Status**: Code pushed to GitHub 15 minutes ago
**Issue**: Production still showing old behavior (Reports showing "Not detected" instead of MediaPipe face shape)

## Why Old Reports Still Show "Not Detected"

The reports currently in the database were created **BEFORE** our fix. They have:
- `face_shape` column = NULL
- `face_shape_confidence` column = NULL
- No MediaPipe data in analysis_data.demographics
- No face shape in signature

**These old reports CANNOT be fixed without re-processing them.**

## What The Fix Does

Our fix ensures that **NEW analyses** (created after deployment) will:
1. Run MediaPipe on client-side ✅
2. Navigate to ResultsPage with MediaPipe data ✅
3. **Trigger saveResults() even when reportId exists** ✅ (THE FIX)
4. **Call updateReport() to save MediaPipe data to DB** ✅ (THE FIX)
5. ReportDetail will load MediaPipe data from DB columns ✅

## Verification Steps

### Step 1: Confirm Vercel Deployment

1. Go to Vercel dashboard: https://vercel.com/
2. Check "face-ai-dev" project
3. Verify latest deployment status:
   - ✅ Deployment completed successfully
   - ✅ Shows commit: "CRITICAL FIX: MediaPipe face shape data now saves to database"
   - ✅ No errors in build logs

**Expected**: Deployment should be complete within 3-5 minutes of push

### Step 2: Clear Browser Cache

**CRITICAL**: Old JavaScript bundles may be cached!

```javascript
// In browser console:
location.reload(true); // Hard reload

// Or manually:
1. Open DevTools (F12)
2. Right-click reload button
3. Select "Empty Cache and Hard Reload"
```

### Step 3: Run NEW Analysis

1. **Go to**: https://face-ai-dev.vercel.app/analysis
2. **Upload NEW image** (not from previous session)
3. **Wait for analysis** to complete
4. **On Result screen**, verify:
   - Face shape shows (e.g., "Diamond")
   - Check console logs for:
     ```javascript
     [ResultsPage] Initiating save/update for analysis, reportId: <uuid>
     [ResultsPage] Updating existing report: <uuid>
     [ResultsPage] Report updated with MediaPipe face shape: {
       reportId: "...",
       faceShape: "diamond",
       confidence: 0.85
     }
     ```

### Step 4: Check Report Screen

1. **Navigate to Profile**
2. **Click on the LATEST report** (just created)
3. **Verify face shape** shows same value as Result screen
4. **Check console logs**:
   ```javascript
   [ReportDetail] Face shape resolution: {
     dbFaceShape: "diamond",  // ← Should NOT be null!
     demographicsFaceShape: "diamond",
     signatureFaceShape: "diamond",
     resolvedFaceShape: "diamond",
     source: "database_columns"
   }
   ```

### Step 5: Verify Database

Query Supabase directly:

```sql
SELECT 
  id,
  face_shape,
  face_shape_confidence,
  face_shape_measurements,
  created_at
FROM analysis_reports
WHERE user_id = '<your-user-id>'
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result**:
- `face_shape` = `'diamond'` (or detected shape) ← NOT NULL!
- `face_shape_confidence` = `0.85` (or actual value)
- `face_shape_measurements` = JSON object with ratios

## Troubleshooting

### Issue: Console Shows Old Logs

**Problem**: Browser is still using cached JavaScript
**Solution**: 
1. Clear all browser data for face-ai-dev.vercel.app
2. Hard reload (Ctrl+Shift+R)
3. Verify bundle hash changed in network tab

### Issue: saveResults() Not Called

**Symptom**: Console log shows `saved: true` immediately
**Cause**: React state from previous session persists
**Solution**: 
1. Sign out completely
2. Clear localStorage: `localStorage.clear()`
3. Sign in again
4. Start fresh analysis

### Issue: reportId is null

**Symptom**: Console shows "Creating new report (unexpected path)"
**Cause**: Backend didn't return reportId
**Solution**:
1. Check backend logs in Vercel
2. Verify `/api/analyze.js` is deployed
3. Check for API errors in Network tab

### Issue: UPDATE returns error

**Symptom**: Console shows "Failed to update report"
**Cause**: Database RLS policies or missing columns
**Solution**:
1. Verify RLS policy allows UPDATE on analysis_reports
2. Check Supabase logs for SQL errors
3. Verify face_shape columns exist in schema

## What About Old Reports?

**Old reports will ALWAYS show "Not detected"** because:
- They were created before the fix
- Database columns are NULL
- MediaPipe data was never captured

**Options**:

### Option 1: Leave them as-is (Recommended)
- Users care about NEW analyses
- Old reports are historical records
- No need to fix past data

### Option 2: Re-process old images
Create a migration script:
```typescript
// scripts/backfill-face-shapes.ts
async function backfillFaceShapes() {
  const reports = await getReportsWithNullFaceShape();
  
  for (const report of reports) {
    if (!report.image_url) continue;
    
    // Download image from storage
    const imageBlob = await fetchImage(report.image_url);
    
    // Run MediaPipe detection
    const faceShape = await detectFaceShape(imageBlob);
    
    // Update database
    await updateReport(report.id, {
      face_shape: faceShape.shape,
      face_shape_confidence: faceShape.confidence,
      face_shape_measurements: faceShape.measurements,
    });
  }
}
```

**Not recommended** - Resource intensive and not critical

### Option 3: Update signature from demographics
If demographics has face shape but DB columns don't:
```sql
UPDATE analysis_reports
SET 
  face_shape = analysis_data->'demographics'->>'faceShape',
  face_shape_confidence = (analysis_data->'demographics'->>'faceShapeConfidence')::float
WHERE 
  face_shape IS NULL
  AND analysis_data->'demographics'->>'faceShape' IS NOT NULL;
```

**Partial fix** - Only works if demographics was populated

## Success Criteria

### ✅ Fix is Working When:

1. **NEW analysis uploaded** after deployment
2. **Result screen** shows MediaPipe face shape
3. **Console logs** show UPDATE query executed
4. **Database** has face_shape column populated
5. **Report screen** shows SAME face shape as Result screen
6. **Source** in console shows "database_columns"

### ❌ Fix NOT Working If:

1. Report screen still shows "Not detected" for NEW analysis
2. Console shows "saved: true" without UPDATE logs
3. Database face_shape column is still NULL
4. Console shows "No face shape found in any source"

## Timeline

**T+0 minutes** (Now): Code pushed to GitHub
**T+3 minutes**: Vercel deployment complete
**T+5 minutes**: Caches cleared, ready to test
**T+10 minutes**: New analysis uploaded
**T+12 minutes**: Results verified (Result + Report match)
**T+15 minutes**: Database confirmed populated
**T+20 minutes**: Fix confirmed working ✅

## Post-Deployment Monitoring

### Watch For:

1. **Error rate** in Sentry for updateReport calls
2. **Success rate** of face shape updates
3. **Database growth** - ensure face_shape columns being populated
4. **User feedback** - consistency between Result/Report screens

### Metrics to Track:

```sql
-- Reports with face shape populated (should increase over time)
SELECT 
  COUNT(*) as total_reports,
  COUNT(face_shape) as reports_with_face_shape,
  ROUND(COUNT(face_shape)::float / COUNT(*) * 100, 2) as percentage
FROM analysis_reports
WHERE created_at > NOW() - INTERVAL '24 hours';
```

Expected growth:
- Day 1: 0% → 30%
- Day 2: 30% → 60%
- Day 3: 60% → 90%
- Day 7: ~95% (new analyses only)

## Final Notes

- **Old reports are expected to show "Not detected"** - this is correct behavior
- **Only NEW analyses** (after deployment) will have MediaPipe data
- **The fix is working** if console logs show UPDATE queries for new analyses
- **Patient required** - Full migration will take time as users create new analyses

---

**Next Action**: Wait for Vercel deployment to complete, then run NEW analysis to verify fix.

**Status**: ⏳ Pending Verification
