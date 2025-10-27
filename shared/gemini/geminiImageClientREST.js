/**
 * Gemini Image Generation Client - REST API Implementation
 *
 * This implementation supports two authentication methods:
 * 1. Standard Gemini API with API key (default)
 * 2. Google Cloud Vertex AI with OAuth2 service account (higher quotas)
 *
 * The SDK (v1.27.0) has a bug where it converts 'gemini-2.5-flash-image' to
 * 'gemini-2.5-flash-image-preview', so we use direct REST API calls instead.
 *
 * Set USE_VERTEX_AI=true in environment to enable Vertex AI authentication.
 */

import {
  isVertexAIEnabled,
  getVertexAIEndpoint,
  getVertexAIHeaders,
  logVertexAIStatus,
  validateVertexAIConfig
} from '../auth/vertexAIAuth.js';

/**
 * Get Gemini API key from environment (for standard API)
 */
function getGeminiApiKey() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      'Missing Gemini API key. Set GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY in environment variables.'
    );
  }

  return apiKey;
}

/**
 * Generate image transformation using Gemini 2.5 Flash Image via REST API
 * Supports both standard API key and Vertex AI OAuth2 authentication
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Transformation prompt describing desired changes
 * @param {string} params.imageData - Base64 encoded image data (without data:image prefix)
 * @param {string} params.mimeType - MIME type of the image (e.g., 'image/jpeg')
 * @returns {Promise<Object>} Generated image data
 */
export async function generateImageTransformation({ prompt, imageData, mimeType }) {
  const useVertexAI = isVertexAIEnabled();

  console.log('[IMAGE CLIENT REST] Initializing image generation');
  console.log('[IMAGE CLIENT REST] Authentication method:', useVertexAI ? 'Vertex AI OAuth2' : 'Standard API Key');

  try {
    // Build the request body (same for both authentication methods)
    const requestBody = {
      contents: [
        {
          parts: [
            {
              text: prompt
            },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageData
              }
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT']
      }
    };

    let apiUrl;
    let headers;

    if (useVertexAI) {
      // Vertex AI authentication
      console.log('[IMAGE CLIENT REST] Using Vertex AI endpoint');

      // Validate configuration
      const validation = validateVertexAIConfig();
      if (!validation.valid) {
        throw new Error(`Vertex AI configuration invalid: ${validation.errors.join(', ')}`);
      }

      // Log status for debugging
      logVertexAIStatus();

      // Get Vertex AI endpoint and headers
      apiUrl = getVertexAIEndpoint();
      headers = await getVertexAIHeaders();

      console.log('[IMAGE CLIENT REST] Vertex AI endpoint:', apiUrl);
      console.log('[IMAGE CLIENT REST] Using OAuth2 Bearer token authentication');

    } else {
      // Standard API key authentication
      console.log('[IMAGE CLIENT REST] Using standard Gemini API');

      const apiKey = getGeminiApiKey();
      const model = 'gemini-2.5-flash-image';

      apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      headers = {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      };

      console.log('[IMAGE CLIENT REST] Standard API endpoint:', apiUrl);
      console.log('[IMAGE CLIENT REST] Using API key authentication');
    }

    console.log('[IMAGE CLIENT REST] Calling Gemini 2.5 Flash Image API...');
    console.log('[IMAGE CLIENT REST] Request config:', JSON.stringify({
      responseModalities: requestBody.generationConfig.responseModalities
    }));

    // Make the API call
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody)
    });

    console.log('[IMAGE CLIENT REST] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[IMAGE CLIENT REST] API error response:', errorText);

      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        errorData = { error: { message: errorText } };
      }

      // Check if it's a quota error
      if (response.status === 429 || errorData.error?.code === 429) {
        const authMethod = useVertexAI ? 'Vertex AI' : 'Standard API';
        throw new Error(
          `${authMethod} quota exceeded. ` +
          (useVertexAI
            ? 'Check your Google Cloud quota limits.'
            : 'Please try again later or switch to Vertex AI for higher quotas.')
        );
      }

      // Check for authentication errors
      if (response.status === 401 || response.status === 403) {
        const authMethod = useVertexAI ? 'Vertex AI OAuth2' : 'API key';
        throw new Error(
          `Authentication failed (${authMethod}): ${errorData.error?.message || 'Invalid credentials'}`
        );
      }

      throw new Error(`Gemini API error (${response.status}): ${errorData.error?.message || errorText}`);
    }

    const responseData = await response.json();
    console.log('[IMAGE CLIENT REST] Response received, processing...');

    // Extract image data from response
    // Response format: { candidates: [{ content: { parts: [{ inlineData: { mimeType, data } }] } }] }
    const candidates = responseData.candidates;
    
    if (!candidates || candidates.length === 0) {
      console.error('[IMAGE CLIENT REST] No candidates in response');
      throw new Error('No image generated in response');
    }

    const parts = candidates[0].content?.parts;
    if (!parts || parts.length === 0) {
      console.error('[IMAGE CLIENT REST] No parts in candidate');
      throw new Error('No content parts in response');
    }

    // Find the image part
    let generatedImageData = null;
    let generatedImageMimeType = null;

    for (const part of parts) {
      if (part.inlineData) {
        generatedImageData = part.inlineData.data;
        generatedImageMimeType = part.inlineData.mimeType;
        console.log('[IMAGE CLIENT REST] Found image data:', {
          mimeType: generatedImageMimeType,
          dataLength: generatedImageData?.length || 0
        });
        break;
      }
    }

    if (!generatedImageData) {
      console.error('[IMAGE CLIENT REST] No image data found in response parts');
      throw new Error('No image data in response');
    }

    console.log('[IMAGE CLIENT REST] Successfully generated image:', {
      mimeType: generatedImageMimeType,
      dataLength: generatedImageData.length
    });

    return {
      imageData: generatedImageData,
      mimeType: generatedImageMimeType
    };

  } catch (error) {
    console.error('[IMAGE CLIENT REST] Image generation error:', error);

    // Re-throw with user-friendly message
    if (error.message.includes('quota exceeded')) {
      throw new Error('Gemini API quota exceeded. Please try again later or upgrade your plan.');
    }

    throw error;
  }
}

/**
 * Test function to verify the REST API implementation
 */
export async function testImageGeneration() {
  console.log('[IMAGE CLIENT REST] Running test...');
  
  try {
    // Create a simple test image (1x1 red pixel PNG)
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    
    const result = await generateImageTransformation({
      prompt: 'Make this image blue',
      imageData: testImageBase64,
      mimeType: 'image/png'
    });
    
    console.log('[IMAGE CLIENT REST] Test successful!', {
      mimeType: result.mimeType,
      dataLength: result.imageData.length
    });
    
    return true;
  } catch (error) {
    console.error('[IMAGE CLIENT REST] Test failed:', error);
    return false;
  }
}

