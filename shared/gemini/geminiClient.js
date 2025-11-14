/**
 * Unified Gemini Client with File Search Integration
 * 
 * PURPOSE: Single, consistent interface for Gemini API calls with automatic file search grounding
 * REPLACES: Scattered file search implementations (geminiFileSearchClient.js, geminiFileSearchClientREST.js)
 * 
 * ARCHITECTURE:
 * - Uses @google/genai SDK for native file search tool support
 * - Automatic grounding with citations when file search is enabled
 * - Single API call (not two separate calls)
 * - Proper extraction of grounding metadata
 * 
 * KEY DIFFERENCE FROM OLD APPROACH:
 * OLD: queryWithFileSearch() + callGeminiAnalysis() = 2 API calls
 * NEW: generateWithFileSearch() = 1 API call with tool
 * 
 * DEPENDENCIES:
 * - @google/genai (Google Generative AI SDK)
 * - shared/tools/fileSearchTool.js (tool configuration)
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { createFileSearchTool, isFileSearchEnabled } from '../tools/fileSearchTool.js';

/**
 * Get Gemini API key from environment
 * Supports both standard names for compatibility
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
 * Extract JSON from text that may contain markdown, extra text, or formatting
 * Handles various formats:
 * - Pure JSON
 * - Text with ```json ... ``` blocks
 * - Text with ``` ... ``` blocks
 * - Text before/after JSON
 * 
 * @param {string} text - Raw text from model
 * @returns {Object} Parsed JSON object
 * @throws {Error} If no valid JSON found
 */
function extractJSON(text) {
  const cleanText = text.trim();
  
  // Try 1: Direct JSON parse (fastest path)
  try {
    return JSON.parse(cleanText);
  } catch (e) {
    // Continue to more robust extraction
  }
  
  // Try 2: Extract from markdown code blocks
  // Match ```json ... ``` or ``` ... ```
  const codeBlockRegex = /```(?:json)?\s*\n?([\s\S]*?)\n?```/;
  const codeBlockMatch = cleanText.match(codeBlockRegex);
  
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch (e) {
      // Continue to next method
    }
  }
  
  // Try 3: Find JSON object by looking for { ... } patterns
  // This handles cases where text appears before the JSON
  const jsonObjectRegex = /\{[\s\S]*\}/;
  const jsonMatch = cleanText.match(jsonObjectRegex);
  
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (e) {
      // Continue to next method
    }
  }
  
  // Try 4: Look for lines starting with { and ending with }
  const lines = cleanText.split('\n');
  let jsonStart = -1;
  let jsonEnd = -1;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (jsonStart === -1 && line.startsWith('{')) {
      jsonStart = i;
    }
    if (jsonStart !== -1 && line.endsWith('}')) {
      jsonEnd = i;
      break;
    }
  }
  
  if (jsonStart !== -1 && jsonEnd !== -1) {
    const jsonText = lines.slice(jsonStart, jsonEnd + 1).join('\n');
    try {
      return JSON.parse(jsonText);
    } catch (e) {
      // Final attempt failed
    }
  }
  
  throw new Error('Could not extract valid JSON from response');
}

/**
 * Sleep for specified milliseconds
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry logic with exponential backoff for transient errors
 * @param {Function} fn - Async function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} baseDelay - Base delay in ms for exponential backoff
 * @returns {Promise<any>} Result from function
 */
async function retryWithBackoff(fn, maxRetries = 5, baseDelay = 2000) {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if error is retryable (503, 429, network errors)
      const isRetryable = 
        error.status === 503 || 
        error.status === 429 ||
        error.message?.includes('overloaded') ||
        error.message?.includes('temporarily unavailable') ||
        error.message?.includes('ECONNRESET') ||
        error.message?.includes('ETIMEDOUT');
      
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      
      // Calculate exponential backoff: baseDelay * 2^attempt
      // For 503 errors, use longer delays (up to 16s)
      const delayMultiplier = error.status === 503 ? 2 : 1;
      const delay = baseDelay * Math.pow(2, attempt) * delayMultiplier;
      console.log(`[GEMINI-CLIENT] Retry ${attempt + 1}/${maxRetries} after ${delay}ms (${error.status || error.message})`);
      
      await sleep(delay);
    }
  }
  
  throw lastError;
}

