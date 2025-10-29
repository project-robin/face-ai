import { google } from 'googleapis';
import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';
import { generateCalendarEvents } from '../../shared/utils/calendarEventGenerator.js';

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
    const { reportId, startDate, preferences } = req.body;

    if (!reportId || !startDate) {
      return res.status(400).json({ 
        error: 'Missing required fields: reportId, startDate' 
      });
    }

    // Get playbook from analysis_reports
    const { data: report, error: reportError } = await supabase
      .from('analysis_reports')
      .select('playbook_data')
      .eq('id', reportId)
      .eq('user_id', user.id)
      .single();

    if (reportError || !report) {
      console.error('[CALENDAR-EXPORT] Report query error:', reportError);
      return res.status(404).json({ error: 'Report not found' });
    }

    const playbook = report.playbook_data;
    if (!playbook) {
      return res.status(400).json({ error: 'No playbook data found for this report' });
    }

    // Get user's calendar tokens
    const { data: tokens, error: tokensError } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (tokensError || !tokens) {
      console.error('[CALENDAR-EXPORT] Tokens query error:', tokensError);
      return res.status(400).json({ 
        error: 'Calendar not connected. Please authorize Google Calendar first.',
        code: 'CALENDAR_NOT_CONNECTED'
      });
    }

    // Check if token expired
    const now = new Date();
    const expiresAt = new Date(tokens.expires_at);
    
    let accessToken = tokens.access_token;

    // Refresh token if expired
    if (expiresAt <= now) {
      console.log('[CALENDAR-EXPORT] Token expired, refreshing...');
      
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_OAUTH_CLIENT_ID,
        process.env.GOOGLE_OAUTH_CLIENT_SECRET,
        process.env.GOOGLE_OAUTH_REDIRECT_URI
      );

      oauth2Client.setCredentials({
        refresh_token: tokens.refresh_token
      });

      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        accessToken = credentials.access_token;

        // Update token in database
        await supabase
          .from('user_calendar_tokens')
          .update({
            access_token: accessToken,
            expires_at: new Date(credentials.expiry_date).toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        console.log('[CALENDAR-EXPORT] Token refreshed successfully');
      } catch (refreshError) {
        console.error('[CALENDAR-EXPORT] Token refresh failed:', refreshError);
        return res.status(401).json({ 
          error: 'Calendar authorization expired. Please reconnect your calendar.',
          code: 'TOKEN_REFRESH_FAILED'
        });
      }
    }

    // Initialize Google Calendar API
    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error('[CALENDAR-EXPORT] Missing OAuth configuration');
      return res.status(500).json({
        error: 'Server configuration error. Please contact support.',
        code: 'OAUTH_CONFIG_MISSING'
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: tokens.refresh_token
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    // Generate calendar events
    const events = generateCalendarEvents(playbook, startDate, preferences);
    
    console.log('[CALENDAR-EXPORT] Generated events:', {
      userId: user.id,
      eventCount: events.length,
      startDate
    });

    // Batch insert events
    const createdEvents = [];
    const errors = [];

    for (const event of events) {
      try {
        const result = await calendar.events.insert({
          calendarId: tokens.calendar_id || 'primary',
          requestBody: event
        });
        createdEvents.push(result.data);
      } catch (error) {
        console.error('[CALENDAR-EXPORT] Event creation failed:', error.message);
        errors.push({
          event: event.summary,
          error: error.message
        });
      }
    }

    if (createdEvents.length === 0) {
      return res.status(500).json({ 
        error: 'Failed to create any calendar events',
        details: errors
      });
    }

    console.log('[CALENDAR-EXPORT] Export successful:', {
      userId: user.id,
      created: createdEvents.length,
      failed: errors.length
    });

    res.json({
      success: true,
      eventsCreated: createdEvents.length,
      eventsFailed: errors.length,
      calendarLink: 'https://calendar.google.com/calendar/r',
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('[CALENDAR-EXPORT] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    res.status(500).json({ 
      error: 'Failed to export to calendar',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}
