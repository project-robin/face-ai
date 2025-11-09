/**
 * Upload PDFs to Gemini File Search (REST API)
 * 
 * USAGE: node upload-pdfs-now.js
 * 
 * REQUIREMENTS:
 * - PDFs in "style-guides folder" directory
 * - GEMINI_API_KEY in backend/.env
 */

import { 
  getOrCreateFileSearchStore, 
  uploadToFileSearchStore,
  listFilesInStore 
} from './shared/gemini/geminiFileSearchClientREST.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables manually
const envPath = path.resolve(__dirname, 'backend/.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=:#]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      process.env[key] = value;
    }
  });
}

const GUIDES_DIR = path.resolve(__dirname, 'style-guides folder');

async function main() {
  try {
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('📚 UPLOADING PDF STYLE GUIDES TO GEMINI FILE SEARCH');
    console.log('═══════════════════════════════════════════════════════════════\n');

    // Validate environment
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error('❌ GEMINI_API_KEY not found');
      console.error('   Check backend/.env file');
      process.exit(1);
    }
    console.log('✅ API key found\n');

    // Check directory
    if (!fs.existsSync(GUIDES_DIR)) {
      console.error('❌ Directory not found:', GUIDES_DIR);
      process.exit(1);
    }

    // Find PDF files
    const pdfFiles = fs.readdirSync(GUIDES_DIR).filter(f => f.endsWith('.pdf'));

    if (pdfFiles.length === 0) {
      console.error('❌ No PDF files found in:', GUIDES_DIR);
      console.error('   File Search ONLY works with PDFs, not markdown!');
      process.exit(1);
    }

    console.log(`📄 Found ${pdfFiles.length} PDF files:\n`);
    pdfFiles.forEach(file => {
      const stats = fs.statSync(path.join(GUIDES_DIR, file));
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      console.log(`   - ${file} (${sizeMB} MB)`);
    });
    console.log('');

    // Step 1: Create/get File Search Store
    console.log('📦 Step 1: Getting File Search Store...');
    const storeName = await getOrCreateFileSearchStore();
    console.log('✅ Store ready:', storeName);
    console.log('');

    // Step 2: Check existing files
    console.log('📋 Step 2: Checking existing files...');
    try {
      const existingFiles = await listFilesInStore(storeName);
      console.log(`Found ${existingFiles.length} files already in store`);
    } catch (error) {
      console.log('No existing files or error checking:', error.message);
    }
    console.log('');

    // Step 3: Upload PDFs
    console.log('📤 Step 3: Uploading PDFs...\n');

    let successCount = 0;
    let failCount = 0;

    for (const pdfFile of pdfFiles) {
      const filePath = path.join(GUIDES_DIR, pdfFile);

      try {
        console.log(`📄 Uploading: ${pdfFile}`);

        const result = await uploadToFileSearchStore(
          filePath,
          storeName,
          {
            displayName: pdfFile.replace('.pdf', '')
          }
        );

        console.log(`   ✅ Success: ${result.fileSize}\n`);
        successCount++;

      } catch (error) {
        console.log(`   ❌ Failed: ${error.message}\n`);
        failCount++;
      }
    }

    // Summary
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('📊 UPLOAD SUMMARY');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log(`✅ Successfully uploaded: ${successCount}`);
    console.log(`❌ Failed: ${failCount}\n`);

    if (successCount > 0) {
      console.log('🎉 SUCCESS! Your PDF style guides are now indexed.\n');
      console.log('📝 NEXT STEPS:');
      console.log('1. Add to backend/.env:');
      console.log(`   STYLE_GUIDES_STORE_NAME=${storeName}`);
      console.log('');
      console.log('2. Test the File Search:');
      console.log('   node scripts/test-file-search.js');
      console.log('');
    } else {
      console.log('❌ No files were uploaded successfully.');
      console.log('\nTroubleshooting:');
      console.log('- Make sure files are PDFs, not markdown');
      console.log('- Check Gemini API quota');
      console.log('- Verify API key is valid');
    }

  } catch (error) {
    console.error('\n❌ UPLOAD FAILED:', error.message);
    console.error('\nStack:', error.stack);
    process.exit(1);
  }
}

main();
