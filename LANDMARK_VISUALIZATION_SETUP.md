# Landmark Visualization & Database Fix
## Implementation Guide

---

## ✅ Part 1: Fix Database `updated_at` Column

### Option A: Via Supabase Dashboard (Recommended)

1. **Go to Supabase SQL Editor:**
   ```
   https://app.supabase.com/project/[your-project-id]/sql
   ```

2. **Copy and paste** the contents of:
   ```
   database/migrations/add_updated_at_column.sql
   ```

3. **Click "Run"**

4. **Verify** the migration:
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'analysis_reports' 
   AND column_name = 'updated_at';
   ```

### Option B: Via Supabase CLI

```bash
# If you have Supabase CLI installed
supabase db push
```

### What This Fixes

- ❌ **Before:** `POST /api/merge-face-shape` returns 500 error
- ✅ **After:** Face shape data successfully merged into reports
- ✅ **Benefit:** MediaPipe detections are persisted to database

---

## ✅ Part 2: Add Landmark Visualization

### Step 1: Import the Component

The `LandmarkVisualization` component has been created at:
```
src/components/LandmarkVisualization.tsx
```

### Step 2: Add to Results Page

Update `src/pages/ResultsPage.tsx` to include the visualization:

```typescript
import { LandmarkVisualization } from '../components/LandmarkVisualization';
import { Scan } from 'lucide-react';

// Inside your component, add state:
const [showLandmarkViz, setShowLandmarkViz] = useState(false);
const [landmarkData, setLandmarkData] = useState<{
  landmarks?: number[][];
  faceShape?: string;
  imageUrl?: string;
} | null>(null);

// Add button to trigger visualization (in your demographics section):
{analysisResults?.demographics?.faceShape && (
  <button
    onClick={() => {
      setLandmarkData({
        landmarks: analysisResults.demographics.faceShapeLandmarks,
        faceShape: analysisResults.demographics.faceShape,
        imageUrl: imageUrl || undefined
      });
      setShowLandmarkViz(true);
    }}
    className="flex items-center gap-2 px-4 py-2 bg-sage-100 hover:bg-sage-200 text-sage-700 rounded-lg transition-colors"
  >
    <Scan className="w-4 h-4" />
    View Landmark Map
  </button>
)}

// Add modal at the end of your component:
{showLandmarkViz && landmarkData && (
  <LandmarkVisualization
    imageUrl={landmarkData.imageUrl || ''}
    landmarks={landmarkData.landmarks}
    faceShape={landmarkData.faceShape}
    onClose={() => setShowLandmarkViz(false)}
  />
)}
```

### Step 3: Store Landmarks in Analysis Results

Update the backend to include landmarks in the response.

**In `backend/server.js`** (around line 720):

```javascript
// After receiving faceData, include landmarks in the saved report
if (faceData && faceData.landmarks) {
  insertPayload.face_shape_landmarks = faceData.landmarks;
}
```

**Also update the merge endpoint** (around line 556):

```javascript
const { error: updateError } = await supabase
  .from('analysis_reports')
  .update({
    face_shape: faceShape,
    face_shape_confidence: confidence,
    face_shape_measurements: measurements,
    face_shape_landmarks: faceData.landmarks, // ADD THIS
    face_shape_method: 'mediapipe',
    updated_at: new Date().toISOString()
  })
  .eq('id', reportId);
```

### Step 4: Add Database Column for Landmarks (Optional)

If you want to persist landmarks to the database:

```sql
ALTER TABLE analysis_reports 
ADD COLUMN IF NOT EXISTS face_shape_landmarks JSONB;

COMMENT ON COLUMN analysis_reports.face_shape_landmarks IS '478 MediaPipe face landmarks (x,y,z coordinates)';
```

---

## 🎨 Features of the Visualization

### Interactive Controls

1. **Landmarks Toggle** 🟢
   - Show/hide all 478 landmarks
   - Key landmarks highlighted in red
   - Regular landmarks in green

2. **Connections Toggle** 🔵
   - Show/hide face mesh wireframe
   - Connects landmarks to show face structure
   - Includes: face contour, eyes, eyebrows, nose, lips

3. **Labels Toggle** 🟣
   - Show/hide landmark indices
   - Helpful for debugging

4. **Face Shape Display**
   - Shows detected face shape prominently
   - Example: "DIAMOND", "OVAL", "SQUARE"

### Visual Features

- **Key Landmarks** (red, larger dots):
  - 10: Forehead center
  - 152: Chin center
  - 234: Left cheekbone
  - 454: Right cheekbone
  - 1: Nose tip
  - 33: Left eye
  - 263: Right eye

- **Regular Landmarks** (green, small dots):
  - All other 471 landmarks

- **Connection Lines** (green, semi-transparent):
  - Face contour outline
  - Eye outlines
  - Eyebrow curves
  - Nose bridge and bottom
  - Lip outlines (outer + inner)

---

## 🚀 Usage Example

### In Demographics Summary Card

Add a button next to face shape display:

```tsx
<div className="flex items-center justify-between">
  <div>
    <p className="text-sm text-gray-600">Face Shape</p>
    <p className="text-lg font-semibold">
      {demographics.faceShape}
    </p>
  </div>
  
  <button
    onClick={handleShowLandmarks}
    className="p-2 hover:bg-sage-100 rounded-lg transition-colors"
    title="View landmark map"
  >
    <Scan className="w-5 h-5 text-sage-600" />
  </button>
</div>
```

### In Style Intelligence Header

Add to the insights section:

```tsx
<button
  onClick={handleShowLandmarks}
  className="flex items-center gap-2 text-sm text-sage-600 hover:text-sage-800"
>
  <Scan className="w-4 h-4" />
  View Detection Map
</button>
```

---

## 🎯 Benefits

### For Users
- ✅ **Trust Building:** See actual detection, not just AI's word
- ✅ **Transparency:** Understand how face shape was determined
- ✅ **Engagement:** Interactive visualization is fun and educational
- ✅ **Accuracy Confidence:** Visual confirmation of proper detection

### For Development
- ✅ **Debugging:** Quickly identify detection issues
- ✅ **Quality Assurance:** Verify landmark accuracy
- ✅ **User Support:** Diagnose why detection might be off

---

## 📊 Technical Details

### Component Props

```typescript
interface LandmarkVisualizationProps {
  imageUrl: string;           // User's uploaded image URL
  landmarks?: number[][];      // 478 x [x, y, z] coordinates (0-1 normalized)
  faceShape?: string;         // Detected face shape name
  onClose?: () => void;       // Close modal callback
}
```

### Landmark Format

```typescript
// Each landmark is [x, y, z] where:
// x, y: normalized coordinates (0.0 - 1.0)
// z: relative depth (can be negative)

const landmarks: number[][] = [
  [0.5, 0.2, 0.01],   // Landmark 0: nose tip (center-top)
  [0.5, 0.8, 0.02],   // Landmark 1: chin (center-bottom)
  // ... 476 more landmarks
];
```

### Performance

- **Canvas-based rendering:** Smooth, hardware-accelerated
- **Lazy loading:** Only renders when modal is opened
- **Memory efficient:** Cleans up on unmount
- **Responsive:** Works on all screen sizes

---

## 🔍 Testing Checklist

### After Implementation

- [ ] Database migration successful
- [ ] `updated_at` column exists
- [ ] Face shape merge endpoint returns 200 (not 500)
- [ ] Visualization button appears on results page
- [ ] Modal opens when button clicked
- [ ] Landmarks render correctly on image
- [ ] Toggle controls work (landmarks, connections, labels)
- [ ] Modal closes properly
- [ ] No console errors

### Visual Verification

1. Upload a face image
2. Wait for analysis to complete
3. Click "View Landmark Map" button
4. Verify:
   - ✅ 478 landmarks visible
   - ✅ Face contour traced correctly
   - ✅ Eyes, nose, lips properly outlined
   - ✅ Face shape label displays correctly
   - ✅ Key landmarks (red dots) in correct positions

---

## 🐛 Troubleshooting

### "No landmarks available"
- **Cause:** Landmarks not included in API response
- **Fix:** Ensure faceData.landmarks is passed through backend

### Canvas not rendering
- **Cause:** CORS issues with image URL
- **Fix:** Ensure image served from same domain or with CORS headers

### Landmarks in wrong positions
- **Cause:** Coordinates not normalized (0-1 range)
- **Fix:** Check that landmarks are from MediaPipe (already normalized)

### Modal doesn't close
- **Cause:** onClose callback not wired up
- **Fix:** Pass `onClose={() => setShowLandmarkViz(false)}`

---

## 📚 References

- **MediaPipe Face Mesh:** 478 landmarks specification
- **Canvas API:** HTML5 2D rendering context
- **Lucide Icons:** Eye, EyeOff, X, Scan icons

---

**Implementation Time:** ~30 minutes  
**Complexity:** Medium  
**Impact:** High (trust + engagement)  

✅ **Ready to implement!**
