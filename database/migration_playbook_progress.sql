-- ============================================
-- Playbook Progress Tracking Schema
-- Tracks step completions, streaks, and check-ins
-- ============================================

-- Create playbook_progress table
CREATE TABLE IF NOT EXISTS public.playbook_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES public.analysis_reports(id) ON DELETE CASCADE,
  step_id TEXT NOT NULL,
  phase_id TEXT NOT NULL,
  
  -- Completion tracking
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Streak tracking
  last_completed_date DATE,
  current_streak_days INTEGER DEFAULT 0,
  best_streak_days INTEGER DEFAULT 0,
  
  -- Metadata
  notes TEXT,
  attached_photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicates
  CONSTRAINT unique_user_report_step UNIQUE(user_id, report_id, step_id)
);

-- Create check_in_logs table
CREATE TABLE IF NOT EXISTS public.check_in_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES public.analysis_reports(id) ON DELETE CASCADE,
  
  check_in_type TEXT NOT NULL,
  check_in_date DATE NOT NULL,
  
  -- Attached data
  photo_url TEXT,
  notes TEXT,
  mood_rating INTEGER CHECK (mood_rating >= 1 AND mood_rating <= 5),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_report_checkin UNIQUE(user_id, report_id, check_in_type, check_in_date)
);

-- Enable Row Level Security
ALTER TABLE public.playbook_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_in_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for playbook_progress
CREATE POLICY "Users can view their own progress" ON public.playbook_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own progress" ON public.playbook_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own progress" ON public.playbook_progress
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own progress" ON public.playbook_progress
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for check_in_logs
CREATE POLICY "Users can view their own check-ins" ON public.check_in_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own check-ins" ON public.check_in_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own check-ins" ON public.check_in_logs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own check-ins" ON public.check_in_logs
  FOR DELETE USING (auth.uid() = user_id);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_playbook_progress_user_report ON public.playbook_progress(user_id, report_id);
CREATE INDEX IF NOT EXISTS idx_playbook_progress_phase ON public.playbook_progress(phase_id);
CREATE INDEX IF NOT EXISTS idx_playbook_progress_completed ON public.playbook_progress(completed, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_check_in_logs_user_report ON public.check_in_logs(user_id, report_id);
CREATE INDEX IF NOT EXISTS idx_check_in_logs_date ON public.check_in_logs(check_in_date DESC);

-- Function to calculate and update streak
CREATE OR REPLACE FUNCTION public.calculate_streak(
  p_user_id UUID,
  p_report_id UUID,
  p_step_id TEXT,
  p_completion_date DATE
)
RETURNS TABLE(current_streak INTEGER, best_streak INTEGER) AS $$
DECLARE
  v_last_date DATE;
  v_current_streak INTEGER;
  v_best_streak INTEGER;
BEGIN
  -- Get existing progress
  SELECT last_completed_date, current_streak_days, best_streak_days
  INTO v_last_date, v_current_streak, v_best_streak
  FROM public.playbook_progress
  WHERE user_id = p_user_id 
    AND report_id = p_report_id 
    AND step_id = p_step_id;
  
  -- Calculate new streak
  IF v_last_date IS NULL THEN
    -- First time completing this step
    v_current_streak := 1;
  ELSIF v_last_date = p_completion_date THEN
    -- Already completed today, no change
    v_current_streak := COALESCE(v_current_streak, 1);
  ELSIF v_last_date = p_completion_date - INTERVAL '1 day' THEN
    -- Consecutive day, increment
    v_current_streak := COALESCE(v_current_streak, 0) + 1;
  ELSE
    -- Streak broken, reset to 1
    v_current_streak := 1;
  END IF;
  
  -- Update best streak
  v_best_streak := GREATEST(COALESCE(v_best_streak, 0), v_current_streak);
  
  RETURN QUERY SELECT v_current_streak, v_best_streak;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get overall streak stats for a user
CREATE OR REPLACE FUNCTION public.get_user_streak_stats(
  p_user_id UUID,
  p_report_id UUID
)
RETURNS TABLE(
  total_completed INTEGER,
  current_best_streak INTEGER,
  last_activity_date DATE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_completed,
    COALESCE(MAX(current_streak_days), 0)::INTEGER as current_best_streak,
    MAX(last_completed_date) as last_activity_date
  FROM public.playbook_progress
  WHERE user_id = p_user_id 
    AND report_id = p_report_id
    AND completed = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Run this migration in Supabase SQL Editor
-- ============================================
