-- ============================================
-- Transformation Images Schema
-- Stores before/after generated images from Gemini 2.5 Flash Image
-- ============================================

-- Create transformation_images table
CREATE TABLE IF NOT EXISTS public.transformation_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  report_id UUID REFERENCES public.analysis_reports(id) ON DELETE CASCADE,
  
  -- Image data (base64 encoded)
  original_image TEXT NOT NULL,
  generated_image TEXT NOT NULL,
  
  -- Metadata
  applied_improvements JSONB NOT NULL, -- Array of improvement areas applied
  generation_prompt TEXT, -- The actual prompt used
  generation_duration_ms INTEGER, -- How long it took to generate
  
  -- Cost tracking
  cost_cents NUMERIC(5,2) DEFAULT 3.90, -- $0.039 per image
  model_version TEXT DEFAULT 'gemini-2.5-flash-image',
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id),
  CONSTRAINT report_id_fkey FOREIGN KEY (report_id) REFERENCES public.analysis_reports(id)
);

-- Add usage tracking columns to user_profiles
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS transformation_credits_used_today INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS transformation_credits_reset_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free'; -- 'free' or 'premium'

-- Enable Row Level Security
ALTER TABLE public.transformation_images ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own transformations" ON public.transformation_images
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transformations" ON public.transformation_images
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transformations" ON public.transformation_images
  FOR DELETE USING (auth.uid() = user_id);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_transformation_images_user_id ON public.transformation_images(user_id);
CREATE INDEX IF NOT EXISTS idx_transformation_images_report_id ON public.transformation_images(report_id);
CREATE INDEX IF NOT EXISTS idx_transformation_images_created_at ON public.transformation_images(created_at DESC);

-- Function to check and reset daily credits
CREATE OR REPLACE FUNCTION public.check_transformation_credits(p_user_id UUID)
RETURNS TABLE(credits_remaining INTEGER, can_generate BOOLEAN) AS $$
DECLARE
  v_subscription_tier TEXT;
  v_credits_used INTEGER;
  v_reset_date DATE;
  v_daily_limit INTEGER;
BEGIN
  -- Get user subscription info
  SELECT subscription_tier, transformation_credits_used_today, transformation_credits_reset_date
  INTO v_subscription_tier, v_credits_used, v_reset_date
  FROM public.user_profiles
  WHERE id = p_user_id;
  
  -- Reset credits if new day
  IF v_reset_date < CURRENT_DATE THEN
    UPDATE public.user_profiles
    SET transformation_credits_used_today = 0,
        transformation_credits_reset_date = CURRENT_DATE
    WHERE id = p_user_id;
    v_credits_used := 0;
  END IF;
  
  -- Set daily limit based on tier
  v_daily_limit := CASE 
    WHEN v_subscription_tier = 'premium' THEN 50
    ELSE 2
  END;
  
  -- Return results
  RETURN QUERY SELECT 
    (v_daily_limit - v_credits_used) AS credits_remaining,
    (v_credits_used < v_daily_limit) AS can_generate;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment usage
CREATE OR REPLACE FUNCTION public.increment_transformation_usage(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.user_profiles
  SET transformation_credits_used_today = transformation_credits_used_today + 1
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Run this in Supabase SQL Editor
-- ============================================
