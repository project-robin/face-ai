import { supabase } from '../auth/supabaseAuth.js';

/**
 * Upload base64 image to Supabase Storage
 */
export async function uploadToSupabaseStorage(bucket, filePath, base64Data, mimeType) {
  try {
    // Remove data URI prefix if present
    const base64Clean = base64Data.replace(/^data:image\/\w+;base64,/, '');
    
    // Convert base64 to buffer
    const buffer = Buffer.from(base64Clean, 'base64');
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true
      });
    
    if (error) {
      console.error('[STORAGE-HELPER] Upload error:', error);
      return { success: false, error: error.message };
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);
    
    return {
      success: true,
      publicUrl,
      path: data.path
    };
    
  } catch (error) {
    console.error('[STORAGE-HELPER] Exception:', error);
    return { success: false, error: error.message };
  }
}
