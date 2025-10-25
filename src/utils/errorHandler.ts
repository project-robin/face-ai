/**
 * Error Handler Utility
 * Maps technical error messages to user-friendly versions
 * Prevents exposing sensitive implementation details
 */

export interface AuthError {
  message: string;
  code?: string;
  status?: number;
}

/**
 * Get user-friendly error message for authentication errors
 */
export function getAuthErrorMessage(error: any): string {
  if (!error) return 'An unexpected error occurred';
  
  const errorMessage = error.message || error.error_description || '';
  const errorCode = error.code || error.error || '';
  
  // Map specific Supabase error codes to user-friendly messages
  const errorMap: Record<string, string> = {
    // Authentication errors
    'invalid_credentials': 'Invalid email or password',
    'Invalid login credentials': 'Invalid email or password',
    'Email not confirmed': 'Please verify your email address before signing in',
    'User not found': 'No account found with this email address',
    'Invalid email': 'Please enter a valid email address',
    'Password should be at least 6 characters': 'Password must be at least 6 characters long',
    'User already registered': 'An account with this email already exists',
    'Email rate limit exceeded': 'Too many attempts. Please try again in a few minutes',
    'weak_password': 'Password is too weak. Please use a stronger password',
    
    // Session errors
    'refresh_token_not_found': 'Your session has expired. Please sign in again',
    'invalid_grant': 'Your session has expired. Please sign in again',
    'token_expired': 'Your session has expired. Please sign in again',
    
    // Network errors
    'Failed to fetch': 'Network error. Please check your connection and try again',
    'NetworkError': 'Network error. Please check your connection and try again',
    'TypeError: Failed to fetch': 'Network error. Please check your connection and try again',
    
    // Generic errors
    'PGRST116': 'Record not found',
    'insufficient_privileges': 'You don\'t have permission to perform this action',
  };
  
  // Check error message against map
  for (const [key, friendlyMessage] of Object.entries(errorMap)) {
    if (errorMessage.includes(key) || errorCode.includes(key)) {
      return friendlyMessage;
    }
  }
  
  // If no specific mapping found, return a generic message
  // Don't expose the actual error details
  if (errorMessage.includes('auth')) {
    return 'Authentication failed. Please try again';
  }
  
  if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
    return 'Network error. Please check your connection';
  }
  
  if (errorMessage.includes('timeout')) {
    return 'Request timed out. Please try again';
  }
  
  // Generic fallback
  return 'An error occurred. Please try again';
}

/**
 * Get user-friendly error message for API errors
 */
export function getApiErrorMessage(error: any, status?: number): string {
  if (!error) return 'Service temporarily unavailable';

  const errorMessage = error.message || error.error || '';
  const errorCode = error.code || '';

  // Handle specific error codes first
  if (errorCode) {
    switch (errorCode) {
      case 'ANALYSIS_FAILED':
        return 'Analysis failed. This could be due to image quality or service issues. Please try uploading a different photo or try again in a few moments.';
      case 'QUALITY_CHECK_FAILED':
        return 'Image quality check failed. Please ensure your photo is clear, well-lit, and shows your face directly facing the camera.';
      case 'MISSING_FIELDS':
        return 'Invalid image data. Please try uploading your photo again.';
      case 'INVALID_IMAGE':
        return 'Invalid image format. Please upload a JPG, PNG, or WEBP file.';
      case 'API_QUOTA_EXCEEDED':
        return 'Our AI service is temporarily at capacity. Please try again in a few minutes or contact support if this persists.';
      case 'AUTH_REQUIRED':
      case 'INVALID_TOKEN':
        return 'Your session has expired. Please sign in again to continue.';
    }
  }

  // Handle HTTP status codes
  if (status) {
    switch (status) {
      case 400:
        return 'Invalid request. Please check your image and try again';
      case 401:
        return 'Your session has expired. Please sign in again';
      case 403:
        return 'Access denied. Please sign in to continue';
      case 404:
        return 'Service endpoint not found. Please refresh the page';
      case 429:
        return 'You\'ve made too many requests. Please wait a few minutes before trying again';
      case 500:
        return 'Our analysis service encountered an error. Please try again in a moment';
      case 502:
      case 503:
        return 'Our service is temporarily unavailable. Please try again in a few minutes';
      case 504:
        return 'Analysis is taking longer than expected. Please try again with a smaller image';
    }
  }
  
  // Check for specific error messages
  if (errorMessage.includes('rate limit')) {
    return 'Too many requests. Please try again later';
  }
  
  if (errorMessage.includes('timeout')) {
    return 'Request timed out. Please try again';
  }
  
  if (errorMessage.includes('network')) {
    return 'Network error. Please check your connection';
  }
  
  return 'Service temporarily unavailable. Please try again later';
}