/**
 * Generate content with automatic file search grounding
 * 
 * This is the main entry point for all Gemini API calls that need file search.
 * The file search tool is passed directly to the model, enabling automatic
 * retrieval and citation in a single API call.
 * 
 * @param {Object} params - Generation parameters
 * @param {string} params.prompt - User prompt/question
 * @param {string} [params.imageData] - Base64 encoded image data (optional)
 * @param {string} [params.mimeType] - Image MIME type (optional, required if imageData provided)
 * @param {string} [params.model='gemini-2.5-flash'] - Model name
 * @param {string} [params.fallbackModel='gemini-1.5-flash'] - Fallback model if primary fails
 * @param {boolean} [params.enableFileSearch=true] - Enable file search tool
 * @param {number} [params.temperature=0.4] - Temperature for generation
 * @param {number} [params.maxTokens=8192] - Maximum tokens to generate
 * @returns {Promise<Object>} Response with text, grounding metadata, and usage stats
 * 
 * @example
 * const result = await generateWithFileSearch({
 *   prompt: 'What hairstyles work for oval faces?',
 *   enableFileSearch: true
 * });
 * console.log('Response:', result.text);
 * console.log('Citations:', result.grounding.citations.length);
 */
export async function generateWithFileSearch(params) {
  const {
    prompt,
    imageData,
    mimeType,
    model = 'gemini-2.5-flash',
    fallbackModel = 'gemini-1.5-flash',
    enableFileSearch = true,
    temperature = 0.1, // Lowered for deterministic JSON output
    maxTokens = 8192
  } = params;

  // Helper function to try generation with a specific model
  const tryGenerateWithModel = async (modelName) => {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    
    const modelConfig = { model: modelName };
    
    if (enableFileSearch && isFileSearchEnabled()) {
      try {
        modelConfig.tools = [createFileSearchTool()];
        console.log('[GEMINI-CLIENT] File search tool enabled');
      } catch (toolError) {
        console.warn('[GEMINI-CLIENT] File search tool configuration failed:', toolError.message);
        console.warn('[GEMINI-CLIENT] Continuing without file search');
      }
    } else {
      console.log('[GEMINI-CLIENT] File search disabled');
    }
    
    const geminiModel = client.getGenerativeModel(modelConfig);
    
    const contentParts = [{ text: prompt }];
    
    if (imageData && mimeType) {
      contentParts.push({ inlineData: { mimeType, data: imageData } });
      console.log('[GEMINI-CLIENT] Image included in request');
    }
    
    console.log('[GEMINI-CLIENT] Generating content with model:', modelName);
    const startTime = Date.now();

    // File Search Performance Optimization Strategy:
    // Token limits: File search needs more tokens for citations/grounding
    // CRITICAL: Combined analysis needs 16384 tokens to avoid MAX_TOKENS truncation
    const generationConfig = {
      temperature,
      maxOutputTokens: maxTokens || 16384 // Ensure sufficient tokens for complete response
    };
    
    // Only enable JSON mode when file search is DISABLED
    // When file search is enabled, we parse response with extractJSON()
    if (!enableFileSearch || !modelConfig.tools) {
      generationConfig.response_mime_type = 'application/json';
      console.log('[GEMINI-CLIENT] JSON mode enabled (file search disabled)');
    } else {
      console.log('[GEMINI-CLIENT] File search enabled - using extractJSON() for parsing');
    }

    const result = await geminiModel.generateContent({
      contents: [{ role: 'user', parts: contentParts }],
      generationConfig
    });
    
    const duration = Date.now() - startTime;
    console.log(`[GEMINI-CLIENT] Generation completed in ${duration}ms`);
    
    const response = result.response;
    const candidate = response.candidates?.[0];
    
    if (!candidate) {
      throw new Error('No candidate response from model');
    }
    
    // Check for blocked content or empty responses
    const finishReason = candidate.finishReason;
    const safetyRatings = candidate.safetyRatings || [];
    const responseText = response.text() || '';
    
    // Log response metadata for debugging
    console.log('[GEMINI-CLIENT] Response metadata:', {
      finishReason,
      textLength: responseText.length,
      hasSafetyRatings: safetyRatings.length > 0
    });
    
    // Check if response was blocked or empty
    if (responseText.length === 0 || finishReason === 'SAFETY') {
      console.error('[GEMINI-CLIENT] Content blocked or empty response');
      console.error('[GEMINI-CLIENT] Finish reason:', finishReason);
      console.error('[GEMINI-CLIENT] Safety ratings:', JSON.stringify(safetyRatings, null, 2));
      
      // Provide specific error based on finish reason
      if (finishReason === 'SAFETY') {
        throw new Error('Content blocked by safety filters. The image or prompt may contain sensitive content.');
      } else if (finishReason === 'MAX_TOKENS') {
        throw new Error('Response exceeded maximum token limit. Please try with a smaller image.');
      } else if (finishReason === 'RECITATION') {
        throw new Error('Content blocked due to recitation concerns.');
      } else {
        throw new Error('Model returned empty response. This may be due to content policy restrictions.');
      }
    }
    
    const groundingMetadata = candidate.groundingMetadata || null;
    
    // Extract citations from grounding metadata
    // The structure can vary, so we check multiple possible locations
    const groundingChunks = groundingMetadata?.groundingChunks || [];
    const searchEntryPoint = groundingMetadata?.searchEntryPoint;
    const retrievalMetadata = groundingMetadata?.retrievalMetadata;
    
    console.log('[GEMINI-CLIENT] Response:', {
      textLength: responseText.length,
      hasGroundingMetadata: !!groundingMetadata,
      groundingChunksCount: groundingChunks.length,
      hasSearchEntryPoint: !!searchEntryPoint,
      hasRetrievalMetadata: !!retrievalMetadata
    });
    
    // Extract and parse JSON from response
    // Handle various formats: pure JSON, markdown-wrapped JSON, or text with JSON
    let parsedObject;
    try {
      parsedObject = extractJSON(responseText);
    } catch (e) {
      console.error('[GEMINI-CLIENT] FATAL: Failed to parse JSON response from model.', e.message);
      console.error('[GEMINI-CLIENT] Text preview:', responseText.substring(0, 500));
      throw new Error('Invalid JSON response from model.');
    }

    return {
      json: parsedObject, // Return the parsed object directly
      grounding: {
        metadata: groundingMetadata,
        chunks: groundingChunks,
        supports: groundingMetadata?.groundingSupports || [],
        searchEntryPoint: searchEntryPoint,
        retrievalMetadata: retrievalMetadata
      },
      usage: {
        promptTokens: response.usageMetadata?.promptTokenCount || 0,
        responseTokens: response.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: response.usageMetadata?.totalTokenCount || 0
      },
      model: modelName,
      duration
    };
  };

  // Try primary model with retries
  try {
    console.log(`[GEMINI-CLIENT] Attempting with primary model: ${model}`);
    return await retryWithBackoff(() => tryGenerateWithModel(model), 5, 2000);
  } catch (primaryError) {
    console.warn(`[GEMINI-CLIENT] Primary model ${model} failed after retries:`, primaryError.message);
    
    // If primary model fails with overload/503, try fallback model
    if (primaryError.status === 503 || primaryError.message?.includes('overloaded')) {
      console.log(`[GEMINI-CLIENT] Falling back to model: ${fallbackModel}`);
      try {
        return await retryWithBackoff(() => tryGenerateWithModel(fallbackModel), 3, 2000);
      } catch (fallbackError) {
        console.error(`[GEMINI-CLIENT] Fallback model ${fallbackModel} also failed:`, fallbackError.message);
        throw primaryError; // Throw original error for consistency
      }
    }
    
    throw primaryError;
  }
}



