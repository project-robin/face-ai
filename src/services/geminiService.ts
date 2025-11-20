/**
 * Gemini Service - Secure Backend Proxy
 *
 * SECURITY NOTE: This service no longer calls Gemini API directly.
 * All AI API calls are proxied through our secure backend to protect API keys.
 * The backend handles authentication, rate limiting, and input validation.
 */

import { supabase } from './supabaseClient';
import { validateImageFile as validateImageFileUtil } from '../utils/fileValidation';
import { API_URL } from '../config/api';
import { DemographicDetection } from './demographicsService';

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
  recommendationSummaryXml: string;
  demographics?: DemographicDetection | null;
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
export interface AnalyzeImageResponse {
  reportId: string;
  imageUrl?: string | null;
  analysis: AnalysisResult;
}




export async function analyzeImage(imageFile: File, profile: any, faceData: any): Promise<AnalyzeImageResponse> {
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

    // Try to get face data from MediaPipe (optional, falls back to AI)
    // let faceData = null;
    // try {
    //   faceData = await getFaceData(imageFile);
    // } catch (error) {
    //   console.log('[GeminiService] MediaPipe unavailable, using AI-only analysis');
    // }
    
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
        faceData, // Include face data if available
        userProfile: profile,
      }),
    });
    
    if (!response.ok) {
      // Attempt to parse error response for more details
      const errorData = await response.json().catch(() => ({}));
      const errorCode = errorData.code || '';
      const errorMessage = errorData.error || '';

      // Handle specific error codes with detailed messages
      if (response.status === 401) {
        throw new Error('Your session has expired. Please sign in again to continue.');
      } else if (response.status === 429) {
        throw new Error('You\'ve reached your analysis limit. Please wait 15 minutes before trying again.');
      } else if (response.status === 400) {
        if (errorCode === 'MISSING_FIELDS') {
          throw new Error('Invalid image data. Please try uploading your photo again.');
        }
        throw new Error('Invalid request. Please check your image and try again.');
      } else if (response.status === 503) {
        // Server overload - don't suggest changing photo
        if (errorCode === 'SERVICE_OVERLOADED') {
          throw new Error('🚦 High traffic right now! Please wait 30 seconds and try again with the same photo.');
        }
        if (errorCode === 'SERVICE_BUSY') {
          throw new Error('⏳ Servers are busy. Please try again in 2-3 minutes.');
        }
        throw new Error('⏳ Servers are taking a breather. Please wait 30 seconds and try again.');
      } else if (response.status === 500) {
        if (errorCode === 'ANALYSIS_FAILED') {
          throw new Error('Analysis failed. Please try uploading a clear, well-lit photo with your face directly facing the camera.');
        }
        if (errorCode === 'IMAGE_UPLOAD_FAILED') {
          throw new Error('We couldn’t prepare your photo for analysis. Please try again with a sharp, well-lit image.');
        }
        if (errorCode === 'REPORT_SAVE_FAILED') {
          throw new Error('We ran your analysis but couldn’t save the report. Please try again.');
        }
        throw new Error('Our analysis service encountered an error. Please try again in a moment.');
      } else {
        // Generic error with helpful context
        throw new Error(errorMessage || 'Analysis service temporarily unavailable. Please try again later.');
      }
    }
    
    const result = await response.json();

    if (!result?.reportId || !result?.analysis) {
      throw new Error('Invalid response from analysis service.');
    }

    return {
      reportId: result.reportId,
      imageUrl: result.imageUrl,
      analysis: result.analysis as AnalysisResult,
    };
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
export interface ImageQualityCheckResult {
  valid: boolean;
  reason?: string;
  warnings?: string[];
  severity?: 'pass' | 'warn' | 'fail';
  confidence?: number;
}

interface QualityCheckIssue {
  type?: string;
  severity?: 'warning' | 'critical';
  message?: string;
}

