/**
 * Filename Sanitization Utility
 * Prevents path traversal, injection attacks, and handles special characters
 */

/**
 * Sanitize filename to prevent security vulnerabilities
 * @param {string} filename - Original filename
 * @param {Object} options - Sanitization options
 * @returns {string} Sanitized filename
 */
export function sanitizeFilename(filename, options = {}) {
  const {
    maxLength = 255,
    replacement = '_',
    preserveExtension = true,
  } = options;

  if (!filename || typeof filename !== 'string') {
    throw new Error('Invalid filename');
  }

  // Remove null bytes (security)
  let sanitized = filename.replace(/\0/g, '');

  // Remove or replace path traversal attempts
  sanitized = sanitized.replace(/\.\./g, '');
  sanitized = sanitized.replace(/[\/\\]/g, replacement);

  // Remove control characters (0x00-0x1f, 0x7f-0x9f)
  sanitized = sanitized.replace(/[\x00-\x1f\x7f-\x9f]/g, '');

  // Remove leading/trailing dots and spaces
  sanitized = sanitized.replace(/^[\s.]+|[\s.]+$/g, '');

  // Replace dangerous characters and HTML/script tags
  const dangerousChars = /[<>:"|?*]/g;
  sanitized = sanitized.replace(dangerousChars, replacement);
  
  // Remove script/HTML-like patterns
  sanitized = sanitized.replace(/script|javascript|<|>/gi, replacement);

  // Handle Windows reserved names (check before extension)
  const baseName = sanitized.split('.')[0];
  const windowsReserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
  if (windowsReserved.test(baseName)) {
    const ext = sanitized.includes('.') ? sanitized.substring(sanitized.lastIndexOf('.')) : '';
    sanitized = `${replacement}${baseName}${ext}`;
  }

  // Preserve extension if requested
  if (preserveExtension) {
    const lastDot = sanitized.lastIndexOf('.');
    if (lastDot > 0) {
      const name = sanitized.substring(0, lastDot);
      const ext = sanitized.substring(lastDot);
      
      // Validate extension
      const validExt = /^\.[a-z0-9]{1,10}$/i.test(ext);
      if (validExt) {
        sanitized = name.substring(0, maxLength - ext.length) + ext;
      } else {
        sanitized = sanitized.substring(0, maxLength);
      }
    } else {
      sanitized = sanitized.substring(0, maxLength);
    }
  } else {
    sanitized = sanitized.substring(0, maxLength);
  }

  // Ensure filename is not empty after sanitization
  if (!sanitized || sanitized.length === 0) {
    sanitized = `file_${Date.now()}`;
  }

  return sanitized;
}

/**
 * Validate filename against security threats
 * @param {string} filename - Filename to validate
 * @returns {Object} Validation result with issues
 */
export function validateFilename(filename) {
  const issues = [];

  if (!filename || typeof filename !== 'string') {
    return { valid: false, issues: ['Filename is required'] };
  }

  // Check for null bytes
  if (filename.includes('\0')) {
    issues.push('Contains null bytes');
  }

  // Check for path traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    issues.push('Contains path traversal attempts');
  }

  // Check for control characters
  if (/[\x00-\x1f\x7f-\x9f]/.test(filename)) {
    issues.push('Contains control characters');
  }

  // Check for dangerous characters
  if (/[<>:"|?*]/.test(filename)) {
    issues.push('Contains dangerous characters');
  }

  // Check length
  if (filename.length > 255) {
    issues.push('Filename too long (max 255 characters)');
  }

  // Check for Windows reserved names
  const windowsReserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;
  if (windowsReserved.test(filename)) {
    issues.push('Uses Windows reserved name');
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Generate safe unique filename
 * @param {string} originalFilename - Original filename
 * @param {string} prefix - Optional prefix
 * @returns {string} Safe unique filename
 */
export function generateSafeFilename(originalFilename, prefix = '') {
  const sanitized = sanitizeFilename(originalFilename);
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  
  // Extract extension
  const lastDot = sanitized.lastIndexOf('.');
  const ext = lastDot > 0 ? sanitized.substring(lastDot) : '';
  const name = lastDot > 0 ? sanitized.substring(0, lastDot) : sanitized;
  
  // Generate safe name
  const safeName = prefix 
    ? `${prefix}_${name}_${timestamp}_${random}${ext}`
    : `${name}_${timestamp}_${random}${ext}`;
  
  return safeName;
}

export default {
  sanitizeFilename,
  validateFilename,
  generateSafeFilename,
};
