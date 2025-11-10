/**
 * @deprecated This file is deprecated. Use shared/gemini/geminiClient.js instead.
 * 
 * MIGRATION GUIDE:
 * - Old: queryWithFileSearch({ prompt, storeName, imageData, mimeType })
 * - New: generateWithFileSearch({ prompt, imageData, mimeType, enableFileSearch: true })
 * 
 * The new unified client passes file search as a TOOL to the model (not a separate API call),
 * enabling automatic retrieval and citation in a single API call.
 * 
 * This file is kept for backward compatibility only and will be removed in the next major version.
 * 
 * ---
 * 
 * Gemini File Search Client (REST API)
 * 
 * PURPOSE: Provides RAG (Retrieval Augmented Generation) capabilities using Gemini's
 *          File Search REST API. Enables semantic search across uploaded style guides (PDFs).
 * 
 * ARCHITECTURE:
 * - Uses Gemini REST API directly (most reliable)
 * - File Search ONLY works with PDFs (not markdown)
 * - Separate from Vercel AI SDK (used for structured outputs)
 * - Complements geminiClientSDK.js (doesn't replace it)
 * 
 * SUPPORTED MODELS:
 * - gemini-2.5-pro (best quality, slower)
 * - gemini-2.5-flash (recommended - fast + quality)
 * 
 * SUPPORTED FILE TYPES:
 * - ✅ PDF files ONLY
 * - ❌ Markdown files NOT supported by File Search
 * 
 * DEPENDENCIES:
 * - @google/genai (for Gemini File Search API)
 *
 * ENVIRONMENT VARIABLES:
 * - GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY (required)
 * - STYLE_GUIDES_STORE_NAME (optional - will be created if not exists)
 * - FILE_SEARCH_MODEL (optional - defaults to gemini-2.5-flash)
 */

// Log deprecation warning
console.warn('[DEPRECATED] geminiFileSearchClient.js is deprecated. Use geminiClient.js instead.');
console.warn('[DEPRECATED] Migration: queryWithFileSearch() → generateWithFileSearch()');
console.warn('[DEPRECATED] This file will be removed in the next major version.');

import fs from 'fs';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Get Gemini API key from environment
 * Matches pattern from geminiClientSDK.js for consistency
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
 * Get or create File Search Store
 * @returns {Promise<string>} Store name/ID
 */
export async function getOrCreateFileSearchStore() {
  try {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    
    // Check if store already exists in environment
    const existingStoreName = process.env.STYLE_GUIDES_STORE_NAME;
    
    if (existingStoreName) {
      console.log('[FILE-SEARCH] Using existing store:', existingStoreName);
      
      // Verify store exists
      try {
        const store = await client.fileSearchStores.get(existingStoreName);
        console.log('[FILE-SEARCH] Store verified:', store.displayName);
        return existingStoreName;
      } catch (error) {
        console.warn('[FILE-SEARCH] Store in env not found, creating new one');
      }
    }
    
    // Create new store
    console.log('[FILE-SEARCH] Creating new File Search Store...');
    const store = await client.fileSearchStores.create({
      config: {
        display_name: `Style Guides - ${new Date().toISOString().split('T')[0]}`
      }
    });
    
    console.log('[FILE-SEARCH] ✅ Store created:', store.name);
    console.log('[FILE-SEARCH] ⚠️  Add to .env: STYLE_GUIDES_STORE_NAME=' + store.name);
    
    return store.name;
  } catch (error) {
    console.error('[FILE-SEARCH] Error creating store:', error);
    throw new Error(`Failed to get/create File Search Store: ${error.message}`);
  }
}

/**
 * Upload a file to File Search Store
 * @param {string} filePath - Local path to file (PDF, TXT, etc.)
 * @param {string} storeName - File Search Store name
 * @param {Object} options - Upload options
 * @param {string} options.displayName - Display name for citations (defaults to filename)
 * @param {Object} options.chunkingConfig - Custom chunking configuration
 * @returns {Promise<Object>} Upload result with operation details
 */
