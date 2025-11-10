/**
 * File Search Tool Configuration
 * 
 * PURPOSE: Centralized management of Gemini File Search tool configuration
 * USAGE: Import and use createFileSearchTool() to get tool config for Gemini API
 * 
 * ARCHITECTURE:
 * - Single source of truth for file search store configuration
 * - Environment validation to catch configuration issues early
 * - Consistent tool structure across all API calls
 * 
 * DEPENDENCIES:
 * - Environment: STYLE_GUIDES_STORE_NAME (required)
 * - Environment: GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY (required)
 */

/**
 * Create file search tool configuration for Gemini API
 * @param {string|null} storeName - Optional store name override (uses env var if not provided)
 * @returns {Object} Tool configuration object for Gemini API
 * @throws {Error} If STYLE_GUIDES_STORE_NAME is not configured
 * 
 * @example
 * const tool = createFileSearchTool();
 * // Returns: { fileSearch: { fileSearchStoreNames: ['fileSearchStores/...'] } }
 */
export function createFileSearchTool(storeName = null) {
  const store = storeName || process.env.STYLE_GUIDES_STORE_NAME;
  
  if (!store) {
    throw new Error(
      'File Search Store not configured. Set STYLE_GUIDES_STORE_NAME in environment variables. ' +
      'Run: node scripts/upload-style-guides.js to create a store.'
    );
  }
  
  console.log('[FILE-SEARCH-TOOL] Using store:', store);
  
  return {
    fileSearch: {
      fileSearchStoreNames: [store]
    }
  };
}

/**
 * Validate file search configuration
 * @returns {Object} Validation result with isValid flag and error details
 * 
 * @example
 * const config = validateFileSearchConfig();
 * if (!config.isValid) {
 *   console.error('Configuration errors:', config.errors);
 * }
 */
export function validateFileSearchConfig() {
  const storeName = process.env.STYLE_GUIDES_STORE_NAME;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  const errors = [];
  
  if (!storeName) {
    errors.push('STYLE_GUIDES_STORE_NAME not set in environment');
  }
  
  if (!apiKey) {
    errors.push('GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY not set in environment');
  }
  
  // Validate store name format
  if (storeName && !storeName.startsWith('fileSearchStores/')) {
    errors.push('STYLE_GUIDES_STORE_NAME must start with "fileSearchStores/"');
  }
  
  return {
    isValid: errors.length === 0,
    storeName: storeName || null,
    hasApiKey: !!apiKey,
    errors: errors
  };
}

/**
 * Get the configured file search store name
 * @returns {string|null} Store name or null if not configured
 */
export function getFileSearchStore() {
  return process.env.STYLE_GUIDES_STORE_NAME || null;
}

/**
 * Check if file search is enabled
 * @returns {boolean} True if file search is enabled and properly configured
 */
export function isFileSearchEnabled() {
  // Check if explicitly disabled
  if (process.env.FILE_SEARCH_ENABLED === 'false') {
    return false;
  }
  
  // Check if store is configured
  const storeName = process.env.STYLE_GUIDES_STORE_NAME;
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  return !!(storeName && apiKey);
}

/**
 * Log file search configuration status
 * Useful for debugging and startup diagnostics
 */
export function logFileSearchStatus() {
  const config = validateFileSearchConfig();
  
  console.log('[FILE-SEARCH-TOOL] Configuration Status:');
  console.log('  - Enabled:', isFileSearchEnabled());
  console.log('  - Valid:', config.isValid);
  console.log('  - Store:', config.storeName || 'NOT SET');
  console.log('  - API Key:', config.hasApiKey ? 'SET' : 'NOT SET');
  
  if (config.errors.length > 0) {
    console.warn('[FILE-SEARCH-TOOL] Configuration Errors:');
    config.errors.forEach(error => {
      console.warn('  - ' + error);
    });
  }
}
