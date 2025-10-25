/**
 * Direct SQL migration runner using Supabase REST API
 */

import fetch from 'node-fetch';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', 'backend', '.env');
dotenv.config({ path: envPath });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

async function runSQL(sql) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': supabaseServiceKey,
      'Authorization': `Bearer ${supabaseServiceKey}`,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify({ query: sql })
  });

  return response;
}

async function runMigration() {
  console.log('🔄 Running demographic fields migration...\n');

  // The migration SQL
  const migrationSQL = `
    -- Add demographic fields to user_profiles table
    DO $$ 
    BEGIN
      -- Add age column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='age') THEN
        ALTER TABLE public.user_profiles ADD COLUMN age INTEGER;
      END IF;
      
      -- Add date_of_birth column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='date_of_birth') THEN
        ALTER TABLE public.user_profiles ADD COLUMN date_of_birth DATE;
      END IF;
      
      -- Add gender column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='gender') THEN
        ALTER TABLE public.user_profiles ADD COLUMN gender TEXT;
      END IF;
      
      -- Add ethnicity column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='ethnicity') THEN
        ALTER TABLE public.user_profiles ADD COLUMN ethnicity TEXT;
      END IF;
      
      -- Add skin_type column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='skin_type') THEN
        ALTER TABLE public.user_profiles ADD COLUMN skin_type TEXT;
      END IF;
      
      -- Add lifestyle_factors column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='lifestyle_factors') THEN
        ALTER TABLE public.user_profiles ADD COLUMN lifestyle_factors TEXT;
      END IF;
      
      -- Add health_goals column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='health_goals') THEN
        ALTER TABLE public.user_profiles ADD COLUMN health_goals TEXT;
      END IF;
      
      -- Add onboarding_completed column
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='onboarding_completed') THEN
        ALTER TABLE public.user_profiles ADD COLUMN onboarding_completed BOOLEAN DEFAULT FALSE;
      END IF;
    END $$;

    -- Add age constraint
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'age_range') THEN
        ALTER TABLE public.user_profiles ADD CONSTRAINT age_range CHECK (age IS NULL OR (age >= 13 AND age <= 120));
      END IF;
    END $$;

    -- Create index
    CREATE INDEX IF NOT EXISTS idx_user_profiles_onboarding_completed ON public.user_profiles(onboarding_completed);
  `;

  try {
    // Try direct SQL execution via PostgREST
    console.log('📝 Attempting migration via Supabase API...');
    
    // Use psql-style connection
    const { Client } = await import('pg');
    
    // Parse Supabase URL to get database connection details
    const dbUrl = supabaseUrl.replace('https://', '');
    const projectRef = dbUrl.split('.')[0];
    
    // Supabase connection string format
    const connectionString = `postgresql://postgres:${process.env.SUPABASE_DB_PASSWORD || '[password]'}@db.${projectRef}.supabase.co:5432/postgres`;
    
    console.log('⚠️  Direct database connection requires database password');
    console.log('💡 Alternative: Run migration manually in Supabase Dashboard\n');
    
    console.log('📋 Copy this SQL and run in Supabase SQL Editor:\n');
    console.log('=' .repeat(60));
    console.log(migrationSQL);
    console.log('=' .repeat(60));
    
    console.log('\n📍 Steps:');
    console.log('   1. Go to: https://supabase.com/dashboard');
    console.log('   2. Select your project');
    console.log('   3. Click "SQL Editor" → "New query"');
    console.log('   4. Paste the SQL above');
    console.log('   5. Click "Run"\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

runMigration();
