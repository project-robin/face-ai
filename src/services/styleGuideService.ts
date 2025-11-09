/**
 * Style Guide Service
 * API client for outfit feedback and style recommendations
 */

import { supabase } from './supabaseClient';
import { API_URL } from '../config/api';
import type {
  StyleCheckRequest,
  OutfitFeedbackResponse,
  OutfitFeedbackRecord,
  UserStyleProfile,
  RateFeedbackRequest,
} from '../types/styleGuide';

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }

  return session.access_token;
}

/**
 * Convert File to base64 string
 */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      if (!result) {
        reject(new Error('Failed to read file'));
        return;
      }

      const parts = result.split(',');
      if (parts.length < 2) {
        reject(new Error('Invalid file format'));
        return;
      }

      const base64String = parts[1];
      if (!base64String) {
        reject(new Error('Invalid base64 data'));
        return;
      }

      resolve(base64String);
    };
    reader.onerror = (error) => reject(new Error('Failed to read file: ' + error));
  });
}

/**
 * Analyze outfit and get AI feedback
 */
export async function analyzeOutfit(
  imageFile: File,
  requestType: 'hairstyle' | 'outfit' | 'grooming' | 'overall' = 'outfit'
): Promise<OutfitFeedbackResponse> {
  try {
    const token = await getAuthToken();
    const imageData = await fileToBase64(imageFile);

    // Validate base64 data
    if (!imageData || typeof imageData !== 'string') {
      throw new Error('Failed to convert image to base64. Please try a different image.');
    }

    // Validate base64 format
    const base64Regex = /^[A-Za-z0-9+/]+=*$/;
    if (!base64Regex.test(imageData)) {
      throw new Error('Invalid image data format. Please try a different image.');
    }

    const requestBody: StyleCheckRequest = {
      imageData,
      mimeType: imageFile.type,
      requestType,
    };

    console.log('[STYLE-SERVICE] Calling style-recommendations API:', {
      requestType,
      imageSize: imageFile.size,
    });

    const response = await fetch(`${API_URL}/api/style-recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[STYLE-SERVICE] API error:', errorData);

      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Your session has expired. Please refresh and sign in again.');
      }

      if (response.status === 503) {
        throw new Error('Style recommendation service is temporarily unavailable. Please try again later.');
      }

      throw new Error(errorData.error || 'Failed to analyze outfit. Please try again.');
    }

    const result: OutfitFeedbackResponse = await response.json();

    console.log('[STYLE-SERVICE] Analysis successful:', {
      hasRecommendations: !!result.recommendations,
      citationCount: result.citations?.length || 0,
      queryTime: result.metadata?.queryTime,
    });

    return result;
  } catch (error) {
    console.error('[STYLE-SERVICE] Analysis error:', error);
    throw error;
  }
}

/**
 * Rate outfit feedback
 */
export async function rateOutfitFeedback(
  feedbackId: string,
  rating: number,
  notes?: string,
  appliedSuggestion?: boolean
): Promise<void> {
  try {
    const { error } = await supabase
      .from('outfit_feedback')
      .update({
        user_rating: rating,
        user_notes: notes,
        applied_suggestion: appliedSuggestion || false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', feedbackId);

    if (error) {
      console.error('[STYLE-SERVICE] Rating update error:', error);
      throw new Error('Failed to save rating. Please try again.');
    }

    console.log('[STYLE-SERVICE] Rating saved:', { feedbackId, rating });
  } catch (error) {
    console.error('[STYLE-SERVICE] Rating error:', error);
    throw error;
  }
}

/**
 * Get user's outfit feedback history
 */
export async function getUserOutfitHistory(
  limit: number = 10,
  offset: number = 0
): Promise<OutfitFeedbackRecord[]> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('outfit_feedback')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('[STYLE-SERVICE] History fetch error:', error);
      throw new Error('Failed to load feedback history');
    }

    console.log('[STYLE-SERVICE] History loaded:', {
      count: data?.length || 0,
      limit,
      offset,
    });

    return (data as OutfitFeedbackRecord[]) || [];
  } catch (error) {
    console.error('[STYLE-SERVICE] History error:', error);
    throw error;
  }
}

/**
 * Get user's style profile
 */
export async function getUserStyleProfile(): Promise<UserStyleProfile | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('user_style_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      // Profile might not exist yet - this is ok
      if (error.code === 'PGRST116') {
        console.log('[STYLE-SERVICE] No style profile yet');
        return null;
      }
      console.error('[STYLE-SERVICE] Profile fetch error:', error);
      throw new Error('Failed to load style profile');
    }

    console.log('[STYLE-SERVICE] Profile loaded:', {
      confidence: data?.confidence_score,
      feedbackCount: data?.total_feedback_count,
    });

    return data as UserStyleProfile;
  } catch (error) {
    console.error('[STYLE-SERVICE] Profile error:', error);
    throw error;
  }
}

/**
 * Delete outfit feedback
 */
export async function deleteOutfitFeedback(feedbackId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('outfit_feedback')
      .delete()
      .eq('id', feedbackId);

    if (error) {
      console.error('[STYLE-SERVICE] Delete error:', error);
      throw new Error('Failed to delete feedback');
    }

    console.log('[STYLE-SERVICE] Feedback deleted:', feedbackId);
  } catch (error) {
    console.error('[STYLE-SERVICE] Delete error:', error);
    throw error;
  }
}

export const styleGuideService = {
  analyzeOutfit,
  rateOutfitFeedback,
  getUserOutfitHistory,
  getUserStyleProfile,
  deleteOutfitFeedback,
};
