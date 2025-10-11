/**
 * Gemini Service - Secure Backend Proxy
 * 
 * SECURITY NOTE: This service no longer calls Gemini API directly.
 * All AI API calls are proxied through our secure backend to protect API keys.
 * The backend handles authentication, rate limiting, and input validation.
 */

import { supabase } from './supabaseClient';

// In production (Vercel), use relative API path; in development use localhost backend
const API_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

export interface FeatureAnalysis {
  name: string;
  score: number;
  z: number;
  measured: string;
  goldilocks: string;
  harmony: string;
  leverage: string;
}

export interface TopAction {
  action: string;
  impact: number;
}

export interface AnalysisResult {
  abs: number;
  percentile: number;
  shortTerm: number;
  longTerm: number;
  sexualAppeal: number;
  weakLink: string;
  weakLinkScore: number;
  features: FeatureAnalysis[];
  topActions: TopAction[];
  shortTermTweaks: string[];
  longTermTweaks: string[];
  citations: string[];
  uncertainty: string;
}

/**
 * Get authentication token from Supabase
 */
async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }
  
  return session.access_token;
}

/**
 * Validate image file before processing
 */
function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return { valid: false, error: 'File too large. Maximum size is 10MB.' };
  }
  
  // Check MIME type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.' };
  }
  
  return { valid: true };
}

/**
 * Verify file is actually an image by checking magic numbers (file signature)
 */
async function verifyImageMagicNumber(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const arr = new Uint8Array(e.target?.result as ArrayBuffer).subarray(0, 4);
      const header = Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
      
      // Check for valid image magic numbers
      // JPEG: ffd8ff
      // PNG: 89504e47
      // WebP: 52494646 (RIFF) - needs additional check
      const isJPEG = header.startsWith('ffd8ff');
      const isPNG = header.startsWith('89504e47');
      const isWebP = header.startsWith('52494646'); // This is RIFF, WebP starts with this
      
      resolve(isJPEG || isPNG || isWebP);
    };
    reader.onerror = () => resolve(false);
    reader.readAsArrayBuffer(file.slice(0, 4));
  });
}

/**
 * Convert File to base64 string
 */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = error => reject(error);
  });
}

/**
 * Analyze image using backend API
 * @param imageFile - The image file to analyze
 * @returns Analysis results
 */
export async function analyzeImage(imageFile: File): Promise<AnalysisResult> {
  try {
    // Client-side validation
    const validation = validateImageFile(imageFile);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    // Verify file magic number
    const isValidImage = await verifyImageMagicNumber(imageFile);
    if (!isValidImage) {
      throw new Error('Invalid image file. The file may be corrupted or is not a real image.');
    }
    
    // Get authentication token
    const token = await getAuthToken();
    
    // Convert to base64
    const base64Image = await fileToBase64(imageFile);
    
    // Call LangGraph agent API
    const response = await fetch(`${API_URL}/api/analyze-agent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageData: base64Image,
        mimeType: imageFile.type,
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Your session has expired. Please sign in again.');
      } else if (response.status === 429) {
        throw new Error('You\'ve made too many analysis requests. Please try again in 15 minutes.');
      } else if (response.status === 400) {
        throw new Error(errorData.error || 'Invalid request. Please try again.');
      } else {
        throw new Error('Analysis service temporarily unavailable. Please try again later.');
      }
    }
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Analysis error:', error);
    
    if (error instanceof Error) {
      throw error;
    }
    
    throw new Error('Failed to analyze image. Please try again.');
  }
}

/**
 * Check if image meets quality requirements before analysis
 * @param imageFile - The image file to check
 * @returns Quality check result with validation status and reason
 */
export async function checkImageQuality(imageFile: File): Promise<{ valid: boolean; reason?: string }> {
  try {
    // Client-side validation
    const validation = validateImageFile(imageFile);
    if (!validation.valid) {
      return { valid: false, reason: validation.error };
    }
    
    // Verify file magic number
    const isValidImage = await verifyImageMagicNumber(imageFile);
    if (!isValidImage) {
      return { valid: false, reason: 'Invalid image file. Please upload a real image.' };
    }
    
    // Get authentication token
    const token = await getAuthToken();
    
    // Convert to base64
    const base64Image = await fileToBase64(imageFile);
    
    // Call backend API
    const response = await fetch(`${API_URL}/api/check-quality`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageData: base64Image,
        mimeType: imageFile.type,
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Your session has expired. Please sign in again.');
      } else if (response.status === 429) {
        throw new Error('Too many quality check requests. Please slow down.');
      } else {
        throw new Error('Quality check service unavailable. Proceeding with analysis...');
      }
    }
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Quality check error:', error);
    
    // If quality check fails, we can still proceed with analysis
    // Just warn the user
    if (error instanceof Error) {
      console.warn('Quality check failed:', error.message);
    }
    
    // Return valid:true to allow proceeding (with warning)
    return { 
      valid: true, 
      reason: 'Quality check unavailable, but analysis can proceed.' 
    };
  }
}

/**
 * Health check for backend API
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, {
      method: 'GET',
    });
    return response.ok;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
}