export async function uploadToFileSearchStore(filePath, storeName, options = {}) {
  try {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    
    // Validate file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    const fileStats = fs.statSync(filePath);
    const fileSizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);
    
    console.log('[FILE-SEARCH] Uploading file:', {
      path: filePath,
      size: fileSizeMB + ' MB',
      store: storeName
    });
    
    // Validate file size (max 100MB per file)
    if (fileStats.size > 100 * 1024 * 1024) {
      throw new Error(`File too large: ${fileSizeMB}MB (max 100MB)`);
    }
    
    const displayName = options.displayName || path.basename(filePath);
    
    // Configure chunking if provided
    const config = {
      display_name: displayName
    };
    
    if (options.chunkingConfig) {
      config.chunking_config = {
        white_space_config: {
          max_tokens_per_chunk: options.chunkingConfig.maxTokensPerChunk || 200,
          max_overlap_tokens: options.chunkingConfig.maxOverlapTokens || 20
        }
      };
    }
    
    // Upload and import file
    const operation = await client.fileSearchStores.uploadToFileSearchStore({
      file: filePath,
      file_search_store_name: storeName,
      config: config
    });
    
    console.log('[FILE-SEARCH] Upload initiated, waiting for indexing...');
    
    // Wait for operation to complete (indexing + embedding)
    let completed = false;
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes max
    
    while (!completed && attempts < maxAttempts) {
      const status = await client.operations.get(operation);
      
      if (status.done) {
        completed = true;
        console.log('[FILE-SEARCH] ✅ File indexed successfully:', displayName);
        return {
          success: true,
          fileName: displayName,
          fileSize: fileSizeMB + ' MB',
          storeName: storeName,
          operation: status
        };
      }
      
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s
      attempts++;
      
      if (attempts % 6 === 0) { // Every 30s
        console.log('[FILE-SEARCH] Still indexing... (' + (attempts * 5) + 's)');
      }
    }
    
    if (!completed) {
      throw new Error('Upload timeout - indexing took too long (>5 minutes)');
    }
    
  } catch (error) {
    console.error('[FILE-SEARCH] Upload error:', error);
    throw new Error(`Failed to upload file: ${error.message}`);
  }
}

/**
 * Query File Search Store with AI + citations
 * @param {Object} params - Query parameters
 * @param {string} params.prompt - User prompt/question
 * @param {string} params.storeName - File Search Store name
 * @param {string} params.imageData - Optional base64 image data
 * @param {string} params.mimeType - Optional image MIME type
 * @param {string} params.model - Model to use (default: gemini-2.5-flash)
 * @returns {Promise<Object>} Response with text and citations
 */
export async function queryWithFileSearch(params) {
  try {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    const modelName = params.model || process.env.FILE_SEARCH_MODEL || 'gemini-2.5-flash';
    
    console.log('[FILE-SEARCH] Querying with model:', modelName);
    
    const model = client.getGenerativeModel({
      model: modelName,
      tools: [{
        fileSearch: {
          fileSearchStoreNames: [params.storeName]
        }
      }]
    });
    
    // Build content parts
    const contentParts = [{ text: params.prompt }];
    
    // Add image if provided
    if (params.imageData && params.mimeType) {
      contentParts.push({
        inlineData: {
          mimeType: params.mimeType,
          data: params.imageData
        }
      });
    }
    
    // Generate content with File Search
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: contentParts }]
    });
    
    const response = result.response;
    const text = response.text();
    
    // Extract grounding metadata (citations)
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    
    const citations = groundingMetadata?.fileSearchResults || [];
    
    console.log('[FILE-SEARCH] Query successful:', {
      responseLength: text.length,
      citationCount: citations.length
    });
    
    return {
      text: text,
      citations: citations,
      groundingMetadata: groundingMetadata,
      model: modelName
    };
    
  } catch (error) {
    console.error('[FILE-SEARCH] Query error:', error);
    
    // Provide helpful error messages
    if (error.message?.includes('API key')) {
      throw new Error('Invalid Gemini API key');
    }
    
    if (error.message?.includes('quota')) {
      throw new Error('Gemini API quota exceeded. Please try again later.');
    }
    
    if (error.message?.includes('not found')) {
      throw new Error('File Search Store not found. Please upload guides first.');
    }
    
    throw new Error(`Query failed: ${error.message}`);
  }
}

/**
 * List all files in a File Search Store
 * @param {string} storeName - File Search Store name
 * @returns {Promise<Array>} List of documents in store
 */
export async function listFilesInStore(storeName) {
  try {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    
    const documents = await client.fileSearchStores.listDocuments(storeName);
    
    console.log('[FILE-SEARCH] Files in store:', documents.length);
    
    return documents;
  } catch (error) {
    console.error('[FILE-SEARCH] Error listing files:', error);
    throw new Error(`Failed to list files: ${error.message}`);
  }
}

/**
 * Delete File Search Store (cleanup)
 * @param {string} storeName - File Search Store name
 * @param {boolean} force - Force delete even if not empty
 * @returns {Promise<boolean>} Success status
 */
export async function deleteFileSearchStore(storeName, force = false) {
  try {
    const client = new GoogleGenerativeAI(getGeminiApiKey());
    
    console.log('[FILE-SEARCH] Deleting store:', storeName);
    
    await client.fileSearchStores.delete({
      name: storeName,
      config: { force: force }
    });
    
    console.log('[FILE-SEARCH] ✅ Store deleted');
    
    return true;
  } catch (error) {
    console.error('[FILE-SEARCH] Delete error:', error);
    throw new Error(`Failed to delete store: ${error.message}`);
  }
}
