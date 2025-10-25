# Image Storage Optimization - Implementation Guide

## 🎯 Overview

This document describes the implementation of image compression and Supabase Storage integration to optimize image storage in the facial analysis application.

**Previous Approach:** Images stored as base64 data URLs in PostgreSQL `image_url` TEXT field  
**New Approach:** Compressed images uploaded to Supabase Storage with public URLs stored in database

---

## ✅ Benefits

### **Storage Efficiency**
- **67% reduction** in database size (base64 is ~33% larger than binary)
- Compressed images at 85% quality reduce file size by 50-70%
- Example: 5MB original → 1.5MB compressed → stored in Supabase Storage (not DB)

### **Performance**
- Faster database queries (smaller row sizes)
- CDN-backed image delivery from Supabase
- Parallel loading of images and data
- Browser caching of images

### **Scalability**
- Database size stays manageable as user base grows
- Supabase Storage handles image serving
- Easy to implement image transformations later (thumbnails, etc.)

---

## 🏗️ Architecture

### **Storage Bucket**
- **Name:** `analysis-photos`
- **Type:** Public bucket
- **File Size Limit:** 10MB
- **Allowed MIME Types:** `image/jpeg`, `image/png`, `image/webp`
- **File Organization:** `{userId}/{timestamp}-{random}.jpg`

### **RLS Policies**
1. **Upload Policy:** Users can only upload to their own folder (`{userId}/`)
2. **View Policy (Authenticated):** Users can view their own images
3. **View Policy (Public):** Public can view all images (since bucket is public)
4. **Delete Policy:** Users can only delete their own images

### **Compression Settings**
- **Max Dimensions:** 1920x1920 pixels
- **Quality:** 85% (JPEG)
- **Output Format:** Always JPEG for consistency
- **Aspect Ratio:** Preserved during resize

---

## 📁 Files Created/Modified

### **New Files**

#### `src/utils/imageCompression.ts`
Handles client-side image compression using Canvas API.

**Key Functions:**
- `compressImage(file, options)` - Compress image with quality/size settings
- `validateImageFile(file)` - Validate file type and size
- `generateStorageFilename(userId, mimeType)` - Generate unique filename
- `getFileExtension(mimeType)` - Get extension from MIME type
- `estimateCompressedSize(originalSize, quality)` - Estimate compressed size

**Compression Process:**
1. Read file as data URL
2. Load into Image element
3. Calculate new dimensions (maintain aspect ratio)
4. Draw on Canvas with high-quality smoothing
5. Convert to Blob with compression

#### `src/services/imageStorageService.ts`
Handles uploading images to Supabase Storage.

**Key Functions:**
- `uploadAnalysisImage(file, userId)` - Upload compressed image to storage
- `deleteAnalysisImage(path)` - Delete image from storage
- `isSupabaseStorageUrl(url)` - Check if URL is from Supabase Storage
- `isBase64DataUrl(url)` - Check if URL is base64
- `getStoragePathFromUrl(publicUrl)` - Extract storage path from URL
- `migrateBase64ToStorage(base64Data, userId)` - Migrate legacy base64 images

**Upload Process:**
1. Validate file (type, size)
2. Compress image (85% quality, max 1920px)
3. Generate unique filename
4. Upload to Supabase Storage
5. Get public URL
6. Return result with URL

### **Modified Files**

#### `src/pages/ResultsPage.tsx`
Updated `saveResults()` function to use Supabase Storage.

**Changes:**
- Import `uploadAnalysisImage` service
- Upload image to Supabase Storage before saving report
- Store public URL in database instead of base64
- Fallback to base64 if upload fails (backward compatibility)
- Enhanced logging for debugging

**Flow:**
```typescript
1. Extract scores from analysis results
2. Upload image to Supabase Storage (compressed)
   - Success: Use public URL
   - Failure: Fallback to base64
3. Save report with image URL to database
4. Mark as saved
```

#### `src/components/ImageDisplay.tsx`
Added documentation for backward compatibility.

**Supports:**
- Supabase Storage URLs (`https://...supabase.co/storage/v1/object/public/...`)
- Base64 data URLs (`data:image/jpeg;base64,...`)
- Blob URLs (`blob:...`)

No code changes needed - component already handles all URL types.

---

## 🔒 Security

### **Row Level Security (RLS)**
All storage policies enforce user-specific access:
- Users can only upload to `{userId}/` folder
- Users can only delete their own images
- Public can view images (for sharing analysis results)

### **File Validation**
- Type checking: Only JPEG, PNG, WEBP allowed
- Size checking: Max 10MB
- MIME type validation in bucket configuration

### **Authentication**
- All uploads require authenticated user
- User ID from JWT token used for folder organization
- Supabase handles authentication automatically

---

## 🧪 Testing

### **Manual Testing Steps**

1. **Upload and Analyze Image**
   ```
   - Go to /analysis
   - Upload a photo (try different sizes: 500KB, 2MB, 5MB)
   - Complete analysis
   - Check browser console for compression logs
   ```

