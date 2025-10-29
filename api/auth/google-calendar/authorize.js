import { google } from 'googleapis';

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
    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error('[GOOGLE-OAUTH] Missing OAuth environment variables:', {
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret,
        hasRedirectUri: !!redirectUri
      });
      return res.status(500).json({
        error: 'OAuth not properly configured. Please contact support.',
        code: 'MISSING_OAUTH_CONFIG',
        details: process.env.NODE_ENV === 'development' ? 'Missing: ' + [
          !clientId && 'GOOGLE_OAUTH_CLIENT_ID',
          !clientSecret && 'GOOGLE_OAUTH_CLIENT_SECRET',
          !redirectUri && 'GOOGLE_OAUTH_REDIRECT_URI'
        ].filter(Boolean).join(', ') : undefined
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    // Create state for CSRF protection and context passing
    const stateData = {
      report_id: req.query.report_id || '',
      return_to: req.query.return_to || 'profile',
      user_token: req.query.user_token || '',
      timestamp: Date.now()
    };
    const state = Buffer.from(JSON.stringify(stateData)).toString('base64');

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar.events'],
      prompt: 'consent',
      state: state
    });

    console.log('[GOOGLE-OAUTH] Redirecting to authorization URL:', {
      reportId: stateData.report_id,
      returnTo: stateData.return_to
    });
    res.redirect(authUrl);

  } catch (error) {
    console.error('[GOOGLE-OAUTH] Authorization error:', error);
    res.status(500).json({ 
      error: 'Failed to initiate Google authorization',
      code: 'OAUTH_INIT_FAILED',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}
