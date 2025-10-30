-- ============================================================================
-- WEEKLY CHECK-IN TRACKING ENHANCEMENT
-- ============================================================================
-- Adds fields to track engagement from calendar links and weekly check-ins
-- Required for Phase 2 of Smart Weekly Check-In System

-- Add engagement tracking to check_in_logs
ALTER TABLE check_in_logs 
ADD COLUMN IF NOT EXISTS engagement_source TEXT DEFAULT 'manual',
ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_form BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS week_number INT;

-- Add comment
COMMENT ON COLUMN check_in_logs.engagement_source IS 
  'How user accessed check-in: calendar_link, direct, email, in_app';
COMMENT ON COLUMN check_in_logs.viewed_at IS 
  'When user opened the check-in page (different from created_at which is submission time)';
COMMENT ON COLUMN check_in_logs.completed_form IS 
  'Whether user submitted the check-in form or just viewed';
COMMENT ON COLUMN check_in_logs.week_number IS 
  'Week number in their 12-week journey (1-12)';

-- Add weekly streak tracking to user_profiles
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS weekly_check_in_streak INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS best_weekly_streak INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_weekly_check_ins INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_weekly_check_in DATE;

-- Add comments
COMMENT ON COLUMN user_profiles.weekly_check_in_streak IS 
  'Current consecutive weeks with check-ins';
COMMENT ON COLUMN user_profiles.best_weekly_streak IS 
  'Best streak ever achieved';
COMMENT ON COLUMN user_profiles.total_weekly_check_ins IS 
  'Total number of weekly check-ins completed';
COMMENT ON COLUMN user_profiles.last_weekly_check_in IS 
  'Date of last weekly check-in';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_check_in_logs_user_week 
  ON check_in_logs(user_id, check_in_date DESC);

CREATE INDEX IF NOT EXISTS idx_check_in_logs_report_type 
  ON check_in_logs(report_id, check_in_type);

-- ============================================================================
-- FUNCTION: Calculate Weekly Streak
-- ============================================================================
CREATE OR REPLACE FUNCTION calculate_weekly_streak(p_user_id UUID, p_report_id UUID)
RETURNS TABLE(current_streak INT, best_streak INT, total_check_ins INT) AS $$
DECLARE
  v_current_streak INT := 0;
  v_best_streak INT := 0;
  v_total INT := 0;
  v_temp_streak INT := 0;
  v_last_date DATE;
  v_prev_date DATE;
BEGIN
  -- Get all weekly check-ins ordered by date
  FOR v_last_date IN
    SELECT check_in_date 
    FROM check_in_logs
    WHERE user_id = p_user_id 
      AND report_id = p_report_id
      AND check_in_type = 'weekly'
      AND completed_form = true
    ORDER BY check_in_date DESC
  LOOP
    v_total := v_total + 1;
    
    -- First iteration
    IF v_prev_date IS NULL THEN
      v_temp_streak := 1;
      v_prev_date := v_last_date;
      CONTINUE;
    END IF;
    
    -- Check if dates are consecutive weeks (7 days apart, ±2 days tolerance)
    IF v_prev_date - v_last_date BETWEEN 5 AND 9 THEN
      v_temp_streak := v_temp_streak + 1;
    ELSE
      -- Streak broken, save if it's the best
      IF v_temp_streak > v_best_streak THEN
        v_best_streak := v_temp_streak;
      END IF;
      v_temp_streak := 1;
    END IF;
    
    v_prev_date := v_last_date;
  END LOOP;
  
  -- Final streak check
  IF v_temp_streak > v_best_streak THEN
    v_best_streak := v_temp_streak;
  END IF;
  
  -- Current streak is the temp streak if we just finished
  v_current_streak := v_temp_streak;
  
  RETURN QUERY SELECT v_current_streak, v_best_streak, v_total;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON FUNCTION calculate_weekly_streak IS 
  'Calculates current streak, best streak, and total weekly check-ins for a user';

-- ============================================================================
-- FUNCTION: Update User Weekly Stats
-- ============================================================================
CREATE OR REPLACE FUNCTION update_user_weekly_stats(p_user_id UUID, p_report_id UUID)
RETURNS VOID AS $$
DECLARE
  v_streak_data RECORD;
BEGIN
  -- Calculate streaks
  SELECT * INTO v_streak_data 
  FROM calculate_weekly_streak(p_user_id, p_report_id);
  
  -- Update user profile
  UPDATE user_profiles
  SET 
    weekly_check_in_streak = v_streak_data.current_streak,
    best_weekly_streak = GREATEST(best_weekly_streak, v_streak_data.best_streak),
    total_weekly_check_ins = v_streak_data.total_check_ins,
    last_weekly_check_in = CURRENT_DATE
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON FUNCTION update_user_weekly_stats IS 
  'Updates user profile with latest weekly check-in statistics';

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Users can view their own check-in stats
CREATE POLICY IF NOT EXISTS "Users can view own check-in logs"
  ON check_in_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own check-in logs
CREATE POLICY IF NOT EXISTS "Users can insert own check-in logs"
  ON check_in_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own check-in logs
CREATE POLICY IF NOT EXISTS "Users can update own check-in logs"
  ON check_in_logs FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION calculate_weekly_streak TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_weekly_stats TO authenticated;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify columns were added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'check_in_logs'
  AND column_name IN ('engagement_source', 'viewed_at', 'completed_form', 'week_number')
ORDER BY column_name;

SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'user_profiles'
  AND column_name IN ('weekly_check_in_streak', 'best_weekly_streak', 'total_weekly_check_ins', 'last_weekly_check_in')
ORDER BY column_name;

-- Test streak calculation function
-- SELECT * FROM calculate_weekly_streak('your-user-id'::uuid, 'your-report-id'::uuid);
