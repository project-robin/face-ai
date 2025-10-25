/**
 * Vercel AI SDK Gemini Client
 * Uses @ai-sdk/google for type-safe, structured data generation
 */

import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { AnalysisResultSchema, QualityCheckResultSchema } from '../schemas/analysisSchemas.js';

/**
 * Get Gemini API key from environment
 * Supports both GOOGLE_GENERATIVE_AI_API_KEY (Vercel AI SDK standard) and GEMINI_API_KEY (our custom)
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
 * Call Gemini API for facial analysis using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - System prompt for analysis
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - MIME type of the image (e.g., 'image/jpeg')
 * @returns {Promise<Object>} Validated analysis result matching AnalysisResultSchema
 */
export async function callGeminiAnalysisSDK({ prompt, imageData, mimeType }) {
  try {
    const model = google('gemini-2.0-flash-exp', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: AnalysisResultSchema,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'file',
              data: imageData,
              mediaType: mimeType,
            },
          ],
        },
      ],
      temperature: 0.4,
      topK: 32,
      topP: 1,
      maxTokens: 4096,
    });

    // Return the validated object
    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Gemini API error:', error);
    
    // Provide more specific error messages
    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }
    
    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded');
    }
    
    if (error.message?.includes('schema')) {
      throw new Error('Invalid response format from Gemini API');
    }
    
    throw new Error(`Gemini API request failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for quality check using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Quality check prompt
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - MIME type of the image
 * @returns {Promise<Object>} Validated quality check result matching QualityCheckResultSchema
 */
export async function callGeminiQualityCheckSDK({ prompt, imageData, mimeType }) {
  try {
    const model = google('gemini-2.0-flash-exp', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: QualityCheckResultSchema,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'file',
              data: imageData,
              mediaType: mimeType,
            },
          ],
        },
      ],
      temperature: 0.2,
      maxTokens: 256,
    });

    // Return the validated object
    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Quality Check error:', error);
    
    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }
    
    throw new Error(`Quality check service failed: ${error.message}`);
  }
}

