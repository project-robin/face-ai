/**
 * Google GenAI SDK Image Generation Client
 * Uses @google/genai for Gemini 2.5 Flash Image model
 * This is separate from geminiClientSDK.js which uses Vercel AI SDK for text generation
 */

import { GoogleGenAI } from '@google/genai';
import mime from 'mime';

/**
 * Get Gemini API key from environment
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
 * Generate image transformation using Gemini 2.5 Flash Image
 * @param {Object} params - Parameters
 * @param {string} params.prompt - Transformation prompt describing desired changes
 * @param {string} params.imageData - Base64 encoded image data (without data:image prefix)
 * @param {string} params.mimeType - MIME type of the image (e.g., 'image/jpeg')
 * @returns {Promise<Object>} Object containing generated image data and metadata
 */
export async function generateImageTransformation({ prompt, imageData, mimeType }) {
  try {
    console.log('[IMAGE CLIENT] Initializing Google GenAI SDK for image generation');
    
    // Initialize Google GenAI client
    const ai = new GoogleGenAI({
      apiKey: getGeminiApiKey(),
    });

    // Configuration for image generation
    const config = {
      responseModalities: [
        'IMAGE',  // Request image output
        'TEXT',   // Also allow text responses
      ],
    };

    // CRITICAL: Use full model path to ensure stable version is called
    // The SDK was internally converting 'gemini-2.5-flash-image' to 'gemini-2.5-flash-image-preview'
    // Using 'models/' prefix forces the SDK to use the exact stable version
    const model = 'models/gemini-2.5-flash-image';

    // Prepare the content with the prompt
    const contents = [
      {
        role: 'user',
        parts: [
          {
            text: prompt,
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: imageData,
            },
          },
        ],
      },
    ];

    console.log('[IMAGE CLIENT] Calling Gemini 2.5 Flash Image API...');
    console.log('[IMAGE CLIENT] Model name:', model);
    console.log('[IMAGE CLIENT] Config:', JSON.stringify(config));

    // Generate content stream
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    // Process the stream to extract image data
    let generatedImageData = null;
    let generatedMimeType = null;
    let textResponse = '';
    let chunkCount = 0;

    console.log('[IMAGE CLIENT] Processing response stream...');

    for await (const chunk of response) {
      chunkCount++;
      
      // Check if chunk has valid structure
      if (!chunk.candidates || !chunk.candidates[0] || !chunk.candidates[0].content || !chunk.candidates[0].content.parts) {
        continue;
      }

      const parts = chunk.candidates[0].content.parts;

      // Check each part for inline data (image) or text
      for (const part of parts) {
        if (part.inlineData) {
          // Found image data
          console.log('[IMAGE CLIENT] Found image data in chunk', chunkCount);
          generatedImageData = part.inlineData.data;
          generatedMimeType = part.inlineData.mimeType;
        } else if (part.text) {
          // Found text response
          textResponse += part.text;
        }
      }
    }

    console.log('[IMAGE CLIENT] Stream processing complete. Chunks processed:', chunkCount);

    // Validate that we received image data
    if (!generatedImageData) {
      console.error('[IMAGE CLIENT] No image data received from Gemini API');
      throw new Error('No image data returned from Gemini API. The model may have returned only text.');
    }

    console.log('[IMAGE CLIENT] Successfully generated image:', {
      mimeType: generatedMimeType,
      dataLength: generatedImageData.length,
      hasText: textResponse.length > 0
    });

    return {
      success: true,
      imageData: generatedImageData,  // Base64 encoded image
      mimeType: generatedMimeType,
      textResponse: textResponse.trim(),
      fileExtension: mime.getExtension(generatedMimeType || 'image/jpeg'),
    };

  } catch (error) {
    console.error('[IMAGE CLIENT] Image generation error:', error);

    // Provide specific error messages
    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key for image generation');
    }

    if (error.message?.includes('quota') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      throw new Error('Gemini API quota exceeded. Please try again later or upgrade your plan.');
    }

    if (error.message?.includes('INVALID_ARGUMENT')) {
      throw new Error('Invalid image data or prompt provided');
    }

    // Re-throw with more context
    throw new Error(`Image generation failed: ${error.message}`);
  }
}

/**
 * Save generated image to buffer (for potential file system operations)
 * @param {string} base64Data - Base64 encoded image data
 * @returns {Buffer} Image buffer
 */
export function imageDataToBuffer(base64Data) {
  return Buffer.from(base64Data, 'base64');
}

/**
 * Validate image generation parameters
 * @param {Object} params - Parameters to validate
 * @returns {Object} Validation result
 */
export function validateImageGenerationParams({ prompt, imageData, mimeType }) {
  const errors = [];

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    errors.push('Prompt is required and must be a non-empty string');
  }

  if (!imageData || typeof imageData !== 'string') {
    errors.push('Image data is required and must be a base64 string');
  }

  if (!mimeType || typeof mimeType !== 'string') {
    errors.push('MIME type is required');
  } else if (!mimeType.startsWith('image/')) {
    errors.push('MIME type must be an image type (e.g., image/jpeg, image/png)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

