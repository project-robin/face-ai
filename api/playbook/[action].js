import { google } from 'googleapis';
import { experimental_createMCPClient } from 'ai';
import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';
import { uploadToSupabaseStorage } from '../../shared/utils/storageHelper.js';
import { generateWeeklyCheckIn } from '../../shared/utils/calendarEventGenerator.js';

const ACTION_HANDLERS = {
  'log-completion': { methods: ['POST'], handler: handleLogCompletion },
  'get-progress': { methods: ['GET'], handler: handleGetProgress },
  'export-to-calendar': { methods: ['POST'], handler: handleLegacyExport },
  'export-calendar-mcp': { methods: ['POST'], handler: handleMcpExport },
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { action } = req.query;
  const route = ACTION_HANDLERS[action];

  if (!route) {
    res.status(404).json({ error: 'Resource not found' });
    return;
  }

  if (!route.methods.includes(req.method)) {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    await route.handler(req, res);
  } catch (error) {
    console.error('[PLAYBOOK] Unhandled error:', error);
    res.status(500).json({
      error: 'Unexpected server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

async function handleLogCompletion(req, res) {
  try {
    console.log('[LOG-COMPLETION] Request received');

    const user = await authenticateUser(req);
    console.log('[LOG-COMPLETION] User authenticated:', user.id);

    const { reportId, stepId, phaseId, notes, photoBase64 } = req.body;

    if (!reportId || !stepId || !phaseId) {
      console.error('[LOG-COMPLETION] Missing required fields:', { reportId, stepId, phaseId });
      res.status(400).json({
        error: 'Missing required fields: reportId, stepId, phaseId',
        code: 'MISSING_FIELDS',
      });
      return;
    }

    console.log('[LOG-COMPLETION] Processing completion:', { reportId, stepId, phaseId, userId: user.id });

    const completionDate = new Date().toISOString().split('T')[0];

    let photoUrl = null;
    if (photoBase64) {
      try {
        const fileName = `${user.id}/check-ins/${Date.now()}.jpg`;
        const uploadResult = await uploadToSupabaseStorage('user-photos', fileName, photoBase64, 'image/jpeg');

        if (uploadResult.success) {
          photoUrl = uploadResult.publicUrl;
        }
      } catch (uploadError) {
        console.error('[LOG-COMPLETION] Photo upload failed:', uploadError);
      }
    }

    console.log('[LOG-COMPLETION] Calling calculate_streak function');
    let current_streak = 1;
    let best_streak = 1;

    try {
      const { data: streakData, error: streakError } = await supabase.rpc('calculate_streak', {
        p_user_id: user.id,
        p_report_id: reportId,
        p_step_id: stepId,
        p_completion_date: completionDate,
      });

      if (streakError) {
        console.error('[LOG-COMPLETION] Streak calculation error:', streakError);

        if (streakError.message && streakError.message.includes('function') && streakError.message.includes('does not exist')) {
          console.error('[LOG-COMPLETION] Database function calculate_streak does not exist. Please run migration_playbook_progress.sql');
          res.status(500).json({
            error: 'Database not properly configured. The calculate_streak function is missing. Please contact support.',
            code: 'DB_FUNCTION_MISSING',
            details: 'Run database/migration_playbook_progress.sql in Supabase',
          });
          return;
        }

        console.warn('[LOG-COMPLETION] Using default streak values due to error');
      } else if (streakData && streakData.length > 0) {
        current_streak = streakData[0].current_streak || 1;
        best_streak = streakData[0].best_streak || 1;
        console.log('[LOG-COMPLETION] Streak calculated:', { current_streak, best_streak });
      }
    } catch (rpcError) {
      console.error('[LOG-COMPLETION] RPC call failed:', rpcError);
      console.warn('[LOG-COMPLETION] Continuing with default streak values');
    }

    console.log('[LOG-COMPLETION] Upserting progress to database');
    const { data: progress, error: progressError } = await supabase
      .from('playbook_progress')
      .upsert(
        {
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
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,report_id,step_id',
        }
      )
      .select()
      .single();

    if (progressError) {
      console.error('[LOG-COMPLETION] Progress upsert error:', progressError);

      if (progressError.message && progressError.message.includes('relation') && progressError.message.includes('does not exist')) {
        console.error('[LOG-COMPLETION] Table playbook_progress does not exist. Please run migration_playbook_progress.sql');
        res.status(500).json({
          error: 'Database not properly configured. The playbook_progress table is missing. Please contact support.',
          code: 'DB_TABLE_MISSING',
          details: 'Run database/migration_playbook_progress.sql in Supabase',
        });
        return;
      }

      if (progressError.message && progressError.message.includes('policy')) {
        console.error('[LOG-COMPLETION] RLS policy violation');
        res.status(403).json({
          error: 'Permission denied. Unable to save progress.',
          code: 'RLS_POLICY_VIOLATION',
          details: 'Check RLS policies on playbook_progress table',
        });
        return;
      }

      throw new Error(`Failed to save progress: ${progressError.message}`);
    }

    console.log('[LOG-COMPLETION] Progress saved successfully:', progress.id);

    if (!Number.isInteger(current_streak) || !Number.isInteger(best_streak)) {
      console.warn('[LOG-COMPLETION] Invalid streak values detected:', { current_streak, best_streak });
      current_streak = Math.max(1, parseInt(current_streak, 10) || 1);
      best_streak = Math.max(1, parseInt(best_streak, 10) || 1);
    }

    console.log('[LOG-COMPLETION] Step completed:', {
      userId: user.id,
      stepId,
      currentStreak: current_streak,
      bestStreak: best_streak,
    });

    res.json({
      success: true,
      progress: {
        completed: true,
        completedAt: progress.completed_at,
        currentStreak: current_streak,
        bestStreak: best_streak,
        photoUrl,
      },
    });
  } catch (error) {
    console.error('[LOG-COMPLETION] Error:', error);

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({
        error: 'Authentication required. Please sign in.',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    if (error.message === 'INVALID_TOKEN') {
      res.status(401).json({
        error: 'Your session has expired. Please refresh the page and sign in again.',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    res.status(500).json({
      error: error.message || 'Failed to log completion. Please try again.',
      code: 'COMPLETION_FAILED',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
}

async function handleGetProgress(req, res) {
  try {
    const user = await authenticateUser(req);
    const { reportId } = req.query;

    if (!reportId) {
      res.status(400).json({ error: 'Missing reportId parameter' });
      return;
    }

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

    const { data: statsData, error: statsError } = await supabase.rpc('get_user_streak_stats', {
      p_user_id: user.id,
      p_report_id: reportId,
    });

    if (statsError) {
      console.error('[GET-PROGRESS] Stats error:', statsError);
      throw new Error('Failed to fetch progress stats');
    }

    const stats = statsData?.[0] || {
      total_completed: 0,
      current_best_streak: 0,
      last_activity_date: null,
    };

    res.json({
      success: true,
      progress: progressData || [],
      stats: {
        totalCompleted: stats.total_completed,
        bestStreak: stats.current_best_streak,
        lastActivity: stats.last_activity_date,
      },
    });
  } catch (error) {
    console.error('[GET-PROGRESS] Error:', error);

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    res.status(500).json({
      error: 'Failed to fetch progress',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

async function handleLegacyExport(req, res) {
  try {
    const user = await authenticateUser(req);
    const { reportId, startDate, preferences } = req.body;

    if (!reportId || !startDate) {
      res.status(400).json({
        error: 'Missing required fields: reportId, startDate',
      });
      return;
    }

    const { data: report, error: reportError } = await supabase
      .from('analysis_reports')
      .select('playbook_data')
      .eq('id', reportId)
      .eq('user_id', user.id)
      .single();

    if (reportError || !report) {
      console.error('[CALENDAR-EXPORT] Report query error:', reportError);
      res.status(404).json({ error: 'Report not found' });
      return;
    }

    const playbook = report.playbook_data;
    if (!playbook) {
      res.status(400).json({ error: 'No playbook data found for this report' });
      return;
    }

    const { data: tokens, error: tokensError } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (tokensError || !tokens) {
      console.error('[CALENDAR-EXPORT] Tokens query error:', tokensError);
      res.status(400).json({
        error: 'Calendar not connected. Please authorize Google Calendar first.',
        code: 'CALENDAR_NOT_CONNECTED',
      });
      return;
    }

    const now = new Date();
    const expiresAt = new Date(tokens.expires_at);

    let accessToken = tokens.access_token;

    if (expiresAt <= now) {
      console.log('[CALENDAR-EXPORT] Token expired, refreshing...');

      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_OAUTH_CLIENT_ID,
        process.env.GOOGLE_OAUTH_CLIENT_SECRET,
        process.env.GOOGLE_OAUTH_REDIRECT_URI
      );

      oauth2Client.setCredentials({
        refresh_token: tokens.refresh_token,
      });

      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        accessToken = credentials.access_token;

        await supabase
          .from('user_calendar_tokens')
          .update({
            access_token: accessToken,
            expires_at: new Date(credentials.expiry_date).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);

        console.log('[CALENDAR-EXPORT] Token refreshed successfully');
      } catch (refreshError) {
        console.error('[CALENDAR-EXPORT] Token refresh failed:', refreshError);
        res.status(401).json({
          error: 'Calendar authorization expired. Please reconnect your calendar.',
          code: 'TOKEN_REFRESH_FAILED',
        });
        return;
      }
    }

    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error('[CALENDAR-EXPORT] Missing OAuth configuration');
      res.status(500).json({
        error: 'Server configuration error. Please contact support.',
        code: 'OAUTH_CONFIG_MISSING',
      });
      return;
    }

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: tokens.refresh_token,
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const baseUrl = process.env.VITE_API_URL || 'https://face-ai-dev.vercel.app';
    const checkInEvent = generateWeeklyCheckIn(playbook, startDate, reportId, baseUrl);

    console.log('[CALENDAR-EXPORT] Generated weekly check-in event:', {
      userId: user.id,
      reportId,
      startDate,
      nextSunday: checkInEvent.start.dateTime,
    });

    try {
      const result = await calendar.events.insert({
        calendarId: tokens.calendar_id || 'primary',
        requestBody: checkInEvent,
      });

      console.log('[CALENDAR-EXPORT] Weekly check-in created successfully:', {
        userId: user.id,
        eventId: result.data.id,
        occurrences: 12,
      });

      res.json({
        success: true,
        eventsCreated: 1,
        eventsFailed: 0,
        calendarLink: 'https://calendar.google.com/calendar/r',
        message: 'Weekly check-in reminder created (12 Sundays @ 11:00 AM)',
      });
    } catch (error) {
      console.error('[CALENDAR-EXPORT] Event creation failed:', error.message);
      res.status(500).json({
        error: 'Failed to create calendar event',
        details: error.message,
      });
    }
  } catch (error) {
    console.error('[CALENDAR-EXPORT] Error:', error);

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    res.status(500).json({
      error: 'Failed to export to calendar',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

async function handleMcpExport(req, res) {
  let mcpClient = null;
  const startTime = Date.now();

  try {
    const user = await authenticateUser(req);
    const { reportId, startDate, preferences } = req.body;

    console.log('[MCP-CALENDAR] Export request:', {
      userId: user.id,
      reportId,
      startDate,
      timestamp: new Date().toISOString(),
    });

    if (!reportId || !startDate) {
      res.status(400).json({
        error: 'Missing required fields: reportId, startDate',
      });
      return;
    }

    const { data: report, error: reportError } = await supabase
      .from('analysis_reports')
      .select('playbook_data')
      .eq('id', reportId)
      .eq('user_id', user.id)
      .single();

    if (reportError || !report?.playbook_data) {
      console.error('[MCP-CALENDAR] Report query error:', reportError);
      res.status(404).json({ error: 'Report not found' });
      return;
    }

    const { data: tokens, error: tokensError } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (tokensError || !tokens) {
      console.error('[MCP-CALENDAR] Tokens query error:', tokensError);
      res.status(400).json({
        error: 'Calendar not connected. Please authorize Google Calendar first.',
        code: 'CALENDAR_NOT_CONNECTED',
      });
      return;
    }

    const mcpServerUrl = process.env.MCP_CALENDAR_SERVER_URL;
    if (!mcpServerUrl) {
      console.error('[MCP-CALENDAR] MCP_CALENDAR_SERVER_URL not set');
      res.status(503).json({
        error: 'MCP server not configured. Please use legacy calendar export.',
        code: 'MCP_NOT_CONFIGURED',
        useLegacy: true,
      });
      return;
    }

    console.log('[MCP-CALENDAR] Initializing MCP client:', {
      serverUrl: mcpServerUrl,
      userId: user.id,
    });

    mcpClient = experimental_createMCPClient({
      transport: {
        type: 'http',
        url: mcpServerUrl,
        authProvider: {
          getToken: async () => {
            console.log('[MCP-CALENDAR] Getting access token');
            return tokens.access_token;
          },
          refreshToken: async () => {
            console.log('[MCP-CALENDAR] Refreshing access token');

            const newAccessToken = 'refreshed_token_placeholder';

            await supabase
              .from('user_calendar_tokens')
              .update({
                access_token: newAccessToken,
                expires_at: new Date(Date.now() + 3600000).toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('user_id', user.id);

            return newAccessToken;
          },
        },
      },
    });

    console.log('[MCP-CALENDAR] MCP client initialized successfully');

    console.log('[MCP-CALENDAR] Fetching available tools');
    const { tools } = await mcpClient.tools({
      schemas: {
        'create-event': {
          parameters: {
            calendarId: { type: 'string' },
            summary: { type: 'string' },
            description: { type: 'string' },
            start: {
              type: 'object',
              properties: {
                dateTime: { type: 'string' },
                timeZone: { type: 'string' },
              },
            },
            end: {
              type: 'object',
              properties: {
                dateTime: { type: 'string' },
                timeZone: { type: 'string' },
              },
            },
            recurrence: {
              type: 'array',
              items: { type: 'string' },
            },
            reminders: { type: 'object' },
          },
        },
      },
    });

    console.log('[MCP-CALENDAR] Available tools:', Object.keys(tools));

    const playbook = report.playbook_data;
    const events = generateEventDescriptions(playbook, startDate, preferences || {});

    console.log('[MCP-CALENDAR] Generated event descriptions:', {
      userId: user.id,
      eventCount: events.length,
      startDate,
    });

    const createdEvents = [];
    const errors = [];

    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];

      try {
        console.log(`[MCP-CALENDAR] Creating event ${i + 1}/${events.length}:`, event.summary);

        const result = await tools['create-event'].execute({
          calendarId: 'primary',
          ...event,
        });

        createdEvents.push(result);
        console.log('[MCP-CALENDAR] Event created successfully:', event.summary);
      } catch (error) {
        console.error('[MCP-CALENDAR] Event creation failed:', {
          event: event.summary,
          error: error.message,
        });

        errors.push({
          event: event.summary,
          error: error.message,
        });
      }
    }

    const duration = Date.now() - startTime;

    console.log('[MCP-CALENDAR] Export complete:', {
      userId: user.id,
      created: createdEvents.length,
      failed: errors.length,
      duration: `${duration}ms`,
    });

    if (createdEvents.length === 0) {
      res.status(500).json({
        error: 'Failed to create any calendar events',
        details: errors,
        code: 'ALL_EVENTS_FAILED',
      });
      return;
    }

    res.json({
      success: true,
      eventsCreated: createdEvents.length,
      eventsFailed: errors.length,
      calendarLink: 'https://calendar.google.com/calendar/r',
      errors: errors.length > 0 ? errors : undefined,
      duration: `${duration}ms`,
      method: 'mcp',
    });
  } catch (error) {
    const duration = Date.now() - startTime;

    console.error('[MCP-CALENDAR] Error:', {
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      duration: `${duration}ms`,
    });

    if (error.message === 'AUTH_REQUIRED') {
      res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    if (error.message.includes('MCP')) {
      res.status(503).json({
        error: 'MCP server error. Please try again or use legacy calendar export.',
        code: 'MCP_SERVER_ERROR',
        useLegacy: true,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
      return;
    }

    res.status(500).json({
      error: 'Failed to export to calendar via MCP',
      code: 'MCP_EXPORT_FAILED',
      useLegacy: true,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  } finally {
    if (mcpClient) {
      try {
        await mcpClient.close();
        console.log('[MCP-CALENDAR] MCP client closed successfully');
      } catch (closeError) {
        console.error('[MCP-CALENDAR] Error closing MCP client:', closeError.message);
      }
    }
  }
}

function generateEventDescriptions(playbook, startDateStr, preferences) {
  const events = [];
  const start = new Date(startDateStr);
  const timeZone = 'America/New_York';

  const {
    includeReminders = true,
    reminderMinutes = 60,
    sendInvites = false,
  } = preferences;

  function formatDateTime(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  }

  playbook.phases.forEach((phase, phaseIndex) => {
    const phaseStartDate = new Date(start);
    phaseStartDate.setDate(phaseStartDate.getDate() + phaseIndex * 30);

    phase.steps.forEach((step, stepIndex) => {
      const eventDate = new Date(phaseStartDate);
      eventDate.setDate(eventDate.getDate() + stepIndex);

      const eventStart = new Date(eventDate);
      eventStart.setHours(9, 0, 0, 0);

      const eventEnd = new Date(eventStart);
      eventEnd.setMinutes(eventEnd.getMinutes() + 30);

      let recurrence = [];
      if (step.cadence === 'daily') {
        recurrence = ['RRULE:FREQ=DAILY;COUNT=30'];
      } else if (step.cadence === 'weekly') {
        recurrence = ['RRULE:FREQ=WEEKLY;COUNT=12'];
      } else if (step.cadence === 'monthly') {
        recurrence = ['RRULE:FREQ=MONTHLY;COUNT=6'];
      }

      events.push({
        summary: `🎯 ${step.title}`,
        description: `${step.description}\n\nEffort: ${step.effort} | Impact: +${step.impact.toFixed(1)} pts\n\nTrack completion in Face AI app for streak rewards!`,
        start: {
          dateTime: formatDateTime(eventStart),
          timeZone,
        },
        end: {
          dateTime: formatDateTime(eventEnd),
          timeZone,
        },
        recurrence,
        reminders: includeReminders
          ? {
              useDefault: false,
              overrides: [{ method: 'popup', minutes: reminderMinutes }],
            }
          : undefined,
      });
    });
  });

  playbook.recommendedCheckIns.forEach((checkIn) => {
    const checkInDate = new Date(start);

    if (checkIn.cadence === 'weekly') {
      checkInDate.setDate(checkInDate.getDate() + 7);
      checkInDate.setHours(18, 0, 0, 0);

      const checkInEnd = new Date(checkInDate);
      checkInEnd.setMinutes(checkInEnd.getMinutes() + 30);

      events.push({
        summary: `📸 ${checkIn.label}`,
        description: 'Take a selfie and track your progress in Face AI app.',
        start: {
          dateTime: formatDateTime(checkInDate),
          timeZone,
        },
        end: {
          dateTime: formatDateTime(checkInEnd),
          timeZone,
        },
        recurrence: ['RRULE:FREQ=WEEKLY;COUNT=12'],
        reminders: includeReminders
          ? {
              useDefault: false,
              overrides: [{ method: 'popup', minutes: reminderMinutes }],
            }
          : undefined,
      });
    }
  });

  return events;
}
