-- ============================================
-- Style System Database Schema
-- Phase 1 & Phase 3 Tables
-- ============================================

-- ==============================================
-- PHASE 1: Basic Style Recommendations
-- ==============================================

-- Extend analysis_reports table to store style recommendations
-- This is backward compatible - no breaking changes
ALTER TABLE public.analysis_reports 
ADD COLUMN IF NOT EXISTS style_recommendations JSONB;

COMMENT ON COLUMN public.analysis_reports.style_recommendations IS 
'Stores AI-generated style recommendations with citations from File Search';

-- Create index for querying by style recommendations
CREATE INDEX IF NOT EXISTS idx_analysis_reports_style_recs 
ON public.analysis_reports USING GIN (style_recommendations);

-- ==============================================
-- PHASE 2: Outfit Feedback Feature
-- ==============================================

-- Table for storing outfit feedback and user ratings
CREATE TABLE IF NOT EXISTS public.outfit_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  -- Image data
  outfit_image TEXT, -- base64 or Supabase Storage URL
  
  -- AI feedback
  feedback_data JSONB NOT NULL, -- Structured recommendations
  sources JSONB, -- Citations from style guides
  
  -- User interaction
  user_rating INTEGER CHECK (user_rating BETWEEN 1 AND 5),
  applied_suggestion BOOLEAN DEFAULT FALSE,
  user_notes TEXT,
  
  -- Metadata
  request_type VARCHAR(50) DEFAULT 'outfit', -- 'outfit' | 'hairstyle' | 'grooming' | 'overall'
  ai_model VARCHAR(100),
  generation_time_ms INTEGER,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_outfit_feedback_user_id 
ON public.outfit_feedback(user_id);

