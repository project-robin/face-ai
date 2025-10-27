/**
 * Vertex AI Authentication Module
 * 
 * Handles OAuth2 authentication for Google Cloud Vertex AI using service account credentials.
 * Provides token generation, caching, and automatic refresh functionality.
 */

import { GoogleAuth } from 'google-auth-library';

// Token cache to avoid regenerating tokens on every request
let cachedToken = null;
let tokenExpiry = null;

/**
 * Get Vertex AI service account credentials from environment
 * @returns {Object} Service account credentials object
 */
function getVertexAICredentials() {
  const credentialsJson = process.env.VERTEX_AI_CREDENTIALS;
  
  if (!credentialsJson) {
    throw new Error(
      'Missing Vertex AI credentials. Set VERTEX_AI_CREDENTIALS environment variable with service account JSON.'
    );
  }

  try {
    return JSON.parse(credentialsJson);
  } catch (error) {
    throw new Error(`Invalid VERTEX_AI_CREDENTIALS JSON: ${error.message}`);
  }
}

/**
 * Get Vertex AI project ID from environment or credentials
 * @returns {string} Project ID
 */
export function getVertexAIProjectId() {
  // Try environment variable first
  const envProjectId = process.env.VERTEX_AI_PROJECT_ID;
  if (envProjectId) {
    return envProjectId;
  }

  // Fall back to credentials
  const credentials = getVertexAICredentials();
  if (credentials.project_id) {
    return credentials.project_id;
  }

  throw new Error('Missing Vertex AI project ID. Set VERTEX_AI_PROJECT_ID or include project_id in credentials.');
}

/**
 * Get Vertex AI region from environment
 * @returns {string} Region (e.g., 'us-central1')
 */
export function getVertexAIRegion() {
  const region = process.env.VERTEX_AI_REGION || 'us-central1';
  return region;
}

/**
 * Check if Vertex AI is enabled
 * @returns {boolean} True if Vertex AI should be used
 */
export function isVertexAIEnabled() {
  const enabled = process.env.USE_VERTEX_AI === 'true';
  return enabled;
}

/**
 * Check if cached token is still valid
 * @returns {boolean} True if token is valid
 */
function isTokenValid() {
  if (!cachedToken || !tokenExpiry) {
    return false;
  }

  // Add 5-minute buffer before expiry
  const bufferMs = 5 * 60 * 1000;
  const now = Date.now();
  
  return now < (tokenExpiry - bufferMs);
}

/**
 * Generate OAuth2 access token for Vertex AI
 * @returns {Promise<string>} Access token
 */
export async function getVertexAIAccessToken() {
  // Return cached token if still valid
  if (isTokenValid()) {
    console.log('[VERTEX AI AUTH] Using cached access token');
    return cachedToken;
  }

  console.log('[VERTEX AI AUTH] Generating new access token...');

  try {
    const credentials = getVertexAICredentials();

    // Create GoogleAuth instance with service account credentials
    const auth = new GoogleAuth({
      credentials: credentials,
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });

    // Get access token
    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();

    if (!tokenResponse.token) {
      throw new Error('Failed to generate access token');
    }

    // Cache the token
    cachedToken = tokenResponse.token;
    
    // Set expiry (tokens typically last 1 hour)
    // If expiry is provided, use it; otherwise default to 1 hour
    if (tokenResponse.res?.data?.expires_in) {
      const expiresInSeconds = tokenResponse.res.data.expires_in;
      tokenExpiry = Date.now() + (expiresInSeconds * 1000);
    } else {
      tokenExpiry = Date.now() + (3600 * 1000); // 1 hour default
    }

    console.log('[VERTEX AI AUTH] Access token generated successfully');
    console.log('[VERTEX AI AUTH] Token expires at:', new Date(tokenExpiry).toISOString());

    return cachedToken;

  } catch (error) {
    console.error('[VERTEX AI AUTH] Token generation error:', error);
    
    // Clear cache on error
    cachedToken = null;
    tokenExpiry = null;

    throw new Error(`Vertex AI authentication failed: ${error.message}`);
  }
}

/**
 * Build Vertex AI endpoint URL for image generation
 * @returns {string} Full endpoint URL
 */
export function getVertexAIEndpoint() {
  const projectId = getVertexAIProjectId();
  const region = getVertexAIRegion();
  const model = 'gemini-2.5-flash-image';

  const endpoint = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/${model}:generateContent`;

  return endpoint;
}

/**
 * Clear cached token (useful for testing or forcing refresh)
 */
export function clearTokenCache() {
  console.log('[VERTEX AI AUTH] Clearing token cache');
  cachedToken = null;
  tokenExpiry = null;
}

/**
 * Get authentication headers for Vertex AI API requests
 * @returns {Promise<Object>} Headers object with Authorization
 */
export async function getVertexAIHeaders() {
  const token = await getVertexAIAccessToken();
  
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Validate Vertex AI configuration
 * @returns {Object} Validation result with status and any errors
 */
export function validateVertexAIConfig() {
  const errors = [];

  try {
    getVertexAICredentials();
  } catch (error) {
    errors.push(`Credentials: ${error.message}`);
  }

  try {
    getVertexAIProjectId();
  } catch (error) {
    errors.push(`Project ID: ${error.message}`);
  }

  try {
    getVertexAIRegion();
  } catch (error) {
    errors.push(`Region: ${error.message}`);
  }

  return {
    valid: errors.length === 0,
    errors: errors,
    enabled: isVertexAIEnabled(),
  };
}

/**
 * Log Vertex AI configuration status (for debugging)
 */
export function logVertexAIStatus() {
  const validation = validateVertexAIConfig();
  
  console.log('[VERTEX AI AUTH] Configuration Status:');
  console.log('  Enabled:', validation.enabled);
  console.log('  Valid:', validation.valid);
  
  if (validation.valid) {
    console.log('  Project ID:', getVertexAIProjectId());
    console.log('  Region:', getVertexAIRegion());
    console.log('  Endpoint:', getVertexAIEndpoint());
  } else {
    console.log('  Errors:', validation.errors);
  }
}

