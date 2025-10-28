-- ============================================
-- Google Calendar OAuth Token Storage
-- Stores user's Google Calendar access/refresh tokens
-- ============================================

-- Create user_calendar_tokens table
CREATE TABLE IF NOT EXISTS public.user_calendar_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  -- OAuth tokens
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Calendar preferences
  calendar_id TEXT DEFAULT 'primary',
  sync_enabled BOOLEAN DEFAULT true,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.user_calendar_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own calendar tokens" ON public.user_calendar_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own calendar tokens" ON public.user_calendar_tokens
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own calendar tokens" ON public.user_calendar_tokens
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own calendar tokens" ON public.user_calendar_tokens
  FOR DELETE USING (auth.uid() = user_id);

-- Performance index
CREATE INDEX IF NOT EXISTS idx_calendar_tokens_user ON public.user_calendar_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_tokens_expires ON public.user_calendar_tokens(expires_at);

-- Function to check if user has connected calendar
CREATE OR REPLACE FUNCTION public.is_calendar_connected(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_exists BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 
    FROM public.user_calendar_tokens 
    WHERE user_id = p_user_id 
      AND sync_enabled = true
      AND expires_at > NOW()
  ) INTO v_exists;
  
  RETURN v_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Run this migration in Supabase SQL Editor
-- ============================================