2. **Verify Storage Upload**
   ```
   - Check console for: "[ImageStorage] Upload successful"
   - Note the public URL format
   - Verify image displays on results page
   ```

3. **Save Report**
   ```
   - Click "Save to Profile"
   - Check console for: "Report saved with ID: ... with image: true"
   - Verify database has Supabase URL (not base64)
   ```

4. **View Saved Report**
   ```
   - Go to /profile
   - Click on saved report
   - Verify image displays correctly
   - Test zoom and download features
   ```

5. **Test Backward Compatibility**
   ```
   - Find a report with base64 image (if any exist)
   - Verify it still displays correctly
   - Both old and new reports should work
   ```

### **Database Verification**

```sql
-- Check recent reports
SELECT 
  id,
  user_id,
  LEFT(image_url, 50) as url_preview,
  CASE 
    WHEN image_url LIKE 'data:image%' THEN 'base64'
    WHEN image_url LIKE '%supabase.co%' THEN 'storage'
    ELSE 'unknown'
  END as url_type,
  LENGTH(image_url) as url_length,
  created_at
FROM analysis_reports
ORDER BY created_at DESC
LIMIT 10;
```

### **Storage Verification**

```sql
-- Check uploaded files
SELECT 
  name,
  bucket_id,
  owner,
  created_at,
  metadata->>'size' as file_size,
  metadata->>'mimetype' as mime_type
FROM storage.objects
WHERE bucket_id = 'analysis-photos'
ORDER BY created_at DESC
LIMIT 10;
```

---

## 📊 Performance Metrics

### **Expected Improvements**

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Database row size | ~2-5MB | ~200 bytes | **95-99%** |
| Image load time | 500-1000ms | 200-400ms | **50-60%** |
| Database query time | 100-200ms | 10-20ms | **80-90%** |
| Storage cost | PostgreSQL | Supabase Storage | **Lower** |

### **Compression Results**

Typical compression ratios at 85% quality:
- **High-quality photo (5MB):** → 1.5MB (70% reduction)
- **Medium photo (2MB):** → 800KB (60% reduction)
- **Small photo (500KB):** → 250KB (50% reduction)

---

## 🔄 Migration Strategy

### **For Existing Base64 Images**

The system is **backward compatible** - no migration required immediately.

**Option 1: Lazy Migration (Recommended)**
- Old reports continue to work with base64
- New reports use Supabase Storage
- Gradually migrate as users view old reports

**Option 2: Batch Migration**
Use the `migrateBase64ToStorage()` function:

```typescript
import { migrateBase64ToStorage } from './services/imageStorageService';

// Migrate a single report
async function migrateReport(report) {
  if (report.image_url?.startsWith('data:image')) {
    const result = await migrateBase64ToStorage(
      report.image_url,
      report.user_id
    );
    
    if (result.success) {
      // Update database with new URL
      await updateReport(report.id, { image_url: result.publicUrl });
    }
  }
}
```

---

## 🚀 Deployment Checklist

- [x] Create Supabase Storage bucket (`analysis-photos`)
- [x] Configure RLS policies for bucket
- [x] Implement image compression utility
- [x] Implement storage upload service
- [x] Update ResultsPage to use storage
- [x] Update ImageDisplay for backward compatibility
- [x] Test compression and upload
- [x] Verify RLS policies work correctly
- [ ] Deploy to production
- [ ] Monitor storage usage
- [ ] Monitor compression quality

---

## 🛠️ Troubleshooting

### **Upload Fails**

**Symptoms:** Console shows "Upload failed" error

**Solutions:**
1. Check user is authenticated
2. Verify RLS policies are active
3. Check file size < 10MB
4. Verify MIME type is allowed
5. Check Supabase Storage quota

### **Image Not Displaying**

**Symptoms:** "Image unavailable" message

**Solutions:**
1. Check URL format (Supabase or base64)
2. Verify bucket is public
3. Check CORS settings
4. Verify image exists in storage
5. Check browser console for errors

### **Compression Quality Issues**

**Symptoms:** Images look blurry or pixelated

**Solutions:**
1. Increase quality setting (0.85 → 0.90)
2. Increase max dimensions (1920 → 2560)
3. Check original image quality
4. Verify Canvas smoothing is enabled

---

## 📝 Future Enhancements

1. **Thumbnail Generation**
   - Generate small thumbnails for profile page
   - Store in separate folder: `{userId}/thumbnails/`

2. **Image Transformations**
   - Use Supabase Image Transformations API
   - On-the-fly resizing and optimization

3. **Progressive Loading**
   - Load low-quality placeholder first
   - Then load full-quality image

4. **Cleanup Job**
   - Delete orphaned images (reports deleted but images remain)
   - Run as scheduled Edge Function

5. **Analytics**
   - Track compression ratios
   - Monitor storage usage per user
   - Alert on quota limits

---

## 📚 References

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [Canvas API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [Image Compression Best Practices](https://web.dev/compress-images/)
- [Supabase RLS Policies](https://supabase.com/docs/guides/auth/row-level-security)

---

**Implementation Date:** October 25, 2025  
**Status:** ✅ Complete and Ready for Production

