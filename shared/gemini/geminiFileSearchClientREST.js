/**
 * Gemini File Search Client (REST API)
 * 
 * PURPOSE: Provides RAG using Gemini's File Search REST API with PDF files.
 * 
 * CRITICAL: File Search ONLY works with PDF files, NOT markdown!
 * 
 * REST API ENDPOINTS:
 * - POST /v1beta/fileSearchStores - Create file search store
 * - POST /v1beta/fileSearchStores/{store}/files:upload - Upload PDF
 * - POST /v1beta/models/{model}:generateContent - Query with File Search tool
 * 
 * DEPENDENCIES:
 * - Built-in fetch (Node.js 18+) or node-fetch
 */

import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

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
 * Make REST API call to Gemini
 * @param {string} endpoint - API endpoint path
 * @param {Object} options - Fetch options
 * @returns {Promise<Object>} API response
 */
async function callGeminiAPI(endpoint, options = {}) {
  const apiKey = getGeminiApiKey();
  const url = `${API_BASE}/${endpoint}?key=${apiKey}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers
    }
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${error}`);
  }

  return await response.json();
}

/**
 * Get or create File Search Store
 * @returns {Promise<string>} Store name/ID
 */
export async function getOrCreateFileSearchStore() {
  try {
    console.log('[FILE-SEARCH] Getting/creating File Search Store...');

    // Check if store already exists in environment
    const existingStoreName = process.env.STYLE_GUIDES_STORE_NAME;

    if (existingStoreName) {
      console.log('[FILE-SEARCH] Using existing store:', existingStoreName);

      // Verify store exists
      try {
        await callGeminiAPI(`fileSearchStores/${existingStoreName}`);
        console.log('[FILE-SEARCH] Store verified');
        return existingStoreName;
      } catch (error) {
        console.warn('[FILE-SEARCH] Store in env not found, creating new one');
      }
    }

    // Create new store
    console.log('[FILE-SEARCH] Creating new File Search Store...');
    const result = await callGeminiAPI('fileSearchStores', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        displayName: `Style Guides - ${new Date().toISOString().split('T')[0]}`
      })
    });

    const storeName = result.name;
    console.log('[FILE-SEARCH] ✅ Store created:', storeName);
    console.log('[FILE-SEARCH] ⚠️  Add to .env: STYLE_GUIDES_STORE_NAME=' + storeName);

    return storeName;
  } catch (error) {
    console.error('[FILE-SEARCH] Error creating store:', error.message);
    throw new Error(`Failed to get/create File Search Store: ${error.message}`);
  }
}

/**
 * Upload PDF to File Search Store
 * @param {string} filePath - Local path to PDF file
 * @param {string} storeName - File Search Store name
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Upload result
 */
export async function uploadToFileSearchStore(filePath, storeName, options = {}) {
  try {
    // Validate file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Validate file is PDF
    if (!filePath.toLowerCase().endsWith('.pdf')) {
      throw new Error(`File Search only supports PDF files. Got: ${filePath}`);
    }

    const fileStats = fs.statSync(filePath);
    const fileSizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);

    console.log('[FILE-SEARCH] Uploading PDF:', {
      path: filePath,
      size: fileSizeMB + ' MB',
      store: storeName
    });

    // Validate file size (max 100MB)
    if (fileStats.size > 100 * 1024 * 1024) {
      throw new Error(`File too large: ${fileSizeMB}MB (max 100MB)`);
    }

    const displayName = options.displayName || path.basename(filePath, '.pdf');

    // Step 1: Upload file to Files API first
    console.log('[FILE-SEARCH] Step 1: Uploading file to Files API...');
    const fileData = fs.readFileSync(filePath);
    const formData = new FormData();
    formData.append('file', fileData, {
      filename: path.basename(filePath),
      contentType: 'application/pdf'
    });

    const apiKey = getGeminiApiKey();
    const uploadUrl = `${API_BASE}/files?key=${apiKey}`;

    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders()
    });

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      throw new Error(`File upload failed: ${error}`);
    }

    const uploadedFile = await uploadResponse.json();
    console.log('[FILE-SEARCH] ✅ File uploaded:', JSON.stringify(uploadedFile));

    // Extract file name from response
    const fileName = uploadedFile.file?.name || uploadedFile.name;
    if (!fileName) {
      throw new Error('File upload succeeded but no file name returned');
    }

    // Step 2: Import file to File Search Store
    console.log('[FILE-SEARCH] Step 2: Importing to File Search Store...');
    console.log('[FILE-SEARCH] Using file name:', fileName);
    
    const importResult = await callGeminiAPI(`${storeName}:importFiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        files: [{
          name: fileName,
          displayName: displayName
        }]
      })
    });

    console.log('[FILE-SEARCH] ✅ File indexed successfully');

    return {
      success: true,
      fileName: displayName,
      fileSize: fileSizeMB + ' MB',
      storeName: storeName,
      fileUri: uploadedFile.name
    };

  } catch (error) {
    console.error('[FILE-SEARCH] Upload error:', error.message);
    throw new Error(`Failed to upload file: ${error.message}`);
  }
}

/**
 * Query File Search Store with AI + citations
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} Response with text and citations
 */
export async function queryWithFileSearch(params) {
  try {
    const {
      prompt,
      storeName,
      imageData,
      mimeType,
      model = 'gemini-2.5-flash'
    } = params;

    console.log('[FILE-SEARCH] Querying with model:', model);

    // Build content parts
    const contentParts = [{ text: prompt }];

    // Add image if provided
    if (imageData && mimeType) {
      contentParts.push({
        inlineData: {
          mimeType: mimeType,
          data: imageData
        }
      });
    }

    // Make generateContent call with File Search tool
    const result = await callGeminiAPI(`models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: contentParts
        }],
        tools: [{
          fileSearch: {
            fileSearchStoreNames: [storeName]
          }
        }]
      })
    });

    // Extract response
    const candidate = result.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text || '';

    // Extract grounding metadata (citations)
    const groundingMetadata = candidate?.groundingMetadata || {};
    const citations = groundingMetadata.fileSearchResults || [];

    console.log('[FILE-SEARCH] Query successful:', {
      responseLength: text.length,
      citationCount: citations.length
    });

    return {
      text: text,
      citations: citations,
      groundingMetadata: groundingMetadata,
      model: model
    };

  } catch (error) {
    console.error('[FILE-SEARCH] Query error:', error.message);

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
 * @returns {Promise<Array>} List of documents
 */
export async function listFilesInStore(storeName) {
  try {
    const storeId = storeName.split('/').pop();
    const result = await callGeminiAPI(`fileSearchStores/${storeId}/files`);

    const files = result.files || [];
    console.log('[FILE-SEARCH] Files in store:', files.length);

    return files;
  } catch (error) {
    console.error('[FILE-SEARCH] Error listing files:', error.message);
    throw new Error(`Failed to list files: ${error.message}`);
  }
}

/**
 * Delete File Search Store (cleanup)
 * @param {string} storeName - File Search Store name
 * @returns {Promise<boolean>} Success status
 */
export async function deleteFileSearchStore(storeName) {
  try {
    console.log('[FILE-SEARCH] Deleting store:', storeName);

    await callGeminiAPI(`fileSearchStores/${storeName}`, {
      method: 'DELETE'
    });

    console.log('[FILE-SEARCH] ✅ Store deleted');
    return true;
  } catch (error) {
    console.error('[FILE-SEARCH] Delete error:', error.message);
    throw new Error(`Failed to delete store: ${error.message}`);
  }
}
