import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { authService, profileService } from '../services/supabaseClient';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: any | null;
  loading: boolean;
  sessionEstablishing: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionEstablishing, setSessionEstablishing] = useState(false);

  useEffect(() => {
    let mounted = true;
    
    const initAuth = async () => {
      try {
        // Check if this is an OAuth callback URL
        const isOAuthCallback = window.location.pathname === '/auth/callback' &&
          (window.location.search.includes('code=') || window.location.hash.includes('access_token'));
        
        if (isOAuthCallback) {
          setSessionEstablishing(true);
          console.log('[Auth] OAuth callback detected, establishing session...');
        }
        
        // Race between session check and timeout (10 seconds for OAuth, allows more time)
        const sessionPromise = authService.getSession();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Auth timeout')), 10000)
        );
        
        const { data } = await Promise.race([sessionPromise, timeoutPromise]) as any;
        
        if (!mounted) return;
        
        setSession(data.session);
        setUser(data.session?.user ?? null);
        
        if (data.session?.user) {
          await loadProfile(data.session.user.id);
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    initAuth();

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, session) => {
        console.log('[Auth] State changed:', event, session?.user?.email || 'no user');
        
        if (event === 'SIGNED_IN') {
          setSessionEstablishing(false);
          console.log('[Auth] Session established successfully');
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      // Add 5 second timeout for profile loading
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Profile load timeout')), 5000)
      );
      
      const profilePromise = profileService.getProfile(userId);
      
      const { data, error } = await Promise.race([
        profilePromise,
        timeoutPromise
      ]) as any;
      
      if (!error && data) {
        setProfile(data);
      } else if (error && error.code === 'PGRST116') {
        // Profile doesn't exist, create it
        const user = await authService.getCurrentUser();
        if (user.user) {
          const { data: newProfile } = await profileService.createProfile(
            userId,
            user.user.email || '',
            user.user.user_metadata?.full_name
          );
          setProfile(newProfile);
        }
      }
    } catch (error) {
      // Silent fail - profile load errors are non-critical
      console.debug('Profile load error:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await authService.signUp(email, password, fullName);
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await authService.signIn(email, password);
    return { error };
  };

  const signInWithGoogle = async (redirectPath?: string) => {
    try {
      const { data, error } = await authService.signInWithGoogle(redirectPath);
      if (error) {
        return { error };
      }

      if (data?.url) {
        window.location.assign(data.url);
      }

      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const signOut = async () => {
    await authService.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const value = {
    user,
    session,
    profile,
    loading,
    sessionEstablishing,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
