# 🧪 Testing Image Generation Fix - Quick Guide

## 🚀 Quick Start

### 1. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### 2. Test the Image Generation Feature

1. **Navigate to the app** (usually http://localhost:5173)
2. **Sign in** with your account
3. **Upload an image** for facial analysis
4. **Wait for analysis** to complete
5. **Click "Generate Image"** button in the Before/After section
6. **Verify** that:
   - ✅ Loading spinner appears
   - ✅ No error messages
   - ✅ Generated image appears in the slider
   - ✅ Before/After slider works smoothly
   - ✅ Download button works

---

## 🔍 What to Look For

### **Success Indicators**

**In Browser Console:**
```
[TRANSFORMATION SDK] Calling image generation with Google GenAI SDK
[IMAGE CLIENT] Initializing Google GenAI SDK for image generation
[IMAGE CLIENT] Calling Gemini 2.5 Flash Image API...
[IMAGE CLIENT] Processing response stream...
[IMAGE CLIENT] Found image data in chunk X
[IMAGE CLIENT] Stream processing complete. Chunks processed: X
[IMAGE CLIENT] Successfully generated image: { mimeType: 'image/jpeg', dataLength: XXXXX, hasText: false }
[TRANSFORMATION SDK] Image generation successful
```

**In Backend Logs:**
```
[TRANSFORMATION] Stripping EXIF from original image
[TRANSFORMATION] Generating transformation: { userId: '...', appliedFeatures: [...], improvementsCount: X }
[TRANSFORMATION] Calling Gemini 2.5 Flash Image API...
[TRANSFORMATION SDK] Calling image generation with Google GenAI SDK
[IMAGE CLIENT] Initializing Google GenAI SDK for image generation
[IMAGE CLIENT] Successfully generated image: { mimeType: 'image/jpeg', dataLength: XXXXX, hasText: false }
[TRANSFORMATION SDK] Image generation successful
[TRANSFORMATION] Image generated successfully: { mimeType: 'image/jpeg', dataLength: XXXXX, hasTextResponse: false }
```

**In API Response:**
```json
{
  "success": true,
  "originalImage": "base64_data...",
  "generatedImage": "base64_data...",  // ✅ NOT NULL!
  "appliedImprovements": ["Skin Quality", "Jawline & Lower Third", ...],
  "generationDuration": 5000,
  "creditsRemaining": 2,
  "transformationId": "uuid..."
}
```

### **Error Indicators (What NOT to See)**

❌ `generatedImage: null`  
❌ `Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests`  
❌ `gemini-2.5-flash-preview-image` (should be `gemini-2.5-flash-image`)  
❌ `No image data returned from Gemini API`  
❌ `Image transformation failed`  

---

## 🐛 Troubleshooting

### **Issue: "Quota Exceeded" Error**

**Possible Causes:**
1. You've hit the free tier daily limit for `gemini-2.5-flash-image`
2. API key is not properly configured

**Solutions:**
1. Check your quota at: https://ai.dev/usage?tab=rate-limit
2. Wait for quota to reset (usually 24 hours)
3. Upgrade to a paid plan if needed
4. Verify API key is set: `echo $GEMINI_API_KEY` or `echo $GOOGLE_GENERATIVE_AI_API_KEY`

### **Issue: "Invalid API Key" Error**

**Solutions:**
1. Verify your API key is valid at: https://aistudio.google.com/app/apikey
2. Check environment variables:
   ```bash
   # In backend/.env or root .env
   GEMINI_API_KEY=your_api_key_here
   # OR
   GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
   ```
3. Restart the backend server after updating .env

### **Issue: "No Image Data Returned"**

**Possible Causes:**
1. Model returned only text, no image
2. Streaming failed to capture image chunks
3. Network interruption

**Solutions:**
1. Check backend logs for `[IMAGE CLIENT]` messages
2. Verify the prompt is requesting image generation
3. Try again - could be a temporary API issue

### **Issue: Frontend Shows Blank Slider**

**Possible Causes:**
1. `generatedImage` is null or empty
2. Base64 data is corrupted
3. MIME type mismatch

**Solutions:**
1. Check browser console for errors
2. Verify API response has `generatedImage` field with data
3. Check that `mimeType` is correct (should be `image/jpeg` or `image/png`)

---

## 📊 Monitoring

### **Check API Quota Usage**

Visit: https://ai.dev/usage?tab=rate-limit

Look for:
- `gemini-2.5-flash-image` usage
- Requests per minute/day limits
- Token usage

### **Check Database Records**

```sql
-- Check transformation records
SELECT 
  id,
  user_id,
  created_at,
  model_version,
  generation_duration_ms,
  LENGTH(generated_image) as image_size
FROM transformation_images
ORDER BY created_at DESC
LIMIT 10;
```

Should show:
- ✅ `model_version: 'gemini-2.5-flash-image'`
- ✅ `image_size > 0` (not null)
- ✅ `generation_duration_ms` reasonable (3000-10000ms)

---

## ✅ Verification Checklist

- [ ] Backend starts without errors
- [ ] Frontend starts without errors
- [ ] Can upload and analyze image
- [ ] "Generate Image" button is clickable
- [ ] Loading state shows during generation
- [ ] No console errors during generation
- [ ] Backend logs show successful image generation
- [ ] API response contains non-null `generatedImage`
- [ ] Before/After slider displays both images
- [ ] Slider is draggable and smooth
- [ ] Download button works
- [ ] Credits are decremented correctly
- [ ] Database record is created with image data
- [ ] Other features still work (analysis, quality check, etc.)

---

## 🎯 Expected Performance

| Metric | Expected Value |
|--------|---------------|
| Image Generation Time | 3-10 seconds |
| Generated Image Size | 50KB - 500KB |
| API Response Time | 3-12 seconds |
| Credits Used | 1 per generation |
| Model Used | `gemini-2.5-flash-image` |

---

## 📞 Support

If you encounter issues:

1. **Check the logs** - Both frontend console and backend terminal
2. **Review the error** - Look for specific error messages
3. **Check quota** - Visit https://ai.dev/usage?tab=rate-limit
4. **Verify API key** - Ensure it's valid and has proper permissions
5. **Review the fix summary** - See `IMAGE_GENERATION_FIX_SUMMARY.md`

---

## 🔄 Rollback Plan (If Needed)

If the fix causes issues, you can rollback:

```bash
# Revert the changes
git checkout HEAD~1 shared/gemini/geminiClientSDK.js
git checkout HEAD~1 backend/server.js

# Remove the new file
rm shared/gemini/geminiImageClient.js

# Uninstall new dependencies (optional)
npm uninstall @google/genai mime
```

Then restart the servers.

---

**Happy Testing! 🎉**

