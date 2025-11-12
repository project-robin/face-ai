import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate required environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '❌ CRITICAL: Missing Supabase configuration. ' +
    'Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your .env file. ' +
    'Copy .env.example to .env and fill in your values.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storageKey: 'face-ai-auth',
    storage: window.localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// Authentication helper functions
export const authService = {
  // Sign up a new user
  signUp: async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    return { data, error };
  },

  // Sign in existing user
  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  // Begin Google OAuth flow
  signInWithGoogle: async (redirectPath?: string) => {
    const redirectTo = redirectPath
      ? `${window.location.origin}${redirectPath}`
      : `${window.location.origin}/auth/callback`;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'openid email profile https://www.googleapis.com/auth/userinfo.profile',
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    return { data, error };
  },

  // Complete OAuth callback
  // Note: With detectSessionInUrl: true, Supabase automatically handles OAuth callbacks
  // This function is kept for backward compatibility and error checking
  handleOAuthCallback: async () => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      
      // Check for errors in URL
      const errorDescription = searchParams.get('error_description') || 
                               searchParams.get('error') ||
                               hashParams.get('error_description') ||
                               hashParams.get('error');
      
      if (errorDescription) {
        return { data: null, error: new Error(errorDescription) };
      }

      // Supabase automatically handles the code exchange with detectSessionInUrl: true
      // Just return the current session
      const { data, error } = await supabase.auth.getSession();
      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Sign out current user
  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  // Get current session
  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    return { data, error };
  },

  // Get current user
  getCurrentUser: async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    return { user, error };
  },

  // Listen to auth state changes
  onAuthStateChange: (callback: (event: string, session: any) => void) => {
    return supabase.auth.onAuthStateChange(callback);
  },
};

// User profile functions
export const profileService = {
  // Get user profile
  getProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    return { data, error };
  },

  // Update user profile
  updateProfile: async (userId: string, updates: { full_name?: string; avatar_url?: string }) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ ...updates })
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Update user demographics (for onboarding)
  updateDemographics: async (
    userId: string,
    demographics: {
      age?: number | null;
      date_of_birth?: string | null;
      gender?: string | null;
      ethnicity?: string | null;
      skin_type?: string | null;
      lifestyle_factors?: string | null;
      health_goals?: string | null;
      onboarding_completed?: boolean;
    }
  ) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ ...demographics })
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Update user profile with analysis data
  updateAnalysisData: async (
    userId: string,
    analysisData: {
      face_shape?: string;
      skin_tone?: string;
      skin_undertone?: string;
    }
  ) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ ...analysisData })
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Check if user completed onboarding
  hasCompletedOnboarding: async (userId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('onboarding_completed')
      .eq('id', userId)
      .single();
    return !error && data?.onboarding_completed === true;
  },

  // Create user profile (if doesn't exist)
  createProfile: async (userId: string, email: string, fullName?: string) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .insert([{ id: userId, email, full_name: fullName }])
      .select()
      .single();
    return { data, error };
  },
};

// Analysis reports functions
export const reportsService = {
  // Save analysis report
  saveReport: async (
    userId: string,
    reportData: {
      image_url?: string;
      overall_score: number;
      percentile?: number;
      attractiveness_score?: number;
      facial_harmony?: number;
      skin_quality?: number;
      analysis_data: any;
      playbook_data?: any;
      face_shape?: string;
      face_shape_confidence?: number;
      face_shape_measurements?: any;
      face_shape_landmarks?: any;
    }
  ) => {
    const { data, error } = await supabase
      .from('analysis_reports')
      .insert([{ user_id: userId, ...reportData }])
      .select()
      .single();
    return { data, error };
  },

  // Update existing report with face shape and other data
  updateReport: async (
    reportId: string,
    userId: string,
    updateData: {
      overall_score?: number;
      percentile?: number;
      attractiveness_score?: number;
      facial_harmony?: number;
      skin_quality?: number;
      analysis_data?: any;
      playbook_data?: any;
      face_shape?: string;
      face_shape_confidence?: number;
      face_shape_measurements?: any;
      face_shape_landmarks?: any;
    }
  ) => {
    const { data, error } = await supabase
      .from('analysis_reports')
      .update(updateData)
      .eq('id', reportId)
      .eq('user_id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Get user's reports
  getUserReports: async (userId: string, limit = 10) => {
    const { data, error } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    return { data, error };
  },

  // Get latest report
  getLatestReport: async (userId: string) => {
    const { data, error } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    return { data, error };
  },

  // Get specific report (with ownership verification)
  getReport: async (reportId: string, userId: string) => {
    const { data, error } = await supabase
      .from('analysis_reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', userId) // ✅ CRITICAL: Verify user owns this report
      .single();
    return { data, error };
  },

  // Delete report
  deleteReport: async (reportId: string) => {
    const { error } = await supabase
      .from('analysis_reports')
      .delete()
      .eq('id', reportId);
    return { error };
  },

  // Get transformations for a report
  getTransformationsByReportId: async (reportId: string) => {
    const { data, error } = await supabase
      .from('transformation_images')
      .select('*')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Get latest transformation for a report
  getLatestTransformationByReportId: async (reportId: string) => {
    const { data, error } = await supabase
      .from('transformation_images')
      .select('*')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    return { data, error };
  },
};

export default supabase;
