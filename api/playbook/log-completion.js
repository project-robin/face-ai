import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';
import { uploadToSupabaseStorage } from '../../shared/utils/storageHelper.js';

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
    console.log('[LOG-COMPLETION] Request received');
    
    const user = await authenticateUser(req);
    console.log('[LOG-COMPLETION] User authenticated:', user.id);
    
    const { reportId, stepId, phaseId, notes, photoBase64 } = req.body;

    if (!reportId || !stepId || !phaseId) {
      console.error('[LOG-COMPLETION] Missing required fields:', { reportId, stepId, phaseId });
      return res.status(400).json({ 
        error: 'Missing required fields: reportId, stepId, phaseId',
        code: 'MISSING_FIELDS'
      });
    }

    console.log('[LOG-COMPLETION] Processing completion:', { reportId, stepId, phaseId, userId: user.id });

    const completionDate = new Date().toISOString().split('T')[0];

    // Upload photo if provided
    let photoUrl = null;
    if (photoBase64) {
      try {
        const fileName = `${user.id}/check-ins/${Date.now()}.jpg`;
        const uploadResult = await uploadToSupabaseStorage(
          'user-photos',
          fileName,
          photoBase64,
          'image/jpeg'
        );
        
        if (uploadResult.success) {
          photoUrl = uploadResult.publicUrl;
        }
      } catch (uploadError) {
        console.error('[LOG-COMPLETION] Photo upload failed:', uploadError);
      }
    }

    // Calculate streak
    console.log('[LOG-COMPLETION] Calling calculate_streak function');
    let current_streak = 1;
    let best_streak = 1;
    
    try {
      const { data: streakData, error: streakError } = await supabase.rpc('calculate_streak', {
        p_user_id: user.id,
        p_report_id: reportId,
        p_step_id: stepId,
        p_completion_date: completionDate
      });

      if (streakError) {
        console.error('[LOG-COMPLETION] Streak calculation error:', streakError);
        
        // Check if function doesn't exist
        if (streakError.message && streakError.message.includes('function') && streakError.message.includes('does not exist')) {
          console.error('[LOG-COMPLETION] Database function calculate_streak does not exist. Please run migration_playbook_progress.sql');
          return res.status(500).json({
            error: 'Database not properly configured. The calculate_streak function is missing. Please contact support.',
            code: 'DB_FUNCTION_MISSING',
            details: 'Run database/migration_playbook_progress.sql in Supabase'
          });
        }
        
        // For other errors, use default values and continue
        console.warn('[LOG-COMPLETION] Using default streak values due to error');
      } else if (streakData && streakData.length > 0) {
        current_streak = streakData[0].current_streak || 1;
        best_streak = streakData[0].best_streak || 1;
        console.log('[LOG-COMPLETION] Streak calculated:', { current_streak, best_streak });
      }
    } catch (rpcError) {
      console.error('[LOG-COMPLETION] RPC call failed:', rpcError);
      // Continue with default values - don't fail the whole operation
      console.warn('[LOG-COMPLETION] Continuing with default streak values');
    }

    // Upsert progress
    console.log('[LOG-COMPLETION] Upserting progress to database');
    const { data: progress, error: progressError } = await supabase
      .from('playbook_progress')
      .upsert({
        user_id: user.id,
        report_id: reportId,
        step_id: stepId,
        phase_id: phaseId,
        completed: true,
        completed_at: new Date().toISOString(),
        last_completed_date: completionDate,
        current_streak_days: current_streak,
        best_streak_days: best_streak,
        notes: notes || null,
        attached_photo_url: photoUrl,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,report_id,step_id'
      })
      .select()
      .single();

    if (progressError) {
      console.error('[LOG-COMPLETION] Progress upsert error:', progressError);
      
      // Check if table doesn't exist
      if (progressError.message && progressError.message.includes('relation') && progressError.message.includes('does not exist')) {
        console.error('[LOG-COMPLETION] Table playbook_progress does not exist. Please run migration_playbook_progress.sql');
        return res.status(500).json({
          error: 'Database not properly configured. The playbook_progress table is missing. Please contact support.',
          code: 'DB_TABLE_MISSING',
          details: 'Run database/migration_playbook_progress.sql in Supabase'
        });
      }
      
      // Check for RLS policy errors
      if (progressError.message && progressError.message.includes('policy')) {
        console.error('[LOG-COMPLETION] RLS policy violation');
        return res.status(403).json({
          error: 'Permission denied. Unable to save progress.',
          code: 'RLS_POLICY_VIOLATION',
          details: 'Check RLS policies on playbook_progress table'
        });
      }
      
      throw new Error(`Failed to save progress: ${progressError.message}`);
    }
    
    console.log('[LOG-COMPLETION] Progress saved successfully:', progress.id);

    // Validate streak values
    if (!Number.isInteger(current_streak) || !Number.isInteger(best_streak)) {
      console.warn('[LOG-COMPLETION] Invalid streak values detected:', { current_streak, best_streak });
      current_streak = Math.max(1, parseInt(current_streak) || 1);
      best_streak = Math.max(1, parseInt(best_streak) || 1);
    }

    console.log('[LOG-COMPLETION] Step completed:', {
      userId: user.id,
      stepId,
      currentStreak: current_streak,
      bestStreak: best_streak
    });

    res.json({
      success: true,
      progress: {
        completed: true,
        completedAt: progress.completed_at,
        currentStreak: current_streak,
        bestStreak: best_streak,
        photoUrl
      }
    });

  } catch (error) {
    console.error('[LOG-COMPLETION] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ 
        error: 'Authentication required. Please sign in.',
        code: 'AUTH_REQUIRED'
      });
    }
    
    if (error.message === 'INVALID_TOKEN') {
      return res.status(401).json({ 
        error: 'Your session has expired. Please refresh the page and sign in again.',
        code: 'INVALID_TOKEN'
      });
    }
    
    // Return detailed error for debugging
    res.status(500).json({ 
      error: error.message || 'Failed to log completion. Please try again.',
      code: 'COMPLETION_FAILED',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}
