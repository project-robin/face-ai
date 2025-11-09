import { GoogleGenerativeAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  try {
    console.log("\n═══════════════════════════════════════════════════════════════");
    console.log("📚 UPLOADING STYLE GUIDES TO GEMINI FILE SEARCH");
    console.log("═══════════════════════════════════════════════════════════════\n");

    // Get API key
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error("❌ GEMINI_API_KEY not found in environment");
      process.exit(1);
    }
    console.log("✅ API key found\n");

    const client = new GoogleGenerativeAI(apiKey);

    // Step 1: Create File Search Store
    console.log("📦 Step 1: Creating File Search Store...");
    const store = await client.fileSearchStores.create({
      config: {
        display_name: `Style Guides - ${new Date().toISOString().split("T")[0]}`
      }
    });
    console.log("✅ Store created:", store.name);
    console.log("\n⚠️  IMPORTANT: Add to your backend/.env:");
    console.log("STYLE_GUIDES_STORE_NAME=" + store.name);
    console.log("");

    // Step 2: Upload files
    const guidesDir = path.resolve(__dirname, "style-guides folder");
    const files = fs.readdirSync(guidesDir).filter(f => f.endsWith(".md"));

    console.log("📤 Step 2: Uploading guides...\n");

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
          file_search_store_name: store.name,
          config: {
            display_name: file.replace(".md", "")
          }
        });

        console.log("   Waiting for indexing...");
        
        // Wait for completion
        let attempts = 0;
        let completed = false;
        while (!completed && attempts < 60) {
          const status = await client.operations.get(operation);
          if (status.done) {
            completed = true;
            console.log("   ✅ Success!\n");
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
          console.log("   ❌ Timeout\n");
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
    console.log(`❌ Failed: ${failCount}\n`);

    if (successCount > 0) {
      console.log("🎉 SUCCESS! Your style guides are now indexed.\n");
      console.log("📝 NEXT STEPS:");
      console.log("1. Add to backend/.env:");
      console.log(`   STYLE_GUIDES_STORE_NAME=${store.name}`);
      console.log("");
      console.log("2. Run test script:");
      console.log("   node scripts/test-file-search.js");
      console.log("");
    }

  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
    process.exit(1);
  }
}

main();
