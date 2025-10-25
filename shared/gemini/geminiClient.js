/**
 * Unified Gemini API Client
 * Handles API calls for both Vercel serverless and Express environments
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

/**
 * Call Gemini API with image and prompt
 * 
 * @param {Object} params - API call parameters
 * @param {string} params.prompt - Text prompt for the AI
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - Image MIME type (e.g., 'image/jpeg')
 * @param {Object} params.config - Optional generation config overrides
 * @returns {Promise<Object>} - Gemini API response data
 * @throws {Error} - If API call fails
 */
export async function callGeminiAPI({ prompt, imageData, mimeType, config = {} }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY environment variable is not set');
  }

  // Default generation config
  const defaultConfig = {
    temperature: 0.4,
    topK: 32,
    topP: 1,
    maxOutputTokens: 4096,
  };

  // Merge with custom config
  const generationConfig = { ...defaultConfig, ...config };

  // Build request body
  const requestBody = {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: imageData } }
      ]
    }],
    generationConfig
  };

  // Make API call
  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Gemini API error:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData
    });
    throw new Error(`Gemini API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Call Gemini API for quality check (lighter config)
 * 
 * @param {Object} params - API call parameters
 * @param {string} params.prompt - Text prompt for the AI
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - Image MIME type
 * @returns {Promise<Object>} - Gemini API response data
 */
export async function callGeminiQualityCheck({ prompt, imageData, mimeType }) {
  return callGeminiAPI({
    prompt,
    imageData,
    mimeType,
    config: {
      temperature: 0.2,
      maxOutputTokens: 256,
    }
  });
}

