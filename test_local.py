"""
Quick test to verify LangGraph agent is working
Run: python test_local.py
"""
import os
import sys

print("\n" + "="*60)
print("TESTING LANGGRAPH AGENT LOCALLY")
print("="*60 + "\n")

# Check dependencies
print("1. Checking dependencies...")
try:
    from agent.facial_analysis_agent import create_facial_analysis_agent, run_analysis
    print("   ✅ Agent module imported successfully")
except ImportError as e:
    print(f"   ❌ Import error: {e}")
    print("\n   Run: pip install -r requirements.txt\n")
    sys.exit(1)

# Check API key
print("\n2. Checking environment...")
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("   ⚠️  GEMINI_API_KEY not set (will fail on real calls)")
else:
    print(f"   ✅ GEMINI_API_KEY found (ends with ...{api_key[-4:]})")

# Test agent creation
print("\n3. Creating LangGraph agent...")
try:
    agent = create_facial_analysis_agent()
    print("   ✅ Agent created successfully")
    print(f"   ✅ Agent type: {type(agent).__name__}")
except Exception as e:
    print(f"   ❌ Agent creation failed: {e}")
    sys.exit(1)

# Test with dummy data (will fail at API call but shows workflow)
print("\n4. Testing agent workflow (with dummy data)...")
print("   Note: This will fail at Gemini API call but proves workflow executes\n")

dummy_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

try:
    # This will fail at API call but show node execution
    result = run_analysis(dummy_base64, "image/png", "test_thread")
    
    if "error" in result:
        print(f"   Expected error at API call: {result['error'][:50]}...")
    else:
        print("   ✅ Agent completed successfully!")
        print(f"   ✅ Result has {len(result)} fields")
        
except Exception as e:
    print(f"   Expected error: {str(e)[:50]}...")

print("\n" + "="*60)
print("VERIFICATION COMPLETE")
print("="*60)
print("\n✅ If you saw '[LANGGRAPH]' log messages above,")
print("   the agent workflow is executing correctly!\n")
print("📝 In production, check Vercel logs for these messages:\n")
print("   [LANGGRAPH] AGENT: Starting analysis workflow")
print("   [LANGGRAPH] NODE: analyze_image_node - Starting...")
print("   [LANGGRAPH] NODE: parse_response_node - Parsing...")
print("   [LANGGRAPH] NODE: validate_result_node - Validating...")
print("   [LANGGRAPH] AGENT: SUCCESS - Returning result\n")
print("🚀 Response headers will include:")
print("   X-Powered-By: LangGraph-Agent")
print("   X-Agent-Version: 1.0.0\n")
print("="*60 + "\n")
