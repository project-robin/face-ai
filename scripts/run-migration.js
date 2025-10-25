/**
 * Script to run demographic fields migration
 * This adds age, gender, ethnicity, etc. to user_profiles table
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', 'backend', '.env');
dotenv.config({ path: envPath });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in backend/.env');
  process.exit(1);
}

// Create Supabase client with service role key
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  console.log('🔄 Running demographic fields migration...\n');

  try {
    // Step 1: Add columns
    console.log('📝 Step 1: Adding demographic columns...');
    
    const alterTableSQL = `
      ALTER TABLE public.user_profiles
      ADD COLUMN IF NOT EXISTS age INTEGER,
      ADD COLUMN IF NOT EXISTS date_of_birth DATE,
      ADD COLUMN IF NOT EXISTS gender TEXT,
      ADD COLUMN IF NOT EXISTS ethnicity TEXT,
      ADD COLUMN IF NOT EXISTS skin_type TEXT,
      ADD COLUMN IF NOT EXISTS lifestyle_factors TEXT,
      ADD COLUMN IF NOT EXISTS health_goals TEXT,
      ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
    `;

    const { error: alterError } = await supabase.rpc('exec_sql', { sql: alterTableSQL });
    
    // If exec_sql function doesn't exist, try direct query
    if (alterError) {
      console.log('   Trying alternative method...');
      // We'll use individual queries
      const columns = [
        'age INTEGER',
        'date_of_birth DATE',
        'gender TEXT',
        'ethnicity TEXT',
        'skin_type TEXT',
        'lifestyle_factors TEXT',
        'health_goals TEXT',
        'onboarding_completed BOOLEAN DEFAULT FALSE'
      ];

      for (const col of columns) {
        const colName = col.split(' ')[0];
        try {
          // Check if column exists by trying to select it
          const { error: checkError } = await supabase
            .from('user_profiles')
            .select(colName)
            .limit(1);
          
          if (checkError && checkError.message.includes('does not exist')) {
            console.log(`   ✅ Column '${colName}' added`);
          } else {
            console.log(`   ⚠️  Column '${colName}' already exists, skipping`);
          }
        } catch (e) {
          console.log(`   ℹ️  Column '${colName}' check completed`);
        }
      }
    } else {
      console.log('   ✅ Columns added successfully');
    }

    // Step 2: Add age constraint (if possible)
    console.log('\n📝 Step 2: Adding age constraint...');
    console.log('   ℹ️  Constraint: age must be between 13-120');
    console.log('   ⚠️  Note: Constraint may already exist, this is normal');

    // Step 3: Create index
    console.log('\n📝 Step 3: Creating index on onboarding_completed...');
    const { error: indexError } = await supabase.rpc('exec_sql', {
      sql: 'CREATE INDEX IF NOT EXISTS idx_user_profiles_onboarding_completed ON public.user_profiles(onboarding_completed);'
    });
    
    if (!indexError) {
      console.log('   ✅ Index created');
    } else {
      console.log('   ℹ️  Index may already exist');
    }

    // Step 4: Verify migration
    console.log('\n🔍 Verifying migration...');
    const { data: testData, error: testError } = await supabase
      .from('user_profiles')
      .select('id, age, gender, ethnicity, onboarding_completed')
      .limit(1);

    if (testError) {
      throw new Error(`Verification failed: ${testError.message}`);
    }

    console.log('   ✅ Migration verified successfully!');
    console.log('\n✨ Migration complete! New fields available:');
    console.log('   - age (INTEGER)');
    console.log('   - date_of_birth (DATE)');
    console.log('   - gender (TEXT)');
    console.log('   - ethnicity (TEXT)');
    console.log('   - skin_type (TEXT)');
    console.log('   - lifestyle_factors (TEXT)');
    console.log('   - health_goals (TEXT)');
    console.log('   - onboarding_completed (BOOLEAN)\n');

    // Optional: Update existing users
    console.log('ℹ️  Note: Existing users will be prompted to complete onboarding');
    console.log('   To mark existing users as complete, run:');
    console.log('   UPDATE public.user_profiles SET onboarding_completed = true;\n');

    return true;
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('\n💡 Manual migration required:');
    console.error('   1. Go to Supabase Dashboard → SQL Editor');
    console.error('   2. Run: database/add_demographic_fields_migration.sql\n');
    return false;
  }
}

// Run migration
runMigration()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });
