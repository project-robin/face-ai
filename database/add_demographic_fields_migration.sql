-- ============================================
-- FACE│SCIENT - User Demographics Migration
-- Adds demographic fields for personalized AI analysis
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: Add demographic fields to user_profiles table
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS age INTEGER,
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS gender TEXT,
ADD COLUMN IF NOT EXISTS ethnicity TEXT,
ADD COLUMN IF NOT EXISTS skin_type TEXT,
ADD COLUMN IF NOT EXISTS lifestyle_factors TEXT,
ADD COLUMN IF NOT EXISTS health_goals TEXT,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;

-- Step 2: Add check constraint for age (if provided, must be between 13-120)
ALTER TABLE public.user_profiles
ADD CONSTRAINT age_range CHECK (age IS NULL OR (age >= 13 AND age <= 120));

-- Step 3: Create index for onboarding_completed for faster queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_onboarding_completed 
ON public.user_profiles(onboarding_completed);

-- Step 4: Update existing users to have onboarding_completed = true (optional - if you want existing users to skip onboarding)
-- Uncomment the line below if you want existing users to skip the onboarding flow
-- UPDATE public.user_profiles SET onboarding_completed = true WHERE onboarding_completed IS NULL OR onboarding_completed = false;

-- ============================================
-- MIGRATION COMPLETE!
-- ============================================
-- New fields added:
-- - age (integer, 13-120)
-- - date_of_birth (date)
-- - gender (text)
-- - ethnicity (text)
-- - skin_type (text)
-- - lifestyle_factors (text - can store comma-separated or JSON)
-- - health_goals (text)
-- - onboarding_completed (boolean, default false)
-- ============================================
