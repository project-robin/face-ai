-- ============================================
-- Supabase Row Level Security (RLS) Policies
-- Face AI Application
-- ============================================
-- 
-- IMPORTANT: Run these commands in your Supabase SQL Editor
-- to secure your database tables.
--
-- These policies ensure users can only access their own data.
-- ============================================

-- ============================================
-- 1. ENABLE ROW LEVEL SECURITY
-- ============================================

-- Enable RLS on user_profiles table
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Enable RLS on analysis_reports table
ALTER TABLE analysis_reports ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 2. DROP EXISTING POLICIES (if any)
-- ============================================

-- Drop existing policies to avoid conflicts (run these if updating)
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;

DROP POLICY IF EXISTS "Users can view own reports" ON analysis_reports;
DROP POLICY IF EXISTS "Users can insert own reports" ON analysis_reports;
DROP POLICY IF EXISTS "Users can update own reports" ON analysis_reports;
DROP POLICY IF EXISTS "Users can delete own reports" ON analysis_reports;

-- ============================================
-- 3. USER_PROFILES POLICIES
-- ============================================

-- Policy: Users can SELECT their own profile
CREATE POLICY "Users can view own profile"
ON user_profiles
FOR SELECT
USING (auth.uid() = id);

-- Policy: Users can UPDATE their own profile
CREATE POLICY "Users can update own profile"
ON user_profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Policy: Users can INSERT their own profile (during signup)
CREATE POLICY "Users can insert own profile"
ON user_profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- ============================================
-- 4. ANALYSIS_REPORTS POLICIES
-- ============================================

-- Policy: Users can SELECT their own reports
CREATE POLICY "Users can view own reports"
ON analysis_reports
FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Users can INSERT their own reports
CREATE POLICY "Users can insert own reports"
ON analysis_reports
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can UPDATE their own reports (optional)
CREATE POLICY "Users can update own reports"
ON analysis_reports
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can DELETE their own reports
CREATE POLICY "Users can delete own reports"
ON analysis_reports
FOR DELETE
USING (auth.uid() = user_id);

-- ============================================
-- 5. VERIFY RLS IS ENABLED
-- ============================================

-- Run this query to verify RLS is enabled and policies are in place
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled",
  (SELECT count(*) 
   FROM pg_policies 
   WHERE tablename = pt.tablename 
   AND schemaname = pt.schemaname) as "Policy Count"
FROM pg_tables pt
WHERE schemaname = 'public' 
  AND tablename IN ('user_profiles', 'analysis_reports')
ORDER BY tablename;

-- Expected output:
-- user_profiles    | true | 3
-- analysis_reports | true | 4

-- ============================================
-- 6. TEST RLS POLICIES (Optional but recommended)
-- ============================================

-- Test that RLS is working correctly
-- This should only return the current user's data
-- SELECT * FROM user_profiles;
-- SELECT * FROM analysis_reports;

-- ============================================
-- 7. ADDITIONAL SECURITY RECOMMENDATIONS
-- ============================================

-- Revoke public access to tables (if needed)
-- REVOKE ALL ON user_profiles FROM anon, authenticated;
-- REVOKE ALL ON analysis_reports FROM anon, authenticated;

-- Grant specific permissions
-- GRANT SELECT, INSERT, UPDATE, DELETE ON user_profiles TO authenticated;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON analysis_reports TO authenticated;

-- ============================================
-- NOTES:
-- ============================================
-- 
-- 1. These policies use auth.uid() which gets the current user's ID
--    from the Supabase JWT token
--
-- 2. Users can ONLY access/modify their own data
--
-- 3. Anonymous (non-authenticated) users have NO access
--
-- 4. If you need to allow admins to see all data, create separate
--    policies checking for admin role
--
-- 5. Always test policies after creation by trying to access
--    another user's data (it should fail)
--
-- ============================================
-- TROUBLESHOOTING:
-- ============================================
--
-- If you get "new row violates row-level security policy" errors:
-- 1. Check that auth.uid() matches the user_id being inserted
-- 2. Ensure the user is properly authenticated
-- 3. Verify the JWT token is being sent correctly
--
-- If queries return no results:
-- 1. Check if RLS is enabled on the table
-- 2. Verify policies exist for the operation (SELECT/INSERT/UPDATE/DELETE)
-- 3. Ensure the policy USING clause matches your query conditions
--
-- ============================================
