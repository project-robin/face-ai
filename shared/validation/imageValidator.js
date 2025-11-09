/**
 * Shared Image Validation Module
 * Validates base64 image data for security and size constraints
 */

/**
 * Validate base64 image data
 * 
 * @param {string} base64Data - Base64 encoded image data (without data URL prefix)
 * @param {boolean} throwOnError - If true, throws error. If false, returns validation object (default: false)
 * @returns {object|boolean} - Returns {valid: boolean, error?: string} or throws/returns boolean based on throwOnError
 */
export function validateImageData(base64Data, throwOnError = false) {
  // Check if data exists and is a string
  if (!base64Data || typeof base64Data !== 'string') {
    const error = 'Invalid image data: Data must be a non-empty string';
    if (throwOnError) throw new Error(error);
    return { valid: false, error };
  }
  
  // Check minimum length (at least 100 characters for a valid image)
  if (base64Data.length < 100) {
    const error = 'Invalid image data: Data is too short to be a valid image';
    if (throwOnError) throw new Error(error);
    return { valid: false, error };
  }
  
  // Validate base64 format
  const base64Regex = /^[A-Za-z0-9+/]+=*$/;
  if (!base64Regex.test(base64Data)) {
    const error = 'Invalid base64 encoding: Data contains invalid characters';
    if (throwOnError) throw new Error(error);
    return { valid: false, error };
  }
  
  // Calculate size in bytes (base64 is ~33% larger than original)
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 10 * 1024 * 1024; // 10MB limit
  
  if (sizeInBytes > maxSize) {
    const error = `Image size exceeds 10MB limit (${(sizeInBytes / 1024 / 1024).toFixed(2)}MB)`;
    if (throwOnError) throw new Error(error);
    return { valid: false, error };
  }
  
  // All validations passed
  if (throwOnError) return true;
  return { valid: true };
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