/**
 * Extract category from document title or content
 * @param {string} title - Document title
 * @param {string} excerpt - Text excerpt
 * @returns {string} Category: hairstyle, clothing, accessories, color, or general
 */
function detectCategory(title, excerpt) {
  const combined = `${title} ${excerpt}`.toLowerCase();
  
  // Priority order: most specific first
  if (/hairstyle|hair.?cut|hair.?style|bangs|layers|hair.?color|hair.?length/i.test(combined)) {
    return 'hairstyle';
  }
  if (/clothing|outfit|shirt|pant|dress|jacket|blazer|fashion|garment|top|bottom|wear/i.test(combined)) {
    return 'clothing';
  }
  if (/accessor|jewelry|watch|bag|shoe|belt|scarf|hat|glasses|necklace/i.test(combined)) {
    return 'accessories';
  }
  if (/color.?theory|color.?palette|skin.?tone|undertone|hue|shade|warm|cool|neutral/i.test(combined)) {
    return 'color';
  }
  
  return 'general';
}

/**
 * Map source title to clean, user-friendly name
 * @param {string} rawTitle - Raw title from grounding metadata
 * @param {string} category - Detected category
 * @returns {string} Clean source name
 */
function mapSourceTitle(rawTitle, category) {
  const title = rawTitle.toLowerCase();
  
  // Exact matches
  if (title.includes('hairstyle guide')) return 'Hairstyle Guide';
  if (title.includes('clothing style guide')) return 'Clothing Style Guide';
  if (title.includes('accessory matching guide')) return 'Accessory Matching Guide';
  if (title.includes('color theory guide')) return 'Color Theory Guide';
  
  // Fallback based on category
  const categoryMap = {
    'hairstyle': 'Hairstyle Guide',
    'clothing': 'Clothing Style Guide',
    'accessories': 'Accessory Matching Guide',
    'color': 'Color Theory Guide',
    'general': 'Style Guide'
  };
  
  return categoryMap[category] || 'Style Guide';
}

