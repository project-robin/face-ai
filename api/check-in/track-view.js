import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';

/**
 * Track when user opens the check-in page (even if they don't submit)
 * This helps us measure engagement from calendar links
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateUser(req);
    const { reportId, weekNumber, engagementSource } = req.body;

    if (!reportId) {
      return res.status(400).json({ error: 'Missing required field: reportId' });
    }

    // Check if already logged view today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingView } = await supabase
      .from('check_in_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('report_id', reportId)
      .eq('check_in_type', 'weekly')
      .eq('check_in_date', today)
      .maybeSingle();

    if (existingView) {
      // Already tracked today, don't duplicate
      return res.json({ 
        success: true, 
        message: 'View already tracked today',
        alreadyTracked: true 
      });
    }

    // Insert view-only log (completed_form = false)
    const { data: viewData, error: viewError } = await supabase
      .from('check_in_logs')
      .insert({
        user_id: user.id,
        report_id: reportId,
        check_in_type: 'weekly',
        check_in_date: today,
        engagement_source: engagementSource || 'calendar_link',
        viewed_at: new Date().toISOString(),
        completed_form: false,
        week_number: weekNumber || null
      })
      .select()
      .single();

    if (viewError) {
      console.error('[CHECKIN-VIEW] Insert error:', viewError);
      return res.status(500).json({ 
        error: 'Failed to track view',
        details: viewError.message 
      });
    }

    console.log('[CHECKIN-VIEW] View tracked:', {
      userId: user.id,
      reportId,
      viewId: viewData.id,
      source: engagementSource
    });

    res.json({
      success: true,
      viewId: viewData.id,
      message: 'Check-in view tracked'
    });

  } catch (error) {
    console.error('[CHECKIN-VIEW] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    res.status(500).json({ 
      error: 'Failed to track view',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}
