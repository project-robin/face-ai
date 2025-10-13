// File validation utility for secure image uploads
// Prevents DoS attacks and ensures only valid images are processed

export const FILE_UPLOAD_CONFIG = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_FILE_SIZE_MB: 10,
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp'],
  MIN_DIMENSIONS: { width: 300, height: 300 },
  MAX_DIMENSIONS: { width: 4096, height: 4096 },
} as const;

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warnings?: string[];
  file?: File;
  dimensions?: { width: number; height: number };
}

/**
 * Comprehensive file validation with security checks
 */
export async function validateImageFile(file: File): Promise<FileValidationResult> {
  const warnings: string[] = [];

  // 1. Check if file exists
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  // 2. File size validation (CRITICAL for DoS prevention)
  if (file.size === 0) {
    return { valid: false, error: 'File is empty' };
  }

  if (file.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
    return { 
      valid: false, 
      error: `File size exceeds ${FILE_UPLOAD_CONFIG.MAX_FILE_SIZE_MB}MB limit. ` +
             `Your file: ${(file.size / 1024 / 1024).toFixed(2)}MB`
    };
  }

  // 3. MIME type validation
  const allowedTypes: readonly string[] = FILE_UPLOAD_CONFIG.ALLOWED_TYPES as readonly string[];
  if (!allowedTypes.includes(file.type)) {
    return { 
      valid: false, 
      error: `Invalid file type: ${file.type}. ` +
             `Allowed types: JPG, PNG, WebP`
    };
  }

  // 4. File extension validation (defense-in-depth)
  const extension = '.' + file.name.split('.').pop()?.toLowerCase();
  const allowedExt: readonly string[] = FILE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS as readonly string[];
  if (!allowedExt.includes(extension)) {
    return { 
      valid: false, 
      error: `Invalid file extension: ${extension}. ` +
             `Allowed: ${allowedExt.join(', ')}`
    };
  }

  // 5. Magic byte validation (prevents MIME spoofing)
  const magicByteResult = await validateMagicBytes(file);
  if (!magicByteResult.valid) {
    return magicByteResult;
  }

  // 6. Image dimensions validation
  try {
    const dimensions = await getImageDimensions(file);
    
    if (dimensions.width < FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.width ||
        dimensions.height < FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.height) {
      return {
        valid: false,
        error: `Image too small. Minimum: ${FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.width}x${FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.height}px`
      };
    }

    if (dimensions.width > FILE_UPLOAD_CONFIG.MAX_DIMENSIONS.width ||
        dimensions.height > FILE_UPLOAD_CONFIG.MAX_DIMENSIONS.height) {
      warnings.push(
        `Large image detected (${dimensions.width}x${dimensions.height}px). ` +
        `Consider resizing for faster processing.`
      );
    }

    return { 
      valid: true, 
      file, 
      dimensions,
      warnings: warnings.length > 0 ? warnings : undefined
    };

  } catch (error) {
    return { valid: false, error: 'Failed to load image. File may be corrupted.' };
  }
}

/**
 * Validate file magic bytes to prevent MIME spoofing
 */
async function validateMagicBytes(file: File): Promise<FileValidationResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const bytes = new Uint8Array(e.target?.result as ArrayBuffer);
      const first12 = bytes.subarray(0, 12);
      const header = Array.from(first12).map(byte => byte.toString(16).padStart(2, '0')).join('');
      
      // Magic bytes for common image formats
      const magicBytes: Record<string, string[]> = {
        'image/jpeg': ['ffd8ffe0', 'ffd8ffe1', 'ffd8ffe2', 'ffd8ffe3', 'ffd8ffe8'],
        'image/jpg':  ['ffd8ffe0', 'ffd8ffe1', 'ffd8ffe2', 'ffd8ffe3', 'ffd8ffe8'],
        'image/png':  ['89504e47'],
        // WebP: RIFF....WEBP => starts with 52494646 and has 57456250 ('WEBP') at bytes 8-12
        'image/webp': ['52494646']
      };

      const type = file.type as string;
      const validHeaders = magicBytes[type] || [];
      let isValid = validHeaders.some(valid => header.startsWith(valid));

      if (type === 'image/webp') {
        const riff = header.startsWith('52494646');
        const hasWEBP = header.slice(16, 24).toLowerCase() === '57456250'.toLowerCase();
        isValid = riff && hasWEBP ? true : false;
      }

      if (!isValid) {
        resolve({ 
          valid: false, 
          error: 'File type mismatch. The file content does not match its extension.' 
        });
      } else {
        resolve({ valid: true });
      }
    };

    reader.onerror = () => {
      resolve({ valid: false, error: 'Failed to read file' });
    };

    reader.readAsArrayBuffer(file.slice(0, 12));
  });
}

/**
 * Get image dimensions
 */
function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
