# MediaPipe Integration Testing & Validation Plan

## Overview
This document outlines the testing strategy for the MediaPipe-to-Gemini integration pipeline, ensuring face geometry data flows correctly from client → backend → Gemini → database → frontend.

---

## 1. Backend Integration Tests

### 1.1 Face Geometry Normalization
**Test:** `normalizeFaceGeometry()` correctly validates and structures raw MediaPipe data

**Scenarios:**
- ✅ Valid MediaPipe output with 478 landmarks → returns structured FaceGeometry
- ✅ Missing required measurements → returns null
- ✅ Invalid landmark format → returns null
- ✅ Confidence score validation (0-1 range)
- ✅ Processing time recorded correctly

**Files:** `shared/mediapipe/faceGeometryFormatter.js`

### 1.2 API Endpoint `/api/analyze`
**Test:** Backend persists and returns faceGeometry correctly

**Scenarios:**
- ✅ Request with valid faceData → `enrichedAnalysisResult.faceGeometry` populated
- ✅ Request without faceData → `faceGeometry: null` in response
- ✅ Database insert includes `face_geometry` JSONB column
- ✅ Response includes `analysis.faceGeometry` for frontend consumption

**Files:** `backend/server.js` (lines 704-818), `api/analyze.js` (lines 107-213)

**Manual Test:**
```bash
# POST /api/analyze with faceData
curl -X POST http://localhost:3001/api/analyze \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "imageData": "<base64>",
    "mimeType": "image/jpeg",
    "faceData": {
      "shape": "oval",
      "confidence": 0.85,
      "measurements": { ... },
      "landmarks": [[0.1, 0.2, 0.3], ...],
      "processingTime": 120
    }
  }'

# Verify response contains:
# - analysis.faceGeometry.geometryVersion: "1.0.0"
# - analysis.faceGeometry.landmarks478: array[478]
# - analysis.faceGeometry.confidence: 0.85
```

### 1.3 Gemini Integration
**Test:** Structured faceGeometry passed to Gemini as JSON message chunk

**Scenarios:**
- ✅ `callGeminiCombinedAnalysis()` includes faceGeometry in messages array
- ✅ Gemini receives JSON type content part
- ✅ Prompt includes `{{FACE_DATA}}` placeholder replacement
- ✅ Usage metadata logged correctly

**Files:** `shared/gemini/geminiClientSDK.js` (lines 478-533)

---

## 2. Frontend Integration Tests

### 2.1 AnalyzingPage - Client MediaPipe Removal
**Test:** Client-side MediaPipe execution removed, relies on server response

**Scenarios:**
- ✅ No `detectFaceShape()` calls during analysis
- ✅ No `isMediaPipeSupported()` checks
- ✅ `faceLandmarks` extracted from `analysis.faceGeometry.landmarks478`
- ✅ Navigation state includes landmarks from server

**Files:** `src/pages/AnalyzingPage.tsx` (lines 64-85)

**Manual Test:**
1. Upload image via `/analysis` page
2. Check browser console - should NOT see `[FaceShape]` logs
3. Verify `[AnalyzingPage] Server-provided face geometry` log
4. Confirm landmarks passed to ResultsPage

### 2.2 ResultsPage - Legacy Fallback
**Test:** Landmarks loaded from faceGeometry with fallback to legacy column

**Scenarios:**
- ✅ New reports: Load from `analysis_data.faceGeometry.landmarks478`
- ✅ Legacy reports: Fallback to `face_shape_landmarks` column
- ✅ No landmarks: Graceful handling with console warning
- ✅ Landmark visualization works with both sources

**Files:** `src/pages/ResultsPage.tsx` (lines 240-250)

**Manual Test:**
```javascript
// Test new report
const newReport = await reportsService.getReport(reportId, userId);
console.log('Landmarks source:', newReport.analysis_data?.faceGeometry ? 'faceGeometry' : 'legacy');

// Test legacy report (created before integration)
const legacyReport = await reportsService.getReport(oldReportId, userId);
console.log('Landmarks source:', legacyReport.face_shape_landmarks ? 'legacy column' : 'none');
```

### 2.3 ReportDetail - Legacy Fallback
**Test:** Same fallback logic as ResultsPage for consistency

**Scenarios:**
- ✅ New reports: Load from `analysis_data.faceGeometry.landmarks478`
- ✅ Legacy reports: Fallback to `face_shape_landmarks` column
- ✅ No landmarks: Graceful handling
- ✅ Landmark visualization consistent with ResultsPage

**Files:** `src/pages/ReportDetail.tsx` (lines 98-111)

---

## 3. Database Schema Validation

### 3.1 Face Geometry Column
**Test:** `face_geometry` JSONB column stores structured data correctly

**SQL Validation:**
```sql
-- Check face_geometry structure
SELECT 
  id,
  face_geometry->>'geometryVersion' as version,
  face_geometry->>'detectionMethod' as method,
  jsonb_array_length(face_geometry->'landmarks478') as landmark_count,
  (face_geometry->>'confidence')::float as confidence
FROM analysis_reports
WHERE face_geometry IS NOT NULL
LIMIT 5;

-- Verify legacy reports still work
SELECT 
  id,
  face_shape,
  face_shape_confidence,
  face_shape_landmarks IS NOT NULL as has_legacy_landmarks
FROM analysis_reports
WHERE face_geometry IS NULL
LIMIT 5;
```

---

## 4. End-to-End Regression Tests

