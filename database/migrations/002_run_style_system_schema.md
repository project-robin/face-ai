# Database Migration: Style System Schema

**Migration ID:** 002  
**Date:** November 9, 2025  
**Feature:** Phase 2 - Outfit Feedback System

---

## Overview

This migration creates the database tables and functions needed for the Style Check feature (Phase 2).

## Tables Created

1. **outfit_feedback** - Stores AI feedback for uploaded outfit photos
2. **user_style_profiles** - Accumulates user style preferences over time  
3. **product_recommendations** - Future Phase 4 (shopping assistant)

## How to Run

### Option 1: Supabase Dashboard (Recommended)

1. Open your Supabase project
2. Navigate to SQL Editor
3. Copy the contents of `database/style_system_schema.sql`
4. Paste into the SQL Editor
5. Click "Run"
6. Verify with:
   ```sql
   SELECT tablename FROM pg_tables 
   WHERE schemaname = 'public' 
   AND (tablename LIKE '%style%' OR tablename LIKE '%outfit%');
   ```

Expected tables:
- `outfit_feedback`
- `user_style_profiles`
- `product_recommendations`

### Option 2: Supabase CLI

```bash
supabase db push --file database/style_system_schema.sql
```

## Verification Queries

```sql
-- Check if tables exist
\dt public.outfit_feedback
\dt public.user_style_profiles

-- Check RLS policies
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('outfit_feedback', 'user_style_profiles');

-- Check functions
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%style%';
```

Expected functions:
- `update_style_profile_from_feedback()`
- `get_user_style_context(UUID)`

## Rollback (if needed)

```sql
DROP TABLE IF EXISTS public.product_recommendations CASCADE;
DROP TABLE IF EXISTS public.user_style_profiles CASCADE;
DROP TABLE IF EXISTS public.outfit_feedback CASCADE;
DROP FUNCTION IF EXISTS public.update_style_profile_from_feedback() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_style_context(UUID) CASCADE;
```

## Notes

- Migration is **idempotent** (safe to run multiple times)
- Uses `IF NOT EXISTS` clauses
- RLS policies automatically created
- Backward compatible (no breaking changes to existing tables)
- The `analysis_reports` table gets a new column: `style_recommendations JSONB`

## Dependencies

- Requires `user_profiles` table to exist (should already exist from initial setup)
- Requires Supabase auth to be configured

## Post-Migration

After running this migration:
1. Test the Style Check page at `/style-check`
2. Upload a test image
3. Verify feedback saves to `outfit_feedback` table
4. Check that `user_style_profiles` gets created after first rating

## Troubleshooting

**Error: relation "user_profiles" does not exist**
- Run the initial setup-database.sql first

**Error: permission denied for table**
- Make sure you're running as service role in SQL Editor
- Or grant permissions: `GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;`

**RLS policies blocking access**
- Verify user is authenticated
- Check `auth.uid()` matches `user_id` in policies
