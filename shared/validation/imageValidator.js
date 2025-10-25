/**
 * Shared Image Validation Module
 * Validates base64 image data for security and size constraints
 */

/**
 * Validate base64 image data
 * 
 * @param {string} base64Data - Base64 encoded image data (without data URL prefix)
 * @returns {boolean} - true if valid
 * @throws {Error} - Descriptive error message if invalid
 */
export function validateImageData(base64Data) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Invalid image data');
  }
  
  // Validate base64 format
  const base64Regex = /^[A-Za-z0-9+/]+=*$/;
  if (!base64Regex.test(base64Data)) {
    throw new Error('Invalid base64 encoding');
  }
  
  // Calculate size in bytes (base64 is ~33% larger than original)
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 10 * 1024 * 1024; // 10MB limit
  
  if (sizeInBytes > maxSize) {
    throw new Error('Image size exceeds 10MB limit');
  }
  
  return true;
}

/**
 * Validate MIME type
 * 
 * @param {string} mimeType - MIME type string (e.g., 'image/jpeg')
 * @returns {boolean} - true if valid
 * @throws {Error} - If MIME type is invalid
 */
export function validateMimeType(mimeType) {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  
  if (!mimeType || !allowedTypes.includes(mimeType.toLowerCase())) {
    throw new Error(`Invalid MIME type. Allowed: ${allowedTypes.join(', ')}`);
  }
  
  return true;
}

