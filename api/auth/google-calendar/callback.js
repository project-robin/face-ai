import { google } from 'googleapis';
import { authenticateUser, supabase } from '../../../shared/auth/supabaseAuth.js';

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
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).json({ error: 'Missing authorization code' });
    }

    // Note: In production, validate state parameter for CSRF protection
    const user = await authenticateUser(req).catch(() => null);
    
    if (!user) {
      return res.redirect('/login?error=auth_required&message=Please sign in to connect calendar');
    }

    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error('[GOOGLE-OAUTH] Missing OAuth config in callback');
      return res.redirect('/profile?calendar_error=true&message=' + encodeURIComponent('OAuth configuration error'));
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error('Failed to obtain tokens from Google');
    }

    const expiresAt = new Date(tokens.expiry_date || Date.now() + 3600 * 1000);

    // Store tokens in database
    const { error: upsertError } = await supabase
      .from('user_calendar_tokens')
      .upsert({
        user_id: user.id,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: expiresAt.toISOString(),
        calendar_id: 'primary',
        sync_enabled: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (upsertError) {
      console.error('[GOOGLE-OAUTH] Token storage error:', upsertError);
      throw new Error('Failed to store calendar tokens');
    }

    console.log('[GOOGLE-OAUTH] Calendar connected successfully:', {
      userId: user.id,
      expiresAt: expiresAt.toISOString()
    });

    res.redirect('/profile?calendar_connected=true');

  } catch (error) {
    console.error('[GOOGLE-OAUTH] Callback error:', error);
    res.redirect('/profile?calendar_error=true&message=' + encodeURIComponent(error.message));
  }
}
