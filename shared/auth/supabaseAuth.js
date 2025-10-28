import { createClient } from '@supabase/supabase-js';

/**
 * Shared Supabase Authentication Module
 * Works for both Vercel serverless functions and Express middleware
 */

// Lazy-load Supabase client to ensure env vars are loaded first
let _supabase = null;

export function getSupabaseClient() {
  if (!_supabase) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error('[SUPABASE-AUTH] Missing environment variables:', {
        hasUrl: !!supabaseUrl,
        hasKey: !!supabaseKey
      });
      throw new Error(
        'Missing Supabase credentials. Ensure SUPABASE_URL and SUPABASE_SERVICE_KEY are set in environment variables.'
      );
    }

    _supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    
    console.log('[SUPABASE-AUTH] Client initialized successfully');
  }
  return _supabase;
}

// Export direct client reference (fixes Proxy context issues with RPC calls)
export const supabase = {
  get auth() { return getSupabaseClient().auth; },
  get from() { return getSupabaseClient().from.bind(getSupabaseClient()); },
  get rpc() { return getSupabaseClient().rpc.bind(getSupabaseClient()); },
  get storage() { return getSupabaseClient().storage; },
  get functions() { return getSupabaseClient().functions; },
};

/**
 * Authenticate user from request headers
 * Compatible with both Vercel serverless (req.headers.get) and Express (req.headers)
 * 
 * @param {Object} req - Request object (Vercel or Express)
 * @returns {Promise<Object>} - Authenticated user object
 * @throws {Error} - AUTH_REQUIRED or INVALID_TOKEN
 */
export async function authenticateUser(req) {
  // Handle both Vercel serverless (Headers object) and Express (plain object)
  const authHeader = req.headers?.authorization || 
                     req.headers?.Authorization || 
                     req.headers?.get?.('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const token = authHeader.substring(7); // Remove 'Bearer ' prefix

  // Verify token with Supabase
  const client = getSupabaseClient();
  const { data: { user }, error } = await client.auth.getUser(token);
  
  if (error || !user) {
    throw new Error('INVALID_TOKEN');
  }

  return user;
}

/**
 * Express middleware wrapper for authenticateUser
 * Attaches user to req.user and calls next()
 */
export async function authenticateUserMiddleware(req, res, next) {
  try {
    const user = await authenticateUser(req);
    req.user = user;
    next();
  } catch (error) {
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    if (error.message === 'INVALID_TOKEN') {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }
    
    return res.status(500).json({ 
      error: 'Authentication failed',
      code: 'AUTH_FAILED'
    });
  }
}

