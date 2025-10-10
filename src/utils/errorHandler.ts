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
  
  // Handle HTTP status codes
  if (status) {
    switch (status) {
      case 400:
        return 'Invalid request. Please check your input';
      case 401:
        return 'Authentication required. Please sign in';
      case 403:
        return 'Access denied. You don\'t have permission';
      case 404:
        return 'Resource not found';
      case 429:
        return 'Too many requests. Please slow down and try again later';
      case 500:
      case 502:
      case 503:
        return 'Service temporarily unavailable. Please try again later';
      case 504:
        return 'Request timed out. Please try again';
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
