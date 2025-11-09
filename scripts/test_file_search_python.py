"""
Gemini File Search - Test Script (Python)

PURPOSE: Test File Search queries with uploaded PDF guides
USAGE: python scripts/test_file_search_python.py

REQUIREMENTS:
- google-genai package
- GEMINI_API_KEY environment variable
- STYLE_GUIDES_STORE_NAME environment variable (from upload script)
"""

import os
import sys
from pathlib import Path
from google import genai
from google.genai import types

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

def main():
    print("\n" + "=" * 70)
    print("🧪 GEMINI FILE SEARCH - TEST SCRIPT")
    print("=" * 70 + "\n")
    
    # Load environment
    load_env_file()
    
    # Get credentials
    api_key = os.getenv('GEMINI_API_KEY') or os.getenv('GOOGLE_GENERATIVE_AI_API_KEY')
    store_name = os.getenv('STYLE_GUIDES_STORE_NAME')
    
    if not api_key:
        print("❌ ERROR: GEMINI_API_KEY not found")
        print("   Set it in backend/.env")
        sys.exit(1)
    
    if not store_name:
        print("❌ ERROR: STYLE_GUIDES_STORE_NAME not found")
        print("   Run upload script first: python scripts/upload_pdfs_python.py")
        sys.exit(1)
    
    print("✅ API key found")
    print(f"✅ Store name: {store_name}\n")
    
    # Initialize client
    print("🔌 Initializing Gemini client...")
    client = genai.Client(api_key=api_key)
    print("✅ Client ready\n")
    
    # Test queries
    test_queries = [
        {
            "name": "Hairstyle for Oval Face",
            "question": "What hairstyle recommendations do you have for someone with an oval face shape?"
        },
        {
            "name": "Color Theory - Warm Undertones",
            "question": "What colors work best for warm skin undertones?"
        },
        {
            "name": "Accessory Matching",
            "question": "How should I match my watch with my belt and shoes?"
        },
        {
            "name": "Clothing for Body Type",
            "question": "What clothing styles work best for a rectangular body shape?"
        }
    ]
    
    print("🔍 Running test queries...\n")
    print("=" * 70)
    
    for i, query in enumerate(test_queries, 1):
        print(f"\n[Test {i}/{len(test_queries)}] {query['name']}")
        print("-" * 70)
        print(f"Question: {query['question']}\n")
        
        try:
            # Query with File Search
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=query['question'],
                config=types.GenerateContentConfig(
                    tools=[
                        types.Tool(
                            file_search=types.FileSearch(
                                file_search_store_names=[store_name]
                            )
                        )
                    ]
                )
            )
            
            # Print response
            print("Answer:")
            print(response.text)
            print()
            
            # Print citations if available
            if hasattr(response.candidates[0], 'grounding_metadata'):
                metadata = response.candidates[0].grounding_metadata
                if hasattr(metadata, 'file_search_results'):
                    results = metadata.file_search_results
                    if results:
                        print(f"📚 Citations: {len(results)} sources found")
                        for j, result in enumerate(results[:3], 1):  # Show first 3
                            if hasattr(result, 'file_name'):
                                print(f"   {j}. {result.file_name}")
                    else:
                        print("📚 No citations in response")
                else:
                    print("📚 No grounding metadata")
            
            print("\n✅ Test passed")
            
        except Exception as e:
            print(f"❌ Test failed: {str(e)}")
        
        print("=" * 70)
    
    print("\n🎉 Testing complete!\n")
    print("Next steps:")
    print("1. Review responses for quality")
    print("2. Check citations are relevant")
    print("3. Integrate with Node.js backend")
    print()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Testing interrupted")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ FATAL ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
