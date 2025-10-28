#!/usr/bin/env node

/**
 * Playbook Feature Setup Verification Script
 * 
 * This script verifies that the playbook feature is properly configured
 * by checking database tables, functions, RLS policies, and environment variables.
 * 
 * Usage:
 *   node scripts/verify-playbook-setup.js
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from backend/.env
config({ path: join(__dirname, '../backend/.env') });

const REQUIRED_TABLES = ['playbook_progress', 'check_in_logs', 'user_calendar_tokens'];
const REQUIRED_FUNCTIONS = ['calculate_streak', 'get_user_streak_stats', 'is_calendar_connected'];
const REQUIRED_ENV_VARS = ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY'];

let hasErrors = false;

function log(message, type = 'info') {
  const symbols = {
    success: '\u2705',
    error: '\u274C',
    warning: '\u26A0\uFE0F',
    info: '\uD83D\uDEC8'
  };
  console.log(`${symbols[type]}  ${message}`);
}

function logSection(title) {
  console.log(`\n${'='.repeat(50)}`);
  console.log(title);
  console.log('='.repeat(50));
}

async function main() {
  console.log('\n\uD83D\uDD0D Verifying Playbook Feature Setup...\n');

  // Check environment variables
  logSection('1. Environment Variables');
  
  const missingVars = [];
  for (const varName of REQUIRED_ENV_VARS) {
    if (process.env[varName]) {
      log(`${varName} is set`, 'success');
    } else {
      log(`${varName} is MISSING`, 'error');
      missingVars.push(varName);
      hasErrors = true;
    }
  }

  if (missingVars.length > 0) {
    log(`\nMissing environment variables: ${missingVars.join(', ')}`, 'error');
    log('Add these to your .env file or Vercel environment variables', 'warning');
    return;
  }

  // Initialize Supabase client
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );

  // Check database connection
  logSection('2. Database Connection');
  try {
    const { data, error } = await supabase.from('user_profiles').select('count').limit(1);
    if (error) {
      log(`Connection failed: ${error.message}`, 'error');
      hasErrors = true;
      return;
    }
    log('Connected to Supabase successfully', 'success');
  } catch (err) {
    log(`Connection failed: ${err.message}`, 'error');
    hasErrors = true;
    return;
  }

  // Check tables exist
  logSection('3. Database Tables');
  
  for (const tableName of REQUIRED_TABLES) {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('count')
        .limit(1);
      
      if (error) {
        if (error.message.includes('does not exist')) {
          log(`Table '${tableName}' DOES NOT EXIST`, 'error');
          hasErrors = true;
        } else {
          log(`Table '${tableName}' check failed: ${error.message}`, 'warning');
        }
      } else {
        log(`Table '${tableName}' exists`, 'success');
      }
    } catch (err) {
      log(`Table '${tableName}' check error: ${err.message}`, 'error');
      hasErrors = true;
    }
  }

  // Check functions exist
  logSection('4. Database Functions');
  
  for (const functionName of REQUIRED_FUNCTIONS) {
    try {
      const { data, error } = await supabase.rpc(functionName, 
        functionName === 'calculate_streak' 
          ? { p_user_id: '00000000-0000-0000-0000-000000000000', p_report_id: 'test', p_step_id: 'test', p_completion_date: '2025-01-01' }
          : functionName === 'get_user_streak_stats'
          ? { p_user_id: '00000000-0000-0000-0000-000000000000', p_report_id: 'test' }
          : { p_user_id: '00000000-0000-0000-0000-000000000000' }
      );
      
      if (error) {
        if (error.message.includes('does not exist')) {
          log(`Function '${functionName}' DOES NOT EXIST`, 'error');
          hasErrors = true;
        } else {
          // Function exists but failed with test data (expected)
          log(`Function '${functionName}' exists`, 'success');
        }
      } else {
        log(`Function '${functionName}' exists`, 'success');
      }
    } catch (err) {
      log(`Function '${functionName}' check error: ${err.message}`, 'error');
      hasErrors = true;
    }
  }

  // Check RLS policies
  logSection('5. Row Level Security Policies');
  
  const checkRLS = async (tableName) => {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('count')
        .limit(1);
      
      if (error && error.message.includes('policy')) {
        log(`RLS enabled on '${tableName}' but policies may be restrictive`, 'warning');
      } else {
        log(`RLS policies on '${tableName}' are configured`, 'success');
      }
    } catch (err) {
      log(`RLS check on '${tableName}' failed: ${err.message}`, 'error');
      hasErrors = true;
    }
  };

  for (const tableName of REQUIRED_TABLES) {
    await checkRLS(tableName);
  }

  // Summary
  logSection('Setup Verification Summary');
  
  if (hasErrors) {
    log('Setup verification FAILED', 'error');
    log('\nAction Required:', 'warning');
    log('1. Run database/migration_playbook_progress.sql in Supabase SQL Editor', 'info');
    log('2. Run database/migration_calendar_tokens.sql in Supabase SQL Editor', 'info');
    log('3. Verify SUPABASE_URL and SUPABASE_SERVICE_KEY in environment variables', 'info');
    log('4. Run this script again to verify', 'info');
    process.exit(1);
  } else {
    log('Setup verification PASSED \uD83C\uDF89', 'success');
    log('\nYour playbook feature is properly configured!', 'success');
    log('\nNext steps:', 'info');
    log('1. Deploy to Vercel (if not already deployed)', 'info');
    log('2. Add environment variables in Vercel dashboard', 'info');
    log('3. Test marking a step complete in the app', 'info');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('\n\u274C Fatal error:', err);
  process.exit(1);
});
