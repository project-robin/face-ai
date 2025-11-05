/**
 * Run Face Shape Migration
 * Adds face_shape columns to analysis_reports table
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from backend
config({ path: join(__dirname, '..', 'backend', '.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials!');
  console.error('Please ensure SUPABASE_URL and SUPABASE_SERVICE_KEY are set in backend/.env');
  process.exit(1);
}

console.log('🔧 Initializing Supabase client...');
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  try {
    console.log('\n📊 Running face_shape columns migration...\n');

    // Read the migration SQL file
    const migrationPath = join(__dirname, '..', 'database', 'migration_add_face_shape_columns.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    console.log('Migration SQL:');
    console.log('─'.repeat(50));
    console.log(migrationSQL);
    console.log('─'.repeat(50));

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`\n📝 Found ${statements.length} SQL statements to execute\n`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);
      console.log(`   ${statement.substring(0, 60)}...`);

      const { data, error } = await supabase.rpc('exec_sql', {
        sql: statement
      });

      if (error) {
        // If the RPC function doesn't exist, try direct SQL execution
        console.warn(`   ⚠️  RPC method not available, trying alternative...`);
        
        // Try using Supabase's REST API directly
        const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`
          },
          body: JSON.stringify({ sql: statement })
        });

        if (!response.ok) {
          console.error(`   ❌ Failed to execute statement ${i + 1}`);
          console.error(`   Error: ${error?.message || 'Unknown error'}`);
          
          // Check if it's just because columns already exist
          if (error?.message?.includes('already exists') || error?.message?.includes('duplicate column')) {
            console.log(`   ✅ Column already exists - skipping`);
            continue;
          }
          
          throw error;
        }
      }

      console.log(`   ✅ Statement ${i + 1} executed successfully\n`);
    }

    console.log('\n✨ Migration completed successfully!\n');

    // Verify the columns were added
    console.log('🔍 Verifying columns were added...\n');

    const { data: columns, error: verifyError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type')
      .eq('table_name', 'analysis_reports')
      .like('column_name', 'face_shape%');

    if (verifyError) {
      console.warn('⚠️  Could not verify columns (this is OK if migration succeeded)');
    } else if (columns && columns.length > 0) {
      console.log('✅ Columns found:');
      columns.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
    }

    console.log('\n✅ Migration complete! You can now run the application.\n');

  } catch (error) {
    console.error('\n❌ Migration failed!\n');
    console.error('Error:', error.message);
    console.error('\nPlease run the migration manually via Supabase Dashboard:');
    console.log('1. Go to https://app.supabase.com/project/fuwcmmneoojvjdluuabm/sql');
    console.log('2. Copy the contents of database/migration_add_face_shape_columns.sql');
    console.log('3. Paste and click "Run"');
    process.exit(1);
  }
}

// Run the migration
runMigration();
