# Face Landmark Visualization - User Guide

## What Is This Feature?

The Face Landmark Visualization shows you the **478 facial landmarks** that MediaPipe detects on your face. These landmarks are the foundation of how the AI analyzes your facial geometry, proportions, and face shape.

## Where to Find It

### Step 1: Run an Analysis
Upload a clear, front-facing photo of yourself through the normal analysis flow.

### Step 2: View Your Results
After analysis completes, you'll see your results page with:
- Your analysis photo
- Overall scores
- Demographics card (showing face shape, skin type, etc.)

### Step 3: Look for the Button
**Below the demographics card**, you'll see a new button:

```
┌─────────────────────────────────────────────────┐
│  [Scan Icon]  View Face Landmarks              │
│               478 MediaPipe landmarks detected  │
│               • Diamond shape                   │
└─────────────────────────────────────────────────┘
```

### Step 4: Click to Visualize
Click the button to open an interactive full-screen visualization of your face with all landmarks overlaid.

## What You'll See

### Main Display
- Your uploaded photo as the background
- **478 green dots** showing all detected facial landmarks
- **Red dots** highlighting key landmarks:
  - Landmark 10: Forehead center
  - Landmark 152: Chin center
  - Landmark 234: Left cheekbone
  - Landmark 454: Right cheekbone
  - Landmark 1: Nose tip
  - Landmark 33: Left eye center
  - Landmark 263: Right eye center

### Interactive Controls
Three toggle buttons at the top:

1. **Landmarks** (🟢 Green Button)
   - Shows/hides the 478 landmark points
   - Default: ON

2. **Connections** (🔵 Blue Button)
   - Shows/hides face mesh lines connecting landmarks
   - Draws contours for: eyes, eyebrows, nose, lips, face outline
   - Default: ON

3. **Labels** (🟣 Purple Button)
   - Shows/hides landmark index numbers
   - Useful for technical analysis
   - Default: OFF

### Face Shape Indicator
Top-right corner shows your detected face shape:
- Shape: Diamond, Oval, Square, Heart, etc.

### Legend
Bottom panel explains what the key landmark indices represent.

## Use Cases

### 1. Understanding Your Analysis
See exactly what points the AI uses to determine your:
- Face shape classification
- Jaw angle measurements
- Facial proportions
- Symmetry scores

### 2. Tracking Changes
Compare landmarks from different analyses to see how your face changes over time (future feature).

### 3. Technical Verification
Verify that MediaPipe correctly detected your facial features. If landmarks are misplaced, retake the photo with better lighting/angle.

### 4. Educational
Learn about facial anatomy and how AI "sees" faces through geometric landmarks.

## Tips for Best Results

### Good Photos
✅ Front-facing, looking straight at camera  
✅ Good, even lighting  
✅ Neutral expression  
✅ No glasses or accessories covering face  
✅ Clear, high-resolution image  

### Photos That Won't Work Well
❌ Side profile or angled face  
❌ Poor lighting or shadows  
❌ Blurry or low-resolution  
❌ Face partially covered  
❌ Extreme expressions  

## Technical Details

### What Are Face Landmarks?
Landmarks are specific points on your face that MediaPipe's machine learning model can reliably detect. The 478 landmarks form a "mesh" that captures:
- Face outline and contour
- Eye positions and shape
- Eyebrow positions
- Nose bridge and tip
- Lip outline
- Cheekbone positions
- Jawline

### How Are They Used?
The AI uses these landmarks to calculate:
- **Face Shape**: Based on ratios like face length/width, jaw angle
- **Symmetry**: Left vs right side landmark positions
- **Proportions**: Golden ratio comparisons between landmarks
- **Features**: Size and position of eyes, nose, lips relative to face

### Coordinate System
Landmarks use normalized coordinates:
- X: 0.0 (left edge) to 1.0 (right edge)
- Y: 0.0 (top edge) to 1.0 (bottom edge)
- Z: Depth relative to face plane (negative = behind, positive = forward)

## Privacy & Data

- Landmarks are stored in your private analysis report
- Only you can see your landmarks
- Landmarks can be deleted by deleting the analysis report
- No landmarks are shared with third parties

## Troubleshooting

### Button Doesn't Appear
**Possible reasons:**
1. Analysis was done before this feature was added (run a new analysis)
2. MediaPipe failed to detect landmarks (check photo quality)
3. Analysis is still processing

**Solution:** Run a new analysis with a clear, front-facing photo.

### Visualization Shows Wrong Landmarks
**Possible reasons:**
1. Photo had poor lighting or angle
2. Face was partially covered
3. Multiple faces in photo (MediaPipe uses the first detected face)

**Solution:** Retake photo following "Good Photos" guidelines above.

### Modal Won't Open
**Possible reasons:**
1. Browser compatibility issue (use Chrome, Edge, or Safari)
2. JavaScript error in console

**Solution:** Refresh page or try a different browser.

## Keyboard Shortcuts
- **ESC**: Close visualization modal
- **L**: Toggle landmarks (when modal is open)
- **C**: Toggle connections (when modal is open)
- **T**: Toggle labels (when modal is open)

## Future Enhancements
Coming soon:
- [ ] Landmark comparison between analyses
- [ ] Export landmarks as JSON
- [ ] Measurement ruler tool
- [ ] AR preview with live face tracking
- [ ] Landmark animation during detection

## Feedback
Have ideas for how to improve this feature? Contact support or submit feedback through the app.

---

**Last Updated**: 2025-11-06  
**Feature Version**: 1.0  
**MediaPipe Version**: Latest