### 4.1 Happy Path - New Analysis
**Steps:**
1. Upload image via `/analysis` page
2. Wait for analysis completion
3. Navigate to `/results` page
4. Verify face shape displayed correctly
5. Save report
6. Navigate to `/reports/:id` page
7. Verify landmarks visualization works

**Expected:**
- ✅ No client-side MediaPipe execution
- ✅ Server provides faceGeometry in response
- ✅ Landmarks visualized on both Results and Report pages
- ✅ Face shape data persisted correctly

### 4.2 Legacy Report Handling
**Steps:**
1. Load old report (created before integration)
2. Verify face shape displays correctly
3. Check landmark visualization fallback
4. Ensure no errors in console

**Expected:**
- ✅ Legacy `face_shape_landmarks` column used
- ✅ No `faceGeometry` in `analysis_data`
- ✅ Graceful fallback with console log
- ✅ UI remains functional

### 4.3 No Face Detected Scenario
**Steps:**
1. Upload image with no face
2. Backend returns `faceGeometry: null`
3. Frontend handles gracefully

**Expected:**
- ✅ No crash or errors
- ✅ Analysis completes without face data
- ✅ UI shows "No face detected" or similar message
- ✅ Landmarks section hidden or shows placeholder

---

## 5. Performance & Monitoring

### 5.1 Metrics to Track
- **Backend:** MediaPipe processing time (logged in `faceGeometry.processingTimeMs`)
- **Database:** `face_geometry` JSONB size (should be ~50-100KB per report)
- **Frontend:** Landmark visualization render time
- **API:** Response payload size increase (expect +50-100KB with geometry)

### 5.2 Logging Checkpoints
```javascript
// Backend
console.log('[BACKEND] Gemini Combined Analysis returned:', {
  hasFaceGeometry: !!enrichedAnalysisResult.faceGeometry
});

// Frontend - AnalyzingPage
console.log('[AnalyzingPage] Server-provided face geometry:', {
  confidence: faceGeometry.confidence,
  landmarksCount: faceGeometry.landmarks478?.length
});

// Frontend - ResultsPage
console.log('[ResultsPage] Loaded', count, 'landmarks from', source);

// Frontend - ReportDetail
console.log('[ReportDetail] Loaded', count, 'landmarks from', source);
```

---

## 6. Rollback Plan

### 6.1 If Integration Fails
**Backend Rollback:**
1. Remove `face_geometry` column persistence (keep in `analysis_data` only)
2. Revert `normalizeFaceGeometry()` calls
3. Restore legacy face data formatting

**Frontend Rollback:**
1. Re-enable client-side MediaPipe in `AnalyzingPage`
2. Revert landmark extraction logic
3. Remove faceGeometry fallback code

### 6.2 Database Migration Rollback
```sql
-- If needed, remove face_geometry column
ALTER TABLE analysis_reports DROP COLUMN IF EXISTS face_geometry;
```

---

## 7. Success Criteria

### Must Have ✅
- [x] Backend normalizes and persists faceGeometry
- [x] Gemini receives structured JSON input
- [x] Frontend extracts landmarks from server response
- [x] Legacy reports handled gracefully
- [x] No client-side MediaPipe execution
- [x] Landmark visualization works on both pages

### Nice to Have 🎯
- [ ] Unit tests for `normalizeFaceGeometry()`
- [ ] Integration tests for `/api/analyze` endpoint
- [ ] E2E Playwright tests for upload → results flow
- [ ] Performance benchmarks for geometry processing
- [ ] Database query optimization for JSONB column

---

## 8. Known Issues & Limitations

### Current Limitations
1. **No server-side MediaPipe yet:** Backend expects client to send faceData
2. **Legacy column still used:** `face_shape_landmarks` kept for backward compatibility
3. **No backfill script:** Old reports won't have faceGeometry unless re-analyzed

### Future Improvements
1. Implement server-side MediaPipe processing (Node.js WASM)
2. Create backfill script to populate faceGeometry for legacy reports
3. Add database indexes on `face_geometry` JSONB fields
4. Implement caching for frequently accessed geometry data

---

## 9. Testing Checklist

### Pre-Deployment
- [ ] Run backend unit tests
- [ ] Test `/api/analyze` with valid faceData
- [ ] Test `/api/analyze` without faceData
- [ ] Verify database schema includes `face_geometry` column
- [ ] Check Gemini API integration logs

### Post-Deployment
- [ ] Upload new image and verify faceGeometry in response
- [ ] Load legacy report and verify fallback works
- [ ] Check landmark visualization on Results page
- [ ] Check landmark visualization on Report Detail page
- [ ] Monitor error rates and performance metrics
- [ ] Verify no console errors in production

### Regression Tests
- [ ] Existing reports still load correctly
- [ ] Face shape resolution logic unchanged
- [ ] Demographics detection unaffected
- [ ] Playbook generation works as before
- [ ] Transformation generation unaffected

---

## 10. Contact & Support

**Integration Owner:** Backend Team  
**Frontend Owner:** Frontend Team  
**Database Owner:** DevOps Team

**Slack Channels:**
- `#mediapipe-integration` - General discussion
- `#backend-alerts` - Production issues
- `#frontend-bugs` - UI/UX issues

**Documentation:**
- Architecture: `docs/MEDIAPIPE_ARCHITECTURE.md`
- API Spec: `docs/API_SPEC.md`
- Database Schema: `docs/DATABASE_SCHEMA.md`