/**
 * Extract and format citations for database storage
 * 
 * Converts raw grounding metadata into a clean, structured format
 * suitable for saving to database and displaying to users.
 * Handles multiple possible metadata structures from Gemini API.
 * 
 * NOW WITH CATEGORY DETECTION to prevent citation mismatches.
 * 
 * @param {Object|null} groundingMetadata - Raw grounding metadata from Gemini response
 * @returns {Array<Object>} Array of formatted citation objects with categories
 * 
 * @example
 * const citations = extractCitations(result.grounding.metadata);
 * // Returns: [{ index: 1, source: 'Hairstyle Guide', category: 'hairstyle', excerpt: '...', relevanceScore: 0.95 }]
 */
export function extractCitations(groundingMetadata) {
  if (!groundingMetadata) {
    return [];
  }
  
  const citations = [];
  
  // Method 1: Check for fileSearchResults (legacy structure)
  if (groundingMetadata.fileSearchResults && Array.isArray(groundingMetadata.fileSearchResults)) {
    groundingMetadata.fileSearchResults.forEach((result, index) => {
      const document = result.document || {};
      const chunk = result.chunk || {};
      const rawTitle = document.displayName || document.name || '';
      const excerpt = chunk.text || '';
      
      // Detect category from content
      const category = detectCategory(rawTitle, excerpt);
      const source = mapSourceTitle(rawTitle, category);
      
      citations.push({
        index: index + 1,
        source: source,
        category: category,
        excerpt: excerpt.substring(0, 500),
        relevanceScore: result.score || 0,
        uri: document.uri || null,
        chunkId: chunk.id || null,
        rawTitle: rawTitle
      });
    });
  }
  
  // Method 2: Check for groundingChunks (current structure)
  if (groundingMetadata.groundingChunks && Array.isArray(groundingMetadata.groundingChunks)) {
    groundingMetadata.groundingChunks.forEach((chunk, index) => {
      const web = chunk.web || {};
      const retrievedContext = chunk.retrievedContext || {};
      const rawTitle = retrievedContext.title || web.title || '';
      const excerpt = retrievedContext.text || '';
      
      // Detect category from content
      const category = detectCategory(rawTitle, excerpt);
      const source = mapSourceTitle(rawTitle, category);
      
      citations.push({
        index: citations.length + 1,
        source: source,
        category: category,
        excerpt: excerpt.substring(0, 500),
        relevanceScore: 1.0, // No score available in this structure
        uri: retrievedContext.uri || web.uri || null,
        chunkId: null,
        rawTitle: rawTitle
      });
    });
  }
  
  // Method 3: Check for retrievalMetadata
  if (groundingMetadata.retrievalMetadata && !citations.length) {
    console.log('[GEMINI-CLIENT] Found retrievalMetadata, structure:', 
      Object.keys(groundingMetadata.retrievalMetadata));
  }
  
  console.log(`[GEMINI-CLIENT] Extracted ${citations.length} citations with categories:`, 
    citations.slice(0, 5).map(c => ({ source: c.source, category: c.category })));
  
  return citations;
}

/**
 * Format grounding metadata for database storage
 * 
 * Creates a clean, structured object suitable for saving to the
 * analysis_reports.analysis_data.groundingMetadata field.
 * 
 * @param {Object} groundingData - Grounding data from generateWithFileSearch response
 * @returns {Object} Formatted metadata object
 * 
 * @example
 * const metadata = formatGroundingMetadata(result.grounding);
 * // Save to database: analysis_data.groundingMetadata = metadata
 */
