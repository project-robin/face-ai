// Shared modules
import { authenticateUser } from '../shared/auth/supabaseAuth.js';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client for serverless environment
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration in environment variables');
}

const supabase = createClient(supabaseUrl || '', supabaseServiceKey || '');

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Authenticate user
    const user = await authenticateUser(req);

    const ANALYSIS_QUOTA = 999999; // DISABLED FOR TESTING - was 2 (enables unlimited analyses)
    const { count, error: countError } = await supabase
      .from('analysis_reports')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);
    
    if (countError) {
      console.error('Quota check error:', countError);
      return res.status(500).json({ 
        error: 'Failed to check quota',
        code: 'QUOTA_CHECK_FAILED'
      });
    }

    res.json({
      current: count,
      limit: ANALYSIS_QUOTA,
      remaining: Math.max(0, ANALYSIS_QUOTA - count),
      quotaExceeded: count >= ANALYSIS_QUOTA
    });
  } catch (error) {
    console.error('Quota status error:', error);
    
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
    
    res.status(500).json({ 
      error: 'Failed to retrieve quota status',
      code: 'QUOTA_STATUS_FAILED'
    });
  }
}

