"""
Gemini File Search - PDF Upload Script (Python)

PURPOSE: Upload PDF style guides to Gemini File Search using official Python SDK
USAGE: python scripts/upload_pdfs_python.py

REQUIREMENTS:
- google-genai package: pip install google-genai
- GEMINI_API_KEY environment variable
- PDF files in "style-guides folder" directory

BASED ON: Official Gemini File Search documentation
https://ai.google.dev/gemini-api/docs/file-search
"""

import os
import sys
import time
from pathlib import Path
from google import genai
from google.genai import types

# Configuration
GUIDES_DIR = Path(__file__).parent.parent / "style-guides folder"
API_KEY_VAR = "GEMINI_API_KEY"

def load_env_file():
    """Load environment variables from backend/.env"""
    env_path = Path(__file__).parent.parent / "backend" / ".env"
    if env_path.exists():
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    os.environ[key.strip()] = value.strip()

def get_api_key():
    """Get Gemini API key from environment"""
    # Try environment variable first
    api_key = os.getenv(API_KEY_VAR) or os.getenv('GOOGLE_GENERATIVE_AI_API_KEY')
    
    if not api_key:
        # Try loading from .env file
        load_env_file()
        api_key = os.getenv(API_KEY_VAR) or os.getenv('GOOGLE_GENERATIVE_AI_API_KEY')
    
    if not api_key:
        print("❌ ERROR: GEMINI_API_KEY not found")
        print("   Set it in backend/.env or as environment variable")
        sys.exit(1)
    
    return api_key

def find_pdf_files():
    """Find all PDF files in the guides directory"""
    if not GUIDES_DIR.exists():
        print(f"❌ ERROR: Directory not found: {GUIDES_DIR}")
        sys.exit(1)
    
    pdf_files = list(GUIDES_DIR.glob("*.pdf"))
    
    if not pdf_files:
        print(f"❌ ERROR: No PDF files found in {GUIDES_DIR}")
        print("   Note: File Search only works with PDFs!")
        sys.exit(1)
    
    return pdf_files

def format_file_size(size_bytes):
    """Format file size in MB"""
    return f"{size_bytes / (1024 * 1024):.2f} MB"

def main():
    print("\n" + "=" * 70)
    print("📚 GEMINI FILE SEARCH - PDF UPLOAD (PYTHON)")
    print("=" * 70 + "\n")
    
    # Step 1: Validate environment
    print("🔍 Step 1: Validating environment...")
    api_key = get_api_key()
    print("✅ API key found\n")
    
    # Step 2: Find PDF files
    print("📄 Step 2: Finding PDF files...")
    pdf_files = find_pdf_files()
    print(f"✅ Found {len(pdf_files)} PDF files:\n")
    
    total_size = 0
    for pdf_file in pdf_files:
        size = pdf_file.stat().st_size
        total_size += size
        print(f"   - {pdf_file.name} ({format_file_size(size)})")
    
    print(f"\n   Total size: {format_file_size(total_size)}\n")
    
    # Step 3: Initialize Gemini client
    print("🔌 Step 3: Initializing Gemini client...")
    client = genai.Client(api_key=api_key)
    print("✅ Client initialized\n")
    
    # Step 4: Get or create File Search Store
    print("📦 Step 4: Getting/creating File Search Store...")
    
    # Check if store exists in environment
    existing_store = os.getenv('STYLE_GUIDES_STORE_NAME')
    
    if existing_store:
        print(f"   Using existing store: {existing_store}")
        store_name = existing_store
        # Try to verify it exists
        try:
            store = client.file_search_stores.get(name=store_name)
            print(f"   ✅ Store verified: {store.display_name or store.name}")
        except Exception as e:
            print(f"   ⚠️  Store not found, creating new one...")
            existing_store = None
    
    if not existing_store:
        # Create new store
        print("   Creating new File Search Store...")
        from datetime import datetime
        display_name = f"Style Guides - {datetime.now().strftime('%Y-%m-%d')}"
        
        file_search_store = client.file_search_stores.create(
            config={'display_name': display_name}
        )
        store_name = file_search_store.name
        print(f"   ✅ Store created: {store_name}")
        print(f"\n   ⚠️  IMPORTANT: Add to backend/.env:")
        print(f"   STYLE_GUIDES_STORE_NAME={store_name}\n")
    
    # Step 5: Upload PDFs using uploadToFileSearchStore (direct method)
    print("📤 Step 5: Uploading PDFs to File Search Store...\n")
    
    successful = []
    failed = []
    
    for i, pdf_file in enumerate(pdf_files, 1):
        print(f"[{i}/{len(pdf_files)}] Uploading: {pdf_file.name}")
        
        try:
            # Use uploadToFileSearchStore - direct upload + import in one call
            # This is the RECOMMENDED method from Google docs
            display_name = pdf_file.stem  # Remove .pdf extension
            
            operation = client.file_search_stores.upload_to_file_search_store(
                file=str(pdf_file),
                file_search_store_name=store_name,
                config={
                    'display_name': display_name,
                    # Optional: Custom chunking configuration
                    # 'chunking_config': {
                    #     'white_space_config': {
                    #         'max_tokens_per_chunk': 500,
                    #         'max_overlap_tokens': 50
                    #     }
                    # }
                }
            )
            
            # Wait for indexing to complete
            print(f"   ⏳ Indexing... ", end='', flush=True)
            attempts = 0
            max_attempts = 60  # 5 minutes max
            
            while not operation.done and attempts < max_attempts:
                time.sleep(5)
                operation = client.operations.get(operation)
                attempts += 1
                if attempts % 6 == 0:  # Every 30 seconds
                    print(f"{attempts * 5}s... ", end='', flush=True)
            
            if operation.done:
                print("✅ Success!\n")
                successful.append(pdf_file.name)
            else:
                print("⚠️  Timeout (may still be indexing)\n")
                failed.append((pdf_file.name, "Timeout"))
                
        except Exception as e:
            print(f"   ❌ Failed: {str(e)}\n")
            failed.append((pdf_file.name, str(e)))
    
    # Step 6: Summary
    print("=" * 70)
    print("📊 UPLOAD SUMMARY")
    print("=" * 70)
    print(f"✅ Successfully uploaded: {len(successful)}")
    print(f"❌ Failed: {len(failed)}\n")
    
    if successful:
        print("✅ Successfully uploaded files:")
        for filename in successful:
            print(f"   - {filename}")
        print()
    
    if failed:
        print("❌ Failed uploads:")
        for filename, error in failed:
            print(f"   - {filename}: {error}")
        print()
    
    # Final instructions
    if successful:
        print("🎉 SUCCESS! Your PDFs are indexed and ready for search.\n")
        print("📝 NEXT STEPS:")
        print(f"1. Save File Search Store name:")
        print(f"   STYLE_GUIDES_STORE_NAME={store_name}")
        print()
        print("2. Test with a query:")
        print("   python scripts/test_file_search_python.py")
        print()
        print("3. Integrate with Node.js backend")
        print("   (queries can be done via REST API from Node.js)")
        print()
    else:
        print("❌ No files were uploaded successfully.")
        print("\nTroubleshooting:")
        print("- Check Gemini API quota")
        print("- Verify API key is valid")
        print("- Ensure files are PDFs (not markdown)")
        print("- Check file sizes (max 100MB per file)")
        
        sys.exit(1)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Upload interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ FATAL ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
