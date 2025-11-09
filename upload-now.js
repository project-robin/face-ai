import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from backend/.env
dotenv.config({ path: path.resolve(__dirname, 'backend/.env') });

async function main() {
  try {
    console.log("\n═══════════════════════════════════════════════════════════════");
    console.log("📚 UPLOADING STYLE GUIDES TO GEMINI FILE SEARCH");
    console.log("═══════════════════════════════════════════════════════════════\n");

    // Get API key
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error("❌ GEMINI_API_KEY not found in environment");
      console.error("   Check backend/.env file");
      process.exit(1);
    }
    console.log("✅ API key found\n");

    const client = new GoogleGenAI({ apiKey });

    // Step 1: Create File Search Store
    console.log("📦 Step 1: Creating File Search Store...");
    const store = await client.fileSearchStores.create({
      config: {
        displayName: `Style Guides - ${new Date().toISOString().split("T")[0]}`
      }
    });
    console.log("✅ Store created:", store.name);
    console.log("\n⚠️  IMPORTANT: Add to your backend/.env:");
    console.log("STYLE_GUIDES_STORE_NAME=" + store.name);
    console.log("");

    // Step 2: Upload files
    const guidesDir = path.resolve(__dirname, "style-guides folder");
    const files = fs.readdirSync(guidesDir).filter(f => f.endsWith(".md"));

    console.log(`📤 Step 2: Uploading ${files.length} guides...\n`);

    let successCount = 0;
    let failCount = 0;

    for (const file of files) {
      const filePath = path.join(guidesDir, file);
      const stats = fs.statSync(filePath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      console.log(`📄 Uploading: ${file}`);
      console.log(`   Size: ${sizeMB} MB`);

      try {
        const operation = await client.fileSearchStores.uploadToFileSearchStore({
          file: filePath,
          fileSearchStoreName: store.name,
          config: {
            displayName: file.replace(".md", "")
          }
        });

        console.log("   Waiting for indexing...");
        
        // Wait for completion
        let attempts = 0;
        let completed = false;
        while (!completed && attempts < 60) {
          const status = await client.operations.get({ name: operation.name });
          if (status.done) {
            completed = true;
            console.log("   ✅ Indexed successfully!\n");
            successCount++;
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 5000));
          attempts++;
          if (attempts % 6 === 0) {
            console.log(`   Still indexing... (${attempts * 5}s)`);
          }
        }

        if (!completed) {
          console.log("   ⚠️  Timeout (may still be indexing in background)\n");
          failCount++;
        }

      } catch (error) {
        console.log(`   ❌ Failed: ${error.message}\n`);
        failCount++;
      }
    }

    // Summary
    console.log("═══════════════════════════════════════════════════════════════");
    console.log("📊 UPLOAD SUMMARY");
    console.log("═══════════════════════════════════════════════════════════════");
    console.log(`✅ Successfully uploaded: ${successCount}`);
    console.log(`❌ Failed/Timeout: ${failCount}\n`);

    if (successCount > 0) {
      console.log("🎉 SUCCESS! Your style guides are now indexed.\n");
      console.log("📝 NEXT STEPS:");
      console.log("1. Add to backend/.env:");
      console.log(`   STYLE_GUIDES_STORE_NAME=${store.name}`);
      console.log("");
      console.log("2. Test the File Search:");
      console.log("   node scripts/test-file-search.js");
      console.log("");
    } else {
      console.log("❌ No files were uploaded successfully.");
      console.log("\nTroubleshooting:");
      console.log("- Check Gemini API quota");
      console.log("- Verify API key is valid");
      console.log("- Check file sizes (max 100MB each)");
    }

  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
    console.error("\nStack:", error.stack);
    process.exit(1);
  }
}

main();
