-- ============================================
-- PROJECT PHOENIX: Glow Timeline Tracking
-- Migration for progress tracking feature
-- ============================================

-- Create timeline table for tracking user's glow journey
CREATE TABLE IF NOT EXISTS public.glow_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  analysis_id UUID REFERENCES public.analysis_reports(id),
  photo_url TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on glow_timeline
ALTER TABLE public.glow_timeline ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for glow_timeline
CREATE POLICY "Users can view their own timeline entries"
  ON public.glow_timeline FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own timeline entries"
  ON public.glow_timeline FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own timeline entries"
  ON public.glow_timeline FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own timeline entries"
  ON public.glow_timeline FOR DELETE USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_glow_timeline_user_id ON public.glow_timeline(user_id);
CREATE INDEX IF NOT EXISTS idx_glow_timeline_created_at ON public.glow_timeline(created_at DESC);

-- Add comment for documentation
COMMENT ON TABLE public.glow_timeline IS 'Timeline tracking for users glow journey - stores progress photos and notes';
COMMENT ON COLUMN public.glow_timeline.analysis_id IS 'Reference to analysis report for this timeline entry';
COMMENT ON COLUMN public.glow_timeline.photo_url IS 'URL of the progress photo';
COMMENT ON COLUMN public.glow_timeline.notes IS 'User notes about their progress or goals';
