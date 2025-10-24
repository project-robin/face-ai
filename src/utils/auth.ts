import { Session } from '@supabase/supabase-js';

/**
 * Get authentication token from Supabase session
 * @param session - Supabase session object
 * @returns Access token or null if session is invalid
 */
export function getAuthToken(session: Session | null): string | null {
  if (!session) return null;
  return session.access_token;
}

/**
 * Create authorization headers for API requests
 * @param session - Supabase session object
 * @returns Headers object with Authorization header
 */
export function createAuthHeaders(session: Session | null): HeadersInit {
  const token = getAuthToken(session);
  if (!token) {
    return {};
  }
  return {
    'Authorization': `Bearer ${token}`
  };
}
