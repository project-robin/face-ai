import { supabase } from './supabaseClient';
import { AnalysisResult } from './geminiService';
import { API_URL } from '../config/api';

export interface TransformationResult {
  success: boolean;
  originalImage: string;
  generatedImage: string;
  appliedImprovements: string[];
  generationDuration: number;
  creditsRemaining: number | null;
  transformationId?: string;
  creditsUnlimited?: boolean;
  error?: string;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }
  
  return session.access_token;
}

/**
 * Convert File to base64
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
 * Generate transformation from original image + analysis results
 */
export async function generateTransformation(
  imageFile: File,
  analysisResults: AnalysisResult,
  reportId?: string
): Promise<TransformationResult> {
  try {
    const token = await getAuthToken();
    const base64Image = await fileToBase64(imageFile);
    
    const response = await fetch(`${API_URL}/api/generate-transformation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageData: base64Image,
        mimeType: imageFile.type,
        analysisResults,
        reportId,
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      if (response.status === 429) {
        throw new Error('Daily transformation limit reached. Upgrade to Premium for 50 transformations per day!');
      } else if (response.status === 503 && errorData.code === 'API_QUOTA_EXCEEDED') {
        throw new Error('AI service temporarily unavailable due to quota limits. Please try again later or contact support.');
      } else if (response.status === 401) {
        throw new Error('Session expired. Please sign in again.');
      } else {
        throw new Error(errorData.error || 'Failed to generate transformation');
      }
    }
    
    const result = await response.json();
    return {
      ...result,
      creditsUnlimited: result.creditsUnlimited ?? (result.creditsRemaining === null)
    };
    
  } catch (error) {
    console.error('Transformation generation error:', error);
    
    if (error instanceof Error) {
      return {
        success: false,
        originalImage: '',
        generatedImage: '',
        appliedImprovements: [],
        generationDuration: 0,
        creditsRemaining: 0,
        creditsUnlimited: false,
        error: error.message
      };
    }
    
    return {
      success: false,
      originalImage: '',
      generatedImage: '',
      appliedImprovements: [],
      generationDuration: 0,
      creditsRemaining: 0,
      creditsUnlimited: false,
      error: 'Failed to generate transformation'
    };
  }
}

/**
 * Check user's remaining transformation credits
 */
export async function checkTransformationCredits(): Promise<{creditsRemaining: number | null; canGenerate: boolean; creditsUnlimited: boolean}> {
  try {
    const limitsEnabled = import.meta.env.VITE_ENABLE_TRANSFORMATION_LIMITS === 'true' ? true : false;
    const disableLimits = !limitsEnabled || import.meta.env.DEV;
    if (disableLimits) {
      return { creditsRemaining: null, canGenerate: true, creditsUnlimited: true };
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    
    const { data, error } = await supabase
      .rpc('check_transformation_credits', { p_user_id: user.id });
    
    if (error) throw error;
    
    return {
      creditsRemaining: data[0].credits_remaining,
      canGenerate: data[0].can_generate,
      creditsUnlimited: false
    };
  } catch (error) {
    console.error('Failed to check credits:', error);
    return { creditsRemaining: 0, canGenerate: false, creditsUnlimited: false };
  }
}
