-- ============================================
-- PROJECT PHOENIX: Signature Analysis Schema
-- Migration for Glow transformation
-- ============================================

-- Add new fields to analysis_reports for signature-based analysis
ALTER TABLE public.analysis_reports
ADD COLUMN IF NOT EXISTS signature_traits JSONB,
ADD COLUMN IF NOT EXISTS aesthetic_archetype TEXT,
ADD COLUMN IF NOT EXISTS color_palette JSONB,
ADD COLUMN IF NOT EXISTS style_recommendations JSONB,
ADD COLUMN IF NOT EXISTS skin_undertone TEXT,
ADD COLUMN IF NOT EXISTS seasonal_palette TEXT;

-- Create new style_profiles table for personalized style tracking
CREATE TABLE IF NOT EXISTS public.style_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  archetype TEXT NOT NULL,
  color_palette JSONB NOT NULL,
  saved_outfits JSONB DEFAULT '[]'::jsonb,
  favorite_colors TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on style_profiles
ALTER TABLE public.style_profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for style_profiles
CREATE POLICY "Users can view their own style profile"
  ON public.style_profiles FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own style profile"
  ON public.style_profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own style profile"
  ON public.style_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own style profile"
  ON public.style_profiles FOR DELETE USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_style_profiles_user_id ON public.style_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_reports_archetype ON public.analysis_reports(aesthetic_archetype);

-- Add comment for documentation
COMMENT ON COLUMN public.analysis_reports.signature_traits IS 'Array of signature features with descriptions, rarity, and style impact';
COMMENT ON COLUMN public.analysis_reports.aesthetic_archetype IS 'User style archetype (e.g., Classic Elegance, Modern Minimalist)';
COMMENT ON COLUMN public.analysis_reports.color_palette IS 'Personal color palette with best/avoid colors and metallics';
COMMENT ON COLUMN public.analysis_reports.style_recommendations IS 'Personalized style guide including hairstyles, grooming, and clothing';
COMMENT ON COLUMN public.analysis_reports.skin_undertone IS 'Skin undertone classification: warm, cool, or neutral';
COMMENT ON COLUMN public.analysis_reports.seasonal_palette IS 'Seasonal color palette: spring, summer, autumn, or winter';
