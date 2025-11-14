/**
 * Vercel AI SDK Gemini Client
 * 
 * ARCHITECTURE:
 * - Text/Structured Output: Uses Vercel AI SDK (@ai-sdk/google) with Zod validation
 * - Image Generation: Uses REST API (geminiImageClientREST.js) to bypass SDK bug
 * 
 * WHY REST FOR IMAGES:
 * The @google/genai SDK has a bug converting 'gemini-2.5-flash-image' to 
 * 'gemini-2.5-flash-image-preview', causing quota errors. REST API bypasses this.
 * 
 * DEPENDENCIES:
 * - @ai-sdk/google (v2.0.23+) - Vercel AI SDK
 * - ai (v5.0.78+) - Core AI SDK functions
 * - zod (v3.25.76+) - Runtime type validation
 */

import { generateObject, generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import {
  AnalysisResultSchema,
  QualityCheckResultSchema,
  TransformationResultSchema,
  AgingForecastSchema,
  HabitImpactSchema,
  ProductRecommendationSchema,
  ModerationResultSchema,
  AgingForecastFullSchema,
  DemographicDetectionSchema,
  SignatureAnalysisSchema,
  CombinedAnalysisSchema
} from '../schemas/analysisSchemas.js';
import { generateImageTransformation } from './geminiImageClientREST.js';
import { generateWithFileSearch, extractCitations } from './geminiClient.js';

function normalizeUsageMetadata(result) {
  const usage = result?.response?.usage ?? result?.response?.modelUsage ?? result?.usage ?? null;
  const metadata = result?.response?.usageMetadata ?? null;

  if (!usage && !metadata) {
    return null;
  }

  const promptTokens = usage?.promptTokens
    ?? usage?.inputTokens
    ?? usage?.promptTokenCount
    ?? metadata?.promptTokenCount
    ?? metadata?.inputTokenCount
    ?? null;

  const responseTokens = usage?.candidatesTokens
    ?? usage?.outputTokens
    ?? usage?.completionTokens
    ?? metadata?.candidatesTokenCount
    ?? metadata?.outputTokenCount
    ?? metadata?.completionTokenCount
    ?? null;

  const totalTokens = usage?.totalTokens
    ?? metadata?.totalTokenCount
    ?? (promptTokens != null && responseTokens != null ? promptTokens + responseTokens : null);

  return {
    promptTokens: promptTokens ?? null,
    responseTokens: responseTokens ?? null,
    totalTokens: totalTokens ?? null,
    raw: {
      usage: usage ?? null,
      usageMetadata: metadata ?? null
    }
  };
}

function logGeminiUsage(context, usage) {
  if (!usage) return;

  console.log('[GEMINI USAGE]', {
    operation: context.operation,
    model: context.model,
    promptTokens: usage.promptTokens ?? null,
    responseTokens: usage.responseTokens ?? null,
    totalTokens: usage.totalTokens ?? null
  });
}

function attachUsageMetadata(target, usageWithContext) {
  if (!usageWithContext) return;

  Object.defineProperty(target, '__usage', {
    value: usageWithContext,
    enumerable: false,
    configurable: true
  });
}

function captureUsage(result, { model, operation }) {
  const normalized = normalizeUsageMetadata(result);
  if (!normalized) {
    return null;
  }

  const enriched = {
    model,
    operation,
    ...normalized
  };

  logGeminiUsage({ model, operation }, normalized);
  return enriched;
}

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
    const model = google('gemini-2.5-flash', {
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

    const usage = captureUsage(result, { model: 'gemini-2.5-flash', operation: 'analysis' });
    attachUsageMetadata(result.object, usage);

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
 * Call Gemini API for demographic detection (ethnicity & skin type)
 * @param {Object} params
 * @param {string} params.prompt - Detection prompt
 * @param {string} params.imageData - Base64 encoded image data (no data URL prefix)
 * @param {string} params.mimeType - MIME type of the image
 * @returns {Promise<Object>} Validated demographic detection result
 */
export async function callGeminiDemographicDetectionSDK({ prompt, imageData, mimeType }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model,
      schema: DemographicDetectionSchema,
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
      temperature: 0.4,      // Increased from 0.25 for nuanced classification
      topK: 40,              // Increased from 16 for richer vocabulary
      topP: 0.9,             // Increased from 0.8 for broader token consideration
      maxTokens: 1024,       // Increased from 512 for detailed reasoning
    });

    const usage = captureUsage(result, { model: 'gemini-2.5-flash', operation: 'demographic-detection' });
    attachUsageMetadata(result.object, usage);

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Demographic Detection error:', error);

    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }

    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded');
    }

    throw new Error(`Demographic detection failed: ${error.message}`);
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
    const model = google('gemini-2.5-flash', {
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

    const usage = captureUsage(result, { model: 'gemini-2.5-flash', operation: 'quality-check' });
    attachUsageMetadata(result.object, usage);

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

/**
 * Call Gemini API for image transformation using REST API
 * This function now uses the REST API implementation to bypass SDK bugs
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Transformation prompt
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - MIME type of the image
 * @returns {Promise<Object>} Object containing generated image data and metadata
 */
export async function callGeminiTransformationSDK({ prompt, imageData, mimeType }) {
  try {
    console.log('[TRANSFORMATION SDK] Calling image generation with REST API');

    // Use the REST API client for actual image generation
    // This bypasses the @google/genai SDK bug that converts model names
    const result = await generateImageTransformation({
      prompt,
      imageData,
      mimeType,
    });

    if (!result.imageData) {
      throw new Error('Image generation did not return valid image data');
    }

    console.log('[TRANSFORMATION SDK] Image generation successful');

    // Determine file extension from MIME type
    let fileExtension = 'jpg';
    if (result.mimeType) {
      if (result.mimeType.includes('png')) fileExtension = 'png';
      else if (result.mimeType.includes('webp')) fileExtension = 'webp';
      else if (result.mimeType.includes('jpeg') || result.mimeType.includes('jpg')) fileExtension = 'jpg';
    }

    // Return the generated image data
    return {
      success: true,
      imageData: result.imageData,  // Base64 encoded generated image
      mimeType: result.mimeType,
      textResponse: null,  // REST API doesn't return text response separately
      fileExtension: fileExtension,
    };

  } catch (error) {
    console.error('[TRANSFORMATION SDK] Image transformation error:', error);
    throw new Error(`Image transformation failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for aging forecast using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Forecast prompt
 * @returns {Promise<Object>} Validated aging forecast
 */
export async function callGeminiAgingForecastSDK({ prompt }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: AgingForecastSchema,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 500,
    });

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Aging Forecast error:', error);
    throw new Error(`Aging forecast failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for habit impact calculation using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Impact calculation prompt
 * @returns {Promise<Object>} Validated habit impact
 */
export async function callGeminiHabitImpactSDK({ prompt }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: HabitImpactSchema,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 300,
    });

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Habit Impact error:', error);
    throw new Error(`Habit impact calculation failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for product recommendations using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Product matching prompt
 * @returns {Promise<Array>} Array of product recommendations
 */
export async function callGeminiProductRecommendationsSDK({ prompt }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: z.array(ProductRecommendationSchema),
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 1000,
    });

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Product Recommendations error:', error);
    throw new Error(`Product recommendations failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for content moderation using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Moderation prompt
 * @returns {Promise<Object>} Validated moderation result
 */
export async function callGeminiModerationSDK({ prompt }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: ModerationResultSchema,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      maxTokens: 100,
    });

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Moderation error:', error);
    throw new Error(`Content moderation failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for full aging forecast using Vercel AI SDK
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Full forecast prompt
 * @returns {Promise<Object>} Validated full aging forecast
 */
export async function callGeminiAgingForecastFullSDK({ prompt }) {
  try {
    const model = google('gemini-2.5-flash', {
      apiKey: getGeminiApiKey(),
    });

    const result = await generateObject({
      model: model,
      schema: AgingForecastFullSchema,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxTokens: 800,
    });

    return result.object;
  } catch (error) {
    console.error('Vercel AI SDK Full Aging Forecast error:', error);
    throw new Error(`Full aging forecast failed: ${error.message}`);
  }
}

/**
 * Call Gemini API for COMBINED analysis (Legacy + Signature)
 * Returns BOTH the clinical metrics used by the legacy dashboard as well as the
 * signature/glow narrative in a single, validated payload. This helper is the
 * single entry point for the results page pipeline.
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Combined analysis prompt (already profile + RAG enriched)
 * @param {string} params.imageData - Base64 encoded image data
 * @param {string} params.mimeType - MIME type of the image
 * @param {Object} [params.faceGeometry] - Optional structured MediaPipe geometry JSON
 * @returns {Promise<Object>} Combined analysis with legacy.features/topActions and signature data
 */
export async function callGeminiCombinedAnalysis({ prompt, imageData, mimeType, faceGeometry }) {
  try {
    console.log('[COMBINED ANALYSIS] Starting combined analysis');

    if (faceGeometry) {
      console.log('[COMBINED ANALYSIS] MediaPipe geometry supplied (confidence %s)', (faceGeometry.confidence * 100).toFixed(1));
    }

    // PERFORMANCE OPTIMIZATION: File search adds 40s latency
    // Only use when EXPLICITLY needed for style recommendations
    // Facial analysis (measurements, scores) doesn't need style guides
    const promptLower = prompt.toLowerCase();
    const needsFileSearch = (
      promptLower.includes('recommend hairstyle') || 
      promptLower.includes('clothing style') ||
      promptLower.includes('accessory') ||
      promptLower.includes('best colors for') ||
      promptLower.includes('style guide')
    ) && !promptLower.includes('face shape'); // Exclude if analyzing face shape
    
    const useFileSearch = needsFileSearch && (process.env.FILE_SEARCH_ENABLED !== 'false');
    
    console.log('[COMBINED ANALYSIS] File search:', useFileSearch ? 'ENABLED (style guidance)' : 'DISABLED (faster analysis)');

    // Use unified client with conditional file search
    const result = await generateWithFileSearch({
      prompt: prompt,
      imageData: imageData,
      mimeType: mimeType,
      model: 'gemini-2.5-flash',
      enableFileSearch: useFileSearch,
      maxTokens: 16384 // Increased to prevent MAX_TOKENS truncation (was 12288)
    });

    // The result from the client now contains the parsed JSON object.
    const analysisObject = result.json;

    // Safely attach grounding metadata
    const citations = result.grounding?.citations ?? [];
    const metadata = result.grounding?.metadata ?? null;

    analysisObject.fileSearchContext = {
      citations: extractCitations(metadata),
      citationCount: citations.length,
      isGrounded: citations.length > 0,
      model: result.model
    };

    console.log('[COMBINED ANALYSIS] Successfully received and parsed legacy and signature data');
    console.log('[COMBINED ANALYSIS] Legacy score:', analysisObject.legacy?.abs);
    console.log('[COMBINED ANALYSIS] Features count:', analysisObject.legacy?.features?.length);
    console.log('[COMBINED ANALYSIS] Signature archetype:', analysisObject.signature?.aestheticArchetype);
    console.log('[COMBINED ANALYSIS] Citations:', analysisObject.fileSearchContext.citationCount);

    // Attach usage metadata
    attachUsageMetadata(analysisObject, {
      model: 'gemini-2.5-flash',
      operation: 'combined-analysis',
      promptTokens: result.usage.promptTokens,
      responseTokens: result.usage.responseTokens,
      totalTokens: result.usage.totalTokens
    });

    return analysisObject;

  } catch (error) {
    console.error('[COMBINED ANALYSIS] Error:', error);

    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }

    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded');
    }

    if (error.message?.includes('Invalid JSON')) {
      throw new Error('Invalid response format from Gemini API - expected both legacy and signature data');
    }

    throw new Error(`Combined analysis failed: ${error.message}`);
  }
}

