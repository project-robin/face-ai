import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';

export default async function handler(req, res) {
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
    const user = await authenticateUser(req);
    const { reportId } = req.query;

    if (!reportId) {
      return res.status(400).json({ error: 'Missing reportId parameter' });
    }

    // Get all progress for this report
    const { data: progressData, error: progressError } = await supabase
      .from('playbook_progress')
      .select('*')
      .eq('user_id', user.id)
      .eq('report_id', reportId)
      .order('updated_at', { ascending: false });

    if (progressError) {
      console.error('[GET-PROGRESS] Query error:', progressError);
      throw new Error('Failed to fetch progress');
    }

    // Get overall stats
    const { data: statsData, error: statsError } = await supabase
      .rpc('get_user_streak_stats', {
        p_user_id: user.id,
        p_report_id: reportId
      });

    const stats = statsData?.[0] || {
      total_completed: 0,
      current_best_streak: 0,
      last_activity_date: null
    };

    res.json({
      success: true,
      progress: progressData || [],
      stats: {
        totalCompleted: stats.total_completed,
        bestStreak: stats.current_best_streak,
        lastActivity: stats.last_activity_date
      }
    });

  } catch (error) {
    console.error('[GET-PROGRESS] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch progress',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}
