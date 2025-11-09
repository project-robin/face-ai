/**
 * Style Guides Upload Script
 * 
 * PURPOSE: Admin script to upload style guide PDFs to Gemini File Search
 * USAGE: node scripts/upload-style-guides.js
 * 
 * PREREQUISITES:
 * 1. Style guide files in /style-guides directory
 * 2. GEMINI_API_KEY in environment
 * 3. @google/genai package installed
 */

import { 
  getOrCreateFileSearchStore, 
  uploadToFileSearchStore,
  listFilesInStore 
} from '../shared/gemini/geminiFileSearchClient.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES Module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from backend/.env
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

// Style guides directory (create this and add your PDFs)
const GUIDES_DIR = path.resolve(__dirname, '..', 'style-guides folder');

// Auto-detect all markdown files in the directory
let STYLE_GUIDES = [];
try {
  const files = fs.readdirSync(GUIDES_DIR).filter(f => f.endsWith('.md'));
  STYLE_GUIDES = files.map(filename => ({
    filename: filename,
    displayName: filename.replace('.md', ''),
    description: `Style guide: ${filename.replace('.md', '')}`
  }));
} catch (error) {
  console.warn('Could not auto-detect files, using default list');
  // Fallback to expected files
  STYLE_GUIDES = [
    {
      filename: 'Hairstyle Guide.md',
      displayName: 'Hairstyle Guide - Face Shape Recommendations',
      description: 'Comprehensive hairstyle recommendations'
    },
    {
      filename: 'Clothing Style Guide.md',
      displayName: 'Clothing Style Guide',
      description: 'Clothing recommendations for different body types'
    },
    {
      filename: 'Color Theory Guide.md',
      displayName: 'Color Theory Guide',
      description: 'Color coordination principles'
    },
    {
      filename: 'Accessory Matching Guide.md',
      displayName: 'Accessory Matching Guide',
      description: 'Accessory coordination principles'
    }
  ];
}

/**
 * Validate environment and prerequisites
 */
function validateEnvironment() {
  console.log('\n🔍 Validating environment...\n');
  
  // Check API key
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY not found in environment');
    console.error('   Set it in .env or backend/.env file');
    process.exit(1);
  }
  console.log('✅ API key found');
  
  // Check guides directory
  if (!fs.existsSync(GUIDES_DIR)) {
    console.log('📁 Creating style-guides directory...');
    fs.mkdirSync(GUIDES_DIR, { recursive: true });
    console.log('✅ Created:', GUIDES_DIR);
    console.log('⚠️  Please add your style guide PDFs to this directory');
    console.log('');
    process.exit(0);
  }
  console.log('✅ Style guides directory exists');
  
  // Check for guide files
  const availableFiles = fs.readdirSync(GUIDES_DIR);
  console.log('\n📚 Available files in', GUIDES_DIR + ':');
  availableFiles.forEach(file => {
    const stats = fs.statSync(path.join(GUIDES_DIR, file));
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`   - ${file} (${sizeMB} MB)`);
  });
  
  if (availableFiles.length === 0) {
    console.log('\n⚠️  No files found. Please add PDF/TXT style guides to:');
    console.log('   ' + GUIDES_DIR);
    process.exit(0);
  }
  
  console.log('');
}

/**
 * Upload all style guides
 */
async function uploadAllGuides() {
  try {
    console.log('🚀 Starting style guides upload...\n');
    
    // Step 1: Get or create File Search Store
    console.log('📦 Step 1: Getting File Search Store...');
    const storeName = await getOrCreateFileSearchStore();
    console.log('✅ Store ready:', storeName);
    console.log('');
    
    // Step 2: Check what's already uploaded
    console.log('📋 Step 2: Checking existing files...');
    const existingFiles = await listFilesInStore(storeName);
    console.log(`Found ${existingFiles.length} files already in store`);
    console.log('');
    
    // Step 3: Upload each guide
    console.log('📤 Step 3: Uploading guides...\n');
    
    const results = {
      success: [],
      skipped: [],
      failed: []
    };
    
    for (const guide of STYLE_GUIDES) {
      const filePath = path.join(GUIDES_DIR, guide.filename);
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        console.log(`⏭️  Skipping ${guide.filename} (file not found)`);
        results.skipped.push(guide.filename);
        continue;
      }
      
      try {
        console.log(`📄 Uploading: ${guide.displayName}`);
        console.log(`   File: ${guide.filename}`);
        console.log(`   Description: ${guide.description}`);
        
        const uploadResult = await uploadToFileSearchStore(
          filePath,
          storeName,
          {
            displayName: guide.displayName,
            chunkingConfig: {
              maxTokensPerChunk: 200, // Optimal for style guides
              maxOverlapTokens: 20    // Good context preservation
            }
          }
        );
        
        console.log(`   ✅ Success: ${uploadResult.fileSize}`);
        results.success.push(guide.filename);
        console.log('');
        
      } catch (error) {
        console.error(`   ❌ Failed: ${error.message}`);
        results.failed.push({ file: guide.filename, error: error.message });
        console.log('');
      }
    }
    
    // Step 4: Summary
    console.log('═'.repeat(60));
    console.log('📊 UPLOAD SUMMARY');
    console.log('═'.repeat(60));
    console.log(`✅ Successfully uploaded: ${results.success.length}`);
    if (results.success.length > 0) {
      results.success.forEach(file => console.log(`   - ${file}`));
    }
    
    console.log(`\n⏭️  Skipped: ${results.skipped.length}`);
    if (results.skipped.length > 0) {
      results.skipped.forEach(file => console.log(`   - ${file}`));
    }
    
    console.log(`\n❌ Failed: ${results.failed.length}`);
    if (results.failed.length > 0) {
      results.failed.forEach(item => console.log(`   - ${item.file}: ${item.error}`));
    }
    
    console.log('\n' + '═'.repeat(60));
    
    // Step 5: Next steps
    if (results.success.length > 0) {
      console.log('\n🎉 SUCCESS! Your style guides are now indexed.\n');
      console.log('📝 NEXT STEPS:');
      console.log('1. Add to your .env file:');
      console.log(`   STYLE_GUIDES_STORE_NAME=${storeName}`);
      console.log('');
      console.log('2. Test the File Search:');
      console.log('   node scripts/test-file-search.js');
      console.log('');
      console.log('3. Deploy your API endpoints:');
      console.log('   - api/style-recommendations.js');
      console.log('   - Frontend integration in Phase 2');
      console.log('');
    } else if (results.skipped.length > 0) {
      console.log('\n⚠️  No files were uploaded.');
      console.log('\n📝 ACTION REQUIRED:');
      console.log('Add PDF or TXT style guides to:');
      console.log(`   ${GUIDES_DIR}`);
      console.log('');
      console.log('Expected files:');
      STYLE_GUIDES.forEach(guide => {
        console.log(`   - ${guide.filename}`);
      });
      console.log('');
    }
    
  } catch (error) {
    console.error('\n❌ UPLOAD FAILED:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('');
  console.log('═'.repeat(60));
  console.log('📚 STYLE GUIDES UPLOAD SCRIPT');
  console.log('═'.repeat(60));
  
  validateEnvironment();
  
  await uploadAllGuides();
  
  console.log('✨ Done!\n');
}

// Run script
main().catch(error => {
  console.error('\n💥 Unexpected error:', error);
  process.exit(1);
});