/**
 * Get user-friendly error message for file upload errors
 */
export function getUploadErrorMessage(error: any): string {
  if (!error) return 'Upload failed';
  
  const errorMessage = error.message || error.error || '';
  
  if (errorMessage.includes('size') || errorMessage.includes('large')) {
    return 'File is too large. Maximum size is 10MB';
  }
  
  if (errorMessage.includes('type') || errorMessage.includes('format')) {
    return 'Invalid file type. Please upload a JPEG, PNG, or WebP image';
  }
  
  if (errorMessage.includes('corrupt')) {
    return 'File appears to be corrupted. Please try a different image';
  }
  
  if (errorMessage.includes('quality')) {
    return errorMessage; // Quality check messages are already user-friendly
  }
  
  return 'Failed to upload file. Please try again';
}

/**
 * Get user-friendly error message for analysis errors
 * Provides specific guidance based on the type of analysis failure
 */
export function getAnalysisErrorMessage(error: any): string {
  if (!error) return 'Analysis failed. Please try again.';

  const errorMessage = error.message || error.error || '';
  const errorCode = error.code || '';

  // Check for specific error patterns
  if (errorCode === 'ANALYSIS_FAILED' || errorMessage.includes('analyze')) {
    return 'We couldn\'t complete the facial analysis. This might be due to:\n• Poor image quality or lighting\n• Face not clearly visible\n• Service temporarily busy\n\nPlease try uploading a clear, well-lit photo with your face directly facing the camera.';
  }

  if (errorCode === 'QUALITY_CHECK_FAILED' || errorMessage.includes('quality')) {
    return 'Your photo didn\'t pass our quality checks. Please ensure:\n• Your face is clearly visible\n• Good lighting (avoid harsh shadows)\n• Front-facing pose\n• No glasses or heavy occlusions\n• Image is at least 512x512 pixels';
  }

  if (errorMessage.includes('session') || errorMessage.includes('expired') || errorMessage.includes('sign in')) {
    return 'Your session has expired. Please sign in again to continue your analysis.';
  }

  if (errorMessage.includes('quota') || errorMessage.includes('limit') || errorMessage.includes('too many')) {
    return 'You\'ve reached your analysis limit. Please wait 15 minutes before trying again, or upgrade your account for unlimited analyses.';
  }

  if (errorMessage.includes('network') || errorMessage.includes('connection')) {
    return 'Network connection issue. Please check your internet connection and try again.';
  }

  if (errorMessage.includes('timeout')) {
    return 'Analysis timed out. This usually happens with very large images. Try uploading a smaller image (under 5MB).';
  }

  // Generic fallback with helpful suggestions
  return 'Analysis failed. Please try:\n• Uploading a different photo\n• Checking your internet connection\n• Refreshing the page\n• Trying again in a few moments\n\nIf the problem persists, please contact support.';
}

/**
 * Log error for debugging (only in development)
 */
export function logError(context: string, error: any): void {
  if (import.meta.env.DEV) {
    console.error(`[${context}]`, {
      message: error?.message,
      code: error?.code,
      details: error,
      timestamp: new Date().toISOString(),
    });
  }

  // In production, send to monitoring service (e.g., Sentry)
  // if (import.meta.env.PROD) {
  //   Sentry.captureException(error, { tags: { context } });
  // }
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
  const message = error?.message || '';
  return (
    message.includes('fetch') ||
    message.includes('network') ||
    message.includes('NetworkError') ||
    error?.name === 'NetworkError'
  );
}

/**
 * Check if error is an authentication error
 */
export function isAuthError(error: any): boolean {
  const message = error?.message || '';
  const code = error?.code || '';
  return (
    code.includes('auth') ||
    message.includes('auth') ||
    message.includes('token') ||
    message.includes('credentials') ||
    message.includes('session')
  );
}