export async function checkImageQuality(imageFile: File): Promise<ImageQualityCheckResult> {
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
      // Parse error for more details
      const errorData = await response.json().catch(() => ({}));
      const errorCode = errorData.code || '';

      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Your session has expired. Please sign in again.');
      } else if (response.status === 429) {
        throw new Error('Too many quality check requests. Please wait a moment and try again.');
      } else if (response.status === 400 && errorCode === 'MISSING_FIELDS') {
        throw new Error('Invalid image data. Please try uploading your photo again.');
      } else {
        // Log but don't fail - quality check is optional
        console.warn('Quality check service unavailable, proceeding with analysis');
        throw new Error('Quality check service unavailable. Proceeding with analysis...');
      }
    }
    
    const quality = await response.json();

    const severity = quality?.severity ?? (quality?.valid ? 'pass' : 'fail');
    const issues: QualityCheckIssue[] = Array.isArray(quality?.issues) ? quality.issues : [];
    const warnings = issues
      .filter((issue) => issue?.severity === 'warning')
      .map((issue) => issue?.message || issue?.type)
      .filter((value): value is string => Boolean(value));
    const critical = issues
      .filter((issue) => issue?.severity === 'critical')
      .map((issue) => issue?.message || issue?.type)
      .filter((value): value is string => Boolean(value));

    const reason = quality?.reason || critical[0] || warnings[0];
    const confidence = typeof quality?.confidence === 'number' ? quality.confidence : undefined;

    const shouldFail = severity === 'fail' || (!quality?.valid && critical.length > 0);

    if (shouldFail) {
      return {
        valid: false,
        reason: reason || 'Image failed quality checks.',
        severity,
        confidence,
      };
    }

    return {
      valid: true,
      warnings: warnings.length ? warnings : undefined,
      severity,
      confidence,
    };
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

import { createStyleCheckPrompt } from '../utils/promptBuilder';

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

/**
 * Get AI-powered style recommendations for a given image.
 * @param imageFile - The image file to analyze.
 * @param requestType - The type of recommendation to request.
 * @param profile - The user's profile data.
 * @returns The style recommendation result.
 */
export async function getStyleRecommendation(
  imageFile: File,
  requestType: 'outfit' | 'hairstyle' | 'grooming' | 'overall' = 'outfit',
  profile: any
): Promise<any> {
  try {
    const validation = await validateImageFileUtil(imageFile);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid image file.');
    }

    const token = await getAuthToken();
    const base64Image = await fileToBase64(imageFile);

    // Generate the prompt using the centralized builder
    const prompt = createStyleCheckPrompt(profile);

    const response = await fetch(`${API_URL}/api/style-recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageData: base64Image,
        mimeType: imageFile.type,
        prompt: prompt, // Send the structured prompt
      }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ error: 'API request failed' }));
      throw new Error(errorBody.error || 'Failed to get style recommendation.');
    }

    return await response.json();
  } catch (error) {
    console.error('[getStyleRecommendation] Error:', error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unexpected error occurred while getting style recommendations.');
  }
}

/**
 * Generate a model image from a user's photo (Virtual Try-On feature)
 */
export async function generateModelImage(imageFile: File): Promise<string> {
  throw new Error('Virtual Try-On model generation requires additional setup. Please contact support.');
}

/**
 * Generate a virtual try-on image
 */
export async function generateVirtualTryOnImage(modelImageUrl: string, garmentImage: File): Promise<string> {
  throw new Error('Virtual Try-On feature is not available. Please contact support.');
}

/**
 * Generate a pose variation
 */
export async function generatePoseVariation(tryOnImageUrl: string, poseInstruction: string): Promise<string> {
  throw new Error('Pose variation is not available. Please contact support.');
}

/**
 * Generate a fit check
 */
export async function generateFitCheck(modelImageUrl: string, garmentImage: File): Promise<string> {
  throw new Error('Fit check is not available. Please contact support.');
}
