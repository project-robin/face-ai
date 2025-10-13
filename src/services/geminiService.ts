/**
 * Gemini Service - Secure Backend Proxy
 * 
 * SECURITY NOTE: This service no longer calls Gemini API directly.
 * All AI API calls are proxied through our secure backend to protect API keys.
 * The backend handles authentication, rate limiting, and input validation.
 */

import { supabase } from './supabaseClient';
import { validateImageFile as validateImageFileUtil } from '../utils/fileValidation';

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

// Removed duplicate validators — use the shared, stronger utils in ../utils/fileValidation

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
    // Unified, comprehensive validation (size, type, magic bytes, dimensions)
    const validation = await validateImageFileUtil(imageFile);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid image');
    }
    
    // Get authentication token
    const token = await getAuthToken();
    
    // Convert to base64
    const base64Image = await fileToBase64(imageFile);
    
    // Call Gemini analysis API
    const response = await fetch(`${API_URL}/api/analyze`, {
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
      // Attempt to parse error but ignore if unavailable
      await response.json().catch(() => ({}));
      
      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Your session has expired. Please sign in again.');
      } else if (response.status === 429) {
        throw new Error('You\'ve made too many analysis requests. Please try again in 15 minutes.');
      } else if (response.status === 400) {
        throw new Error('Invalid request. Please try again.');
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
    // Use unified validation (returns warnings via utils)
    const validation = await validateImageFileUtil(imageFile);
    if (!validation.valid) {
      return { valid: false, reason: validation.error };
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
      // Parse error for logging if present (ignored)
      await response.json().catch(() => ({}));
      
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