export function formatGroundingMetadata(groundingData) {
  const citations = extractCitations(groundingData.metadata);
  
  return {
    isGrounded: citations.length > 0,
    citationCount: citations.length,
    citations: citations,
    retrievedAt: new Date().toISOString(),
    chunks: groundingData.chunks?.length || 0,
    supports: groundingData.supports?.length || 0
  };
}

/**
 * Validate that a response is properly grounded
 * 
 * Checks if the response includes citations and meets quality thresholds.
 * Useful for quality assurance and monitoring.
 * 
 * @param {Object} result - Result from generateWithFileSearch
 * @param {Object} [options] - Validation options
 * @param {number} [options.minCitations=1] - Minimum required citations
 * @param {number} [options.minRelevance=0.5] - Minimum relevance score
 * @returns {Object} Validation result with isValid flag and details
 */
export function validateGrounding(result, options = {}) {
  const {
    minCitations = 1,
    minRelevance = 0.5
  } = options;
  
  const citations = extractCitations(result.grounding.metadata);
  const issues = [];
  
  if (citations.length < minCitations) {
    issues.push(`Expected at least ${minCitations} citations, got ${citations.length}`);
  }
  
  const lowRelevanceCitations = citations.filter(c => c.relevanceScore < minRelevance);
  if (lowRelevanceCitations.length > 0) {
    issues.push(`${lowRelevanceCitations.length} citations below relevance threshold ${minRelevance}`);
  }
  
  return {
    isValid: issues.length === 0,
    citationCount: citations.length,
    avgRelevance: citations.length > 0 
      ? citations.reduce((sum, c) => sum + c.relevanceScore, 0) / citations.length 
      : 0,
    issues: issues
  };
}

/**
 * Attempts to correct a malformed JSON string by sending it back to the model.
 * @param {string} malformedJson - The malformed JSON string.
 * @param {string} [model='gemini-2.5-flash'] - The model to use for correction.
 * @returns {Promise<string>} The corrected JSON string from the model.
 */
async function attemptJsonCorrection(malformedJson, model = 'gemini-2.5-flash') {
  console.warn('[GEMINI-CLIENT] Initial JSON parse failed. Attempting self-correction...');
  
  const client = new GoogleGenerativeAI(getGeminiApiKey());
  const geminiModel = client.getGenerativeModel({ model });

  const prompt = `The following text is not valid JSON. Please correct it and return ONLY the valid JSON object, with no extra text or markdown.

INVALID TEXT:
\`\`\`
${malformedJson}
\`\`\`

CORRECTED JSON:`;

  try {
    const result = await geminiModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 8192,
        response_mime_type: 'application/json',
      },
    });

    const correctedText = result.response.text();
    console.log('[GEMINI-CLIENT] Self-correction attempt completed.');
    return correctedText;
  } catch (correctionError) {
    console.error('[GEMINI-CLIENT] Self-correction API call failed:', correctionError);
    throw new Error('Failed to correct JSON response after initial parse failure.');
  }
}

/**
 * Parses JSON response from a model, with a retry mechanism for self-correction.
 * @param {string} text - The text response from the model.
 * @param {number} [maxRetries=1] - The maximum number of correction retries.
 * @returns {Promise<Object>} The parsed JSON object.
 * @throws {Error} If JSON parsing fails after all retries.
 */
export async function parseAndRetry(text, maxRetries = 1) {
  let attempts = 0;
  let currentText = text;

  while (attempts <= maxRetries) {
    try {
      // First, clean the text by removing markdown and trimming whitespace
      let cleanText = currentText.trim();
      if (cleanText.startsWith('```json')) {
        cleanText = cleanText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanText.startsWith('```')) {
        cleanText = cleanText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Attempt to parse the cleaned text
      return JSON.parse(cleanText);

    } catch (error) {
      attempts++;
      if (attempts > maxRetries) {
        console.error(`[GEMINI-CLIENT] Final JSON parse failed after ${maxRetries} retries.`);
        console.error('[GEMINI-CLIENT] Final text preview:', currentText.substring(0, 500));
        throw new Error(`Failed to parse model response as JSON after self-correction: ${error.message}`);
      }
      
      // If parsing fails, try to correct the text
      currentText = await attemptJsonCorrection(currentText);
    }
  }
}
