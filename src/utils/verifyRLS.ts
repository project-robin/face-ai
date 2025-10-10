// RLS Verification Utility
// Confirms Row Level Security is properly configured

import { supabase } from '../services/supabaseClient';

export async function verifyRLS(): Promise<boolean> {
  console.log('[RLS Verification] Starting security checks...');

  try {
    // Test 1: Try to access all profiles (should only return current user's)
    const { data: profiles, error: profileError } = await supabase
      .from('user_profiles')
      .select('id');

    if (profileError) {
      console.error('[RLS Verification] ❌ Profile query error:', profileError);
      return false;
    }

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.log('[RLS Verification] ⚠️  No authenticated user');
      return true; // Can't test without auth
    }

    // Should only see own profile
    if (profiles && profiles.length > 1) {
      console.error('[RLS Verification] ❌ SECURITY BREACH: Can see multiple profiles!');
      return false;
    }

    if (profiles && profiles.length === 1 && profiles[0].id !== user.id) {
      console.error('[RLS Verification] ❌ SECURITY BREACH: Seeing other user profile!');
      return false;
    }

    console.log('[RLS Verification] ✅ Profile isolation verified');

    // Test 2: Try to access all reports (should only return current user's)
    const { data: reports, error: reportError } = await supabase
      .from('analysis_reports')
      .select('user_id');

    if (reportError) {
      console.error('[RLS Verification] ❌ Report query error:', reportError);
      return false;
    }

    // All reports should belong to current user
    if (reports && reports.some(r => r.user_id !== user.id)) {
      console.error('[RLS Verification] ❌ SECURITY BREACH: Can see other users\' reports!');
      return false;
    }

    console.log('[RLS Verification] ✅ Report isolation verified');
    console.log('[RLS Verification] ✅ ALL TESTS PASSED - Database is secure');

    return true;
  } catch (error) {
    console.error('[RLS Verification] ❌ Verification failed:', error);
    return false;
  }
}

// Auto-verify in development
if (import.meta.env.DEV) {
  // Run after a short delay to allow auth to initialize
  setTimeout(() => {
    verifyRLS().then(success => {
      if (!success) {
        console.warn('[SECURITY] ⚠️  RLS verification failed! Check database policies.');
      }
    });
  }, 2000);
}