CREATE INDEX IF NOT EXISTS idx_outfit_feedback_created_at 
ON public.outfit_feedback(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_outfit_feedback_rating 
ON public.outfit_feedback(user_rating) 
WHERE user_rating IS NOT NULL;

-- RLS policies for outfit_feedback
ALTER TABLE public.outfit_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own feedback" 
ON public.outfit_feedback FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own feedback" 
ON public.outfit_feedback FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback" 
ON public.outfit_feedback FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own feedback" 
ON public.outfit_feedback FOR DELETE 
USING (auth.uid() = user_id);

COMMENT ON TABLE public.outfit_feedback IS 
'Stores outfit feedback from AI with user ratings for continuous learning';

-- ==============================================
-- PHASE 3: User Style Profiles (Learning System)
-- ==============================================

-- Table for accumulated user style preferences
CREATE TABLE IF NOT EXISTS public.user_style_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  -- Learned preferences (accumulated from feedback)
  style_preferences JSONB DEFAULT '{}', -- liked_styles, avoided_styles, etc.
  successful_recommendations JSONB DEFAULT '[]', -- History of highly-rated recommendations
  avoided_styles JSONB DEFAULT '[]', -- Styles user dislikes
  
  -- Personalized palettes
  color_palette JSONB DEFAULT '[]', -- Colors that work well for this user
  fit_preferences JSONB DEFAULT '{}', -- Preferred fits by category
  
  -- Learning metrics
  confidence_score FLOAT DEFAULT 0.5 CHECK (confidence_score BETWEEN 0 AND 1),
  total_feedback_count INTEGER DEFAULT 0,
  positive_feedback_count INTEGER DEFAULT 0,
  
  -- Metadata
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for lookups
CREATE INDEX IF NOT EXISTS idx_user_style_profiles_confidence 
ON public.user_style_profiles(confidence_score DESC);

-- RLS policies for user_style_profiles
ALTER TABLE public.user_style_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own style profile" 
ON public.user_style_profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own style profile" 
ON public.user_style_profiles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own style profile" 
ON public.user_style_profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE public.user_style_profiles IS 
'Accumulated style preferences and learning data for personalized recommendations';

-- ==============================================
-- FUNCTIONS & TRIGGERS
-- ==============================================

-- Function to update style profile based on feedback
CREATE OR REPLACE FUNCTION public.update_style_profile_from_feedback()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process if feedback has a rating
  IF NEW.user_rating IS NOT NULL THEN
    -- Upsert style profile
    INSERT INTO public.user_style_profiles (
      user_id,
      total_feedback_count,
      positive_feedback_count,
      last_updated
    ) VALUES (
      NEW.user_id,
      1,
      CASE WHEN NEW.user_rating >= 4 THEN 1 ELSE 0 END,
      NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      total_feedback_count = user_style_profiles.total_feedback_count + 1,
      positive_feedback_count = user_style_profiles.positive_feedback_count + 
        CASE WHEN NEW.user_rating >= 4 THEN 1 ELSE 0 END,
      confidence_score = LEAST(1.0, 
        (user_style_profiles.positive_feedback_count::FLOAT + 
         CASE WHEN NEW.user_rating >= 4 THEN 1 ELSE 0 END) / 
        (user_style_profiles.total_feedback_count + 1)
      ),
      last_updated = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically update style profile on new feedback
DROP TRIGGER IF EXISTS trigger_update_style_profile ON public.outfit_feedback;
CREATE TRIGGER trigger_update_style_profile
  AFTER INSERT OR UPDATE OF user_rating ON public.outfit_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.update_style_profile_from_feedback();

-- Function to get user's style context (for API use)
CREATE OR REPLACE FUNCTION public.get_user_style_context(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'style_profile', jsonb_build_object(
      'preferences', COALESCE(style_preferences, '{}'::jsonb),
      'color_palette', COALESCE(color_palette, '[]'::jsonb),
      'fit_preferences', COALESCE(fit_preferences, '{}'::jsonb),
      'confidence', COALESCE(confidence_score, 0.5),
      'feedback_count', COALESCE(total_feedback_count, 0)
    ),
    'recent_feedback', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'type', request_type,
          'rating', user_rating,
          'created_at', created_at
        ) ORDER BY created_at DESC
      )
      FROM public.outfit_feedback
      WHERE user_id = p_user_id
        AND user_rating IS NOT NULL
      LIMIT 5
    )
  ) INTO v_result
  FROM public.user_style_profiles
  WHERE user_id = p_user_id;
  
  RETURN COALESCE(v_result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on function
GRANT EXECUTE ON FUNCTION public.get_user_style_context(UUID) TO authenticated;

-- ==============================================
-- PHASE 4: Product Recommendations (Future)
-- ==============================================

-- Table for storing product recommendations (Phase 4)
CREATE TABLE IF NOT EXISTS public.product_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  -- Request context
  occasion VARCHAR(100),
  budget_range VARCHAR(50),
  style_theme VARCHAR(100),
  
  -- Recommendations
  recommended_products JSONB NOT NULL, -- Array of product objects
  total_cost NUMERIC(10,2),
  
  -- User action
  user_action VARCHAR(50), -- 'saved' | 'purchased' | 'dismissed' | 'pending'
  purchase_date TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  ai_model VARCHAR(100),
  stores_searched JSONB, -- Which stores were queried
  generation_time_ms INTEGER,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_product_recs_user_id 
ON public.product_recommendations(user_id);

CREATE INDEX IF NOT EXISTS idx_product_recs_created_at 
ON public.product_recommendations(created_at DESC);

-- RLS policies
ALTER TABLE public.product_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own product recommendations" 
ON public.product_recommendations FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own product recommendations" 
ON public.product_recommendations FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own product recommendations" 
ON public.product_recommendations FOR UPDATE 
USING (auth.uid() = user_id);

COMMENT ON TABLE public.product_recommendations IS 
'Stores AI-generated product recommendations from shopping assistant (Phase 4)';

-- ==============================================
-- VERIFICATION QUERIES
-- ==============================================

-- Run these to verify setup:
-- SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE '%style%' OR tablename LIKE '%outfit%';
-- SELECT COUNT(*) FROM public.outfit_feedback;
-- SELECT COUNT(*) FROM public.user_style_profiles;

-- ==============================================
-- MIGRATION COMPLETE
-- ==============================================
