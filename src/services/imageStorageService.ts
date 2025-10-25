/**
 * Image Storage Service
 * Handles uploading images to Supabase Storage
 */

import { supabase } from './supabaseClient';
import { compressImage, generateStorageFilename, validateImageFile } from '../utils/imageCompression';

const BUCKET_NAME = 'analysis-photos';

export interface UploadResult {
  success: boolean;
  publicUrl?: string;
  error?: string;
  path?: string;
}

/**
 * Upload an image to Supabase Storage with compression
 * @param file - The image file to upload
 * @param userId - The user ID (for organizing files)
 * @returns Upload result with public URL
 */
export async function uploadAnalysisImage(
  file: File,
  userId: string
): Promise<UploadResult> {
  try {
    // Step 1: Validate the file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    console.log('[ImageStorage] Starting upload process:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      userId,
    });

    // Step 2: Compress the image
    const compressedBlob = await compressImage(file, {
      maxWidth: 1920,
      maxHeight: 1920,
      quality: 0.85,
      mimeType: 'image/jpeg', // Always convert to JPEG for consistency
    });

    // Step 3: Generate unique filename
    const filename = generateStorageFilename(userId, 'image/jpeg');

    console.log('[ImageStorage] Uploading compressed image:', {
      filename,
      compressedSize: compressedBlob.size,
      originalSize: file.size,
      reduction: `${(((file.size - compressedBlob.size) / file.size) * 100).toFixed(1)}%`,
    });

    // Step 4: Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filename, compressedBlob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('[ImageStorage] Upload failed:', uploadError);
      return {
        success: false,
        error: `Failed to upload image: ${uploadError.message}`,
      };
    }

    // Step 5: Get public URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(uploadData.path);

    console.log('[ImageStorage] Upload successful:', {
      path: uploadData.path,
      publicUrl: urlData.publicUrl,
    });

    return {
      success: true,
      publicUrl: urlData.publicUrl,
      path: uploadData.path,
    };
  } catch (error) {
    console.error('[ImageStorage] Unexpected error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload image',
    };
  }
}

/**
 * Delete an image from Supabase Storage
 * @param path - The storage path of the image
 * @returns Success status
 */
export async function deleteAnalysisImage(path: string): Promise<boolean> {
  try {
    const { error } = await supabase.storage.from(BUCKET_NAME).remove([path]);

    if (error) {
      console.error('[ImageStorage] Delete failed:', error);
      return false;
    }

    console.log('[ImageStorage] Image deleted:', path);
    return true;
  } catch (error) {
    console.error('[ImageStorage] Unexpected error during delete:', error);
    return false;
  }
}

/**
 * Check if a URL is a Supabase Storage URL
 */
export function isSupabaseStorageUrl(url: string): boolean {
  return url.includes('supabase.co/storage/v1/object/public/');
}

/**
 * Check if a URL is a base64 data URL
 */
export function isBase64DataUrl(url: string): boolean {
  return url.startsWith('data:image/');
}

/**
 * Get storage path from public URL
 */
export function getStoragePathFromUrl(publicUrl: string): string | null {
  try {
    const match = publicUrl.match(/\/object\/public\/[^/]+\/(.+)$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Migrate base64 image to Supabase Storage
 * This can be used to migrate existing base64 images to storage
 */
export async function migrateBase64ToStorage(
  base64Data: string,
  userId: string
): Promise<UploadResult> {
  try {
    // Convert base64 to blob
    const response = await fetch(base64Data);
    const blob = await response.blob();

    // Create a File object from the blob
    const file = new File([blob], 'image.jpg', { type: 'image/jpeg' });

    // Upload using the standard upload function
    return await uploadAnalysisImage(file, userId);
  } catch (error) {
    console.error('[ImageStorage] Migration failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to migrate image',
    };
  }
}

