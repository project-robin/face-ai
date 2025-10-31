import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';

const ACTION_HANDLERS = {
  'submit-weekly': handleSubmitWeekly,
  'track-view': handleTrackView,
};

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
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { action } = req.query;
  const handlerFn = ACTION_HANDLERS[action];

  if (!handlerFn) {
    res.status(404).json({ error: 'Resource not found' });
    return;
  }

  try {
    await handlerFn(req, res);
  } catch (error) {
    console.error('[CHECK-IN] Unhandled error:', error);
    res.status(500).json({
      error: 'Unexpected server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

async function handleSubmitWeekly(req, res) {
  try {
    const user = await authenticateUser(req);
    const { reportId, weekNumber, completionStatus, notes, photoBase64, moodRating, engagementSource } = req.body;

    if (!reportId) {
      res.status(400).json({ error: 'Missing required field: reportId' });
      return;
    }

    console.log('[WEEKLY-CHECKIN] Submission received:', {
      userId: user.id,
      reportId,
      weekNumber,
      completionStatus,
    });

    let photoUrl = null;
    if (photoBase64) {
      try {
        const base64Data = photoBase64.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const fileName = `${user.id}/${Date.now()}-checkin.jpg`;
        const filePath = `check-in-photos/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('analysis-photos')
          .upload(filePath, buffer, {
            contentType: 'image/jpeg',
            upsert: false,
          });

        if (uploadError) {
          console.error('[WEEKLY-CHECKIN] Photo upload error:', uploadError);
        } else if (uploadData?.path) {
          const { data: { publicUrl } } = supabase.storage.from('analysis-photos').getPublicUrl(filePath);
          photoUrl = publicUrl;
        }
      } catch (photoError) {
        console.error('[WEEKLY-CHECKIN] Photo processing error:', photoError);
      }
    }

    const today = new Date().toISOString().split('T')[0];
    const { data: checkInData, error: checkInError } = await supabase
      .from('check_in_logs')
      .upsert(
        {
          user_id: user.id,
          report_id: reportId,
          check_in_type: 'weekly',
          check_in_date: today,
          photo_url: photoUrl,
          notes: notes || null,
          mood_rating: moodRating || null,
          engagement_source: engagementSource || 'calendar_link',
          viewed_at: new Date().toISOString(),
          completed_form: true,
          week_number: weekNumber || null,
        },
        {
          onConflict: 'user_id, report_id, check_in_type, check_in_date',
          ignoreDuplicates: false,
        }
      )
      .select()
      .single();

    if (checkInError) {
      console.error('[WEEKLY-CHECKIN] Insert error:', checkInError);
      res.status(500).json({
        error: 'Failed to save check-in',
        details: checkInError.message,
      });
      return;
    }

    const { error: statsError } = await supabase.rpc('update_user_weekly_stats', {
      p_user_id: user.id,
      p_report_id: reportId,
    });

    if (statsError) {
      console.error('[WEEKLY-CHECKIN] Stats update error:', statsError);
    }

    const { data: streakData, error: streakError } = await supabase.rpc('calculate_weekly_streak', {
      p_user_id: user.id,
      p_report_id: reportId,
    });

    if (streakError) {
      console.error('[WEEKLY-CHECKIN] Streak calculation error:', streakError);
    }

    const streak = streakData?.[0] || { current_streak: 0, best_streak: 0, total_check_ins: 0 };

    console.log('[WEEKLY-CHECKIN] Check-in saved successfully:', {
      userId: user.id,
      checkInId: checkInData.id,
      currentStreak: streak.current_streak,
      photoUploaded: !!photoUrl,
    });

    res.json({
      success: true,
      checkIn: checkInData,
      streak: {
        current: streak.current_streak,
        best: streak.best_streak,
        total: streak.total_check_ins,
      },
      message: `Check-in logged! 🔥 ${streak.current_streak} week streak`,
    });
  } catch (error) {
    console.error('[WEEKLY-CHECKIN] Error:', error);

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    res.status(500).json({
      error: 'Failed to process check-in',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

async function handleTrackView(req, res) {
  try {
    const user = await authenticateUser(req);
    const { reportId, weekNumber, engagementSource } = req.body;

    if (!reportId) {
      res.status(400).json({ error: 'Missing required field: reportId' });
      return;
    }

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
      res.json({
        success: true,
        message: 'View already tracked today',
        alreadyTracked: true,
      });
      return;
    }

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
        week_number: weekNumber || null,
      })
      .select()
      .single();

    if (viewError) {
      console.error('[CHECKIN-VIEW] Insert error:', viewError);
      res.status(500).json({
        error: 'Failed to track view',
        details: viewError.message,
      });
      return;
    }

    console.log('[CHECKIN-VIEW] View tracked:', {
      userId: user.id,
      reportId,
      viewId: viewData.id,
      source: engagementSource,
    });

    res.json({
      success: true,
      viewId: viewData.id,
      message: 'Check-in view tracked',
    });
  } catch (error) {
    console.error('[CHECKIN-VIEW] Error:', error);

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    res.status(500).json({
      error: 'Failed to track view',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
