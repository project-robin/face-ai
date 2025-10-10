import sharp from 'sharp';

/**
 * Image Processing Utility
 * Handles EXIF stripping, validation, and secure image processing
 */

/**
 * Strip EXIF metadata from image and return sanitized base64
 * @param {string} base64Data - Base64 encoded image data (without data URL prefix)
 * @param {string} mimeType - Original MIME type (e.g., 'image/jpeg')
 * @returns {Promise<{base64: string, mimeType: string, metadata: Object}>}
 */
export async function stripExifAndSanitize(base64Data, mimeType) {
  try {
    // Convert base64 to buffer
    const imageBuffer = Buffer.from(base64Data, 'base64');
    
    // Get original metadata for logging (before stripping)
    const originalMetadata = await sharp(imageBuffer).metadata();
    
    // Determine output format (prefer original format)
    let outputFormat = 'jpeg'; // default
    let outputMime = 'image/jpeg';
    
    if (mimeType === 'image/png') {
      outputFormat = 'png';
      outputMime = 'image/png';
    } else if (mimeType === 'image/webp') {
      outputFormat = 'webp';
      outputMime = 'image/webp';
    }
    
    // Process image: strip all metadata, normalize orientation, apply security constraints
    const processedBuffer = await sharp(imageBuffer)
      // Rotate based on EXIF orientation then remove EXIF
      .rotate()
      // Strip all metadata (EXIF, ICC, XMP, etc.)
      .withMetadata({
        exif: {}, // Remove all EXIF data
        icc: null, // Remove ICC profile to prevent color-based exploits
      })
      // Limit dimensions for security (prevent decompression bombs)
      .resize(4096, 4096, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      // Convert to target format with secure settings
      .toFormat(outputFormat, {
        quality: 90, // Maintain quality while stripping metadata
        progressive: true, // Better for web delivery
        optimizeScans: true,
      })
      .toBuffer();
    
    // Convert back to base64
    const sanitizedBase64 = processedBuffer.toString('base64');
    
    // Return sanitized data with metadata info
    return {
      base64: sanitizedBase64,
      mimeType: outputMime,
      metadata: {
        originalFormat: originalMetadata.format,
        originalWidth: originalMetadata.width,
        originalHeight: originalMetadata.height,
        hadExif: !!originalMetadata.exif,
        hadOrientation: !!originalMetadata.orientation,
        exifStripped: true,
        processedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error('Image processing error:', error);
    throw new Error(`Failed to process image: ${error.message}`);
  }
}

/**
 * Validate image buffer for security threats
 * @param {Buffer} imageBuffer - Image buffer to validate
 * @returns {Promise<{valid: boolean, issues: string[]}>}
 */
export async function validateImageSecurity(imageBuffer) {
  const issues = [];
  
  try {
    const metadata = await sharp(imageBuffer).metadata();
    
    // Check for suspicious dimensions (potential decompression bombs)
    const pixels = metadata.width * metadata.height;
    const maxPixels = 4096 * 4096; // 16MP max
    
    if (pixels > maxPixels) {
      issues.push(`Image too large: ${pixels} pixels (max ${maxPixels})`);
    }
    
    // Check for valid format
    const allowedFormats = ['jpeg', 'png', 'webp'];
    if (!allowedFormats.includes(metadata.format)) {
      issues.push(`Invalid format: ${metadata.format}`);
    }
    
    // Check for suspicious metadata size
    if (metadata.exif && Buffer.byteLength(metadata.exif) > 64 * 1024) {
      issues.push('Excessive EXIF data detected');
    }
    
    return {
      valid: issues.length === 0,
      issues,
    };
  } catch (error) {
    return {
      valid: false,
      issues: [`Image validation failed: ${error.message}`],
    };
  }
}

/**
 * Process image for AI analysis (strips EXIF, validates, optimizes)
 * @param {string} base64Data - Base64 encoded image
 * @param {string} mimeType - MIME type
 * @returns {Promise<{base64: string, mimeType: string}>}
 */
export async function processImageForAnalysis(base64Data, mimeType) {
  // Validate input
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Invalid image data');
  }
  
  // Strip data URL prefix if present
  const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
  
  // Convert to buffer for validation
  const imageBuffer = Buffer.from(cleanBase64, 'base64');
  
  // Validate security
  const validation = await validateImageSecurity(imageBuffer);
  if (!validation.valid) {
    throw new Error(`Image security validation failed: ${validation.issues.join(', ')}`);
  }
  
  // Strip EXIF and sanitize
  const processed = await stripExifAndSanitize(cleanBase64, mimeType);
  
  console.log('[IMAGE PROCESSOR] Processed image:', {
    hadExif: processed.metadata.hadExif,
    originalDimensions: `${processed.metadata.originalWidth}x${processed.metadata.originalHeight}`,
    format: processed.metadata.originalFormat,
  });
  
  return {
    base64: processed.base64,
    mimeType: processed.mimeType,
  };
}

/**
 * Get safe image metadata (without sensitive EXIF data)
 * @param {string} base64Data - Base64 encoded image
 * @returns {Promise<Object>}
 */
export async function getSafeMetadata(base64Data) {
  try {
    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const imageBuffer = Buffer.from(cleanBase64, 'base64');
    const metadata = await sharp(imageBuffer).metadata();
    
    // Return only safe, non-sensitive metadata
    return {
      format: metadata.format,
      width: metadata.width,
      height: metadata.height,
      space: metadata.space,
      channels: metadata.channels,
      depth: metadata.depth,
      density: metadata.density,
      hasAlpha: metadata.hasAlpha,
      // Explicitly exclude: exif, icc, iptc, xmp, orientation
    };
  } catch (error) {
    throw new Error(`Failed to extract metadata: ${error.message}`);
  }
}

export default {
  stripExifAndSanitize,
  validateImageSecurity,
  processImageForAnalysis,
  getSafeMetadata,
};
