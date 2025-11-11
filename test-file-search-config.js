/**
 * File Search Configuration Validator
 * 
 * Run this script to verify your file search setup before testing
 */

import { 
  validateFileSearchConfig, 
  isFileSearchEnabled,
  logFileSearchStatus 
} from './shared/tools/fileSearchTool.js';

console.log('='.repeat(60));
console.log('FILE SEARCH CONFIGURATION VALIDATOR');
console.log('='.repeat(60));

// Log detailed status
logFileSearchStatus();

console.log('\n' + '='.repeat(60));

// Check configuration
const config = validateFileSearchConfig();

if (config.isValid) {
  console.log('✅ File Search is PROPERLY CONFIGURED');
  console.log('\nConfiguration Details:');
  console.log('  Store Name:', config.storeName);
  console.log('  API Key Set:', config.hasApiKey ? 'Yes' : 'No');
  console.log('  Enabled:', isFileSearchEnabled() ? 'Yes' : 'No');
  
  console.log('\n✅ Ready to test style recommendations!');
  console.log('\nNext steps:');
  console.log('  1. Start the backend: npm run server');
  console.log('  2. Upload an image in Style Check');
  console.log('  3. Watch for these log messages:');
  console.log('     - [GEMINI-CLIENT] JSON mode disabled to allow file search tool usage');
  console.log('     - [GEMINI-CLIENT] Extracted X citations from grounding metadata');
  console.log('     - [STYLE-RECS] Success: { citationCount: X }');
  
} else {
  console.log('❌ File Search is NOT CONFIGURED');
  console.log('\nConfiguration Errors:');
  config.errors.forEach(error => {
    console.log('  ❌', error);
  });
  
  console.log('\n⚠️  File Search will be disabled until configuration is fixed.');
  console.log('\nTo fix:');
  console.log('  1. Set STYLE_GUIDES_STORE_NAME in your .env file');
  console.log('  2. Set GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY');
  console.log('  3. Run: node scripts/upload-style-guides.js (if you haven\'t already)');
}

console.log('\n' + '='.repeat(60));
