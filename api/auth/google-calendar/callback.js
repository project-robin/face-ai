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

    // Parse state for context (CSRF protection + return path)
    let stateData = { report_id: '', return_to: 'profile' };
    try {
      if (state) {
        stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
      }
    } catch (err) {
      console.error('[GOOGLE-OAUTH] State parsing error:', err);
    }

    const { report_id: reportId, return_to: returnTo } = stateData;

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
      });

    if (upsertError) {
      console.error('[GOOGLE-OAUTH] Token storage error:', upsertError);
      return res.redirect('/profile?calendar_error=true&message=' + 
        encodeURIComponent('Failed to save calendar tokens. Please try again.'));
    }

    // Verify tokens were actually stored
    const { data: verifyTokens, error: verifyError } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (verifyError || !verifyTokens) {
      console.error('[GOOGLE-OAUTH] Token verification failed:', {
        verifyError,
        hasTokens: !!verifyTokens
      });
      return res.redirect('/profile?calendar_error=true&message=' + 
        encodeURIComponent('Calendar connection failed. Please try again.'));
    }

    console.log('[GOOGLE-OAUTH] Calendar connected successfully:', {
      userId: user.id,
      expiresAt: expiresAt.toISOString(),
      tokenStored: !!verifyTokens,
      returnTo: returnTo,
      reportId: reportId
    });

    // Redirect back to appropriate page
    const redirectPath = returnTo === 'playbook_modal' && reportId
      ? `/report/${reportId}?calendar_connected=true`
      : '/profile?calendar_connected=true';

    console.log('[GOOGLE-OAUTH] Final redirect:', redirectPath);
    res.redirect(redirectPath);

  } catch (error) {
    console.error('[GOOGLE-OAUTH] Callback error:', error);
    res.redirect('/profile?calendar_error=true&message=' + encodeURIComponent(error.message));
  }
}
