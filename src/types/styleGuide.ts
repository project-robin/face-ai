/**
 * Style Guide System Types
 * Phase 2: Outfit Feedback Feature
 */

export interface Citation {
  source: string;
  page?: string | number;
  principle: string;
  excerpt?: string;
  relevance?: number;
}

export interface Improvement {
  category: 'hair' | 'clothing' | 'grooming' | 'accessories';
  current: string;
  suggestion: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  citation?: Citation;
}

export interface OutfitFeedback {
  overall_assessment: string;
  what_works: string[];
  improvements: Improvement[];
  quick_wins: string[];
  long_term: string[];
  confidence: number;
}

export interface OutfitFeedbackResponse {
  success: boolean;
  requestType: 'hairstyle' | 'outfit' | 'grooming' | 'overall';
  recommendations: OutfitFeedback | { recommendations_text: string; structured: false };
  citations: Citation[];
  sources?: Array<{
    guide: string;
    excerpt: string;
    relevance: number;
  }>;
  metadata: {
    model: string;
    queryTime: number;
    citationCount: number;
    hasUserContext: boolean;
  };
}

export interface OutfitFeedbackRecord {
  id: string;
  user_id: string;
  outfit_image: string;
  feedback_data: OutfitFeedback;
  sources: Citation[];
  user_rating?: number;
  applied_suggestion: boolean;
  user_notes?: string;
  request_type: string;
  ai_model: string;
  generation_time_ms: number;
  created_at: string;
  updated_at: string;
}

export interface UserStyleProfile {
  user_id: string;
  style_preferences: {
    liked_styles?: string[];
    avoided_styles?: string[];
  };
  successful_recommendations: any[];
  avoided_styles: string[];
  color_palette: string[];
  fit_preferences: {
    shirts?: string;
    pants?: string;
    jackets?: string;
  };
  confidence_score: number;
  total_feedback_count: number;
  positive_feedback_count: number;
  last_updated: string;
  created_at: string;
}

export interface StyleCheckRequest {
  imageData: string;
  mimeType: string;
  requestType: 'hairstyle' | 'outfit' | 'grooming' | 'overall';
}

export interface RateFeedbackRequest {
  feedbackId: string;
  rating: number;
  notes?: string;
  appliedSuggestion?: boolean;
}
