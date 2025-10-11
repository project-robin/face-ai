"""
Facial Analysis Agent using LangGraph
Uses Gemini 2.5 Flash for image analysis with structured output
"""
import json
import os
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
import google.generativeai as genai


class AnalysisState(TypedDict):
    """State for the analysis workflow"""
    image_data: str  # base64 encoded
    mime_type: str
    raw_response: str
    parsed_result: dict
    error: str | None


def configure_gemini():
    """Configure Gemini API"""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable not set")
    genai.configure(api_key=api_key)
    return genai.GenerativeModel("gemini-2.0-flash-exp")


SYSTEM_PROMPT = """You are **FACE│SCIENT v2**, an expert facial-aesthetics engine.
**Purpose:** analyse any human frontal photograph and return a **numerically-honest**, **scientifically-cited**, **action-oriented** report.

Return a valid JSON object with this exact structure:

```json
{
  "abs": 50,
  "percentile": 50,
  "shortTerm": 50,
  "longTerm": 50,
  "sexualAppeal": 50,
  "weakLink": "jaw",
  "weakLinkScore": 42,
  "features": [
    {
      "name": "Jaw Complex",
      "score": 42,
      "z": -0.53,
      "measured": "description of measurement",
      "goldilocks": "ideal range explanation",
      "harmony": "how it relates to other features",
      "leverage": "actionable improvement"
    }
  ],
  "topActions": [
    {
      "action": "specific action",
      "impact": 3
    }
  ],
  "shortTermTweaks": ["tweak 1", "tweak 2"],
  "longTermTweaks": ["tweak 1", "tweak 2"],
  "citations": ["Author et al. year (finding)"],
  "uncertainty": "±3 pts due to lighting"
}
```

IMPORTANT: Return ONLY valid JSON. No markdown formatting, no code blocks, just the raw JSON object."""


def analyze_image_node(state: AnalysisState) -> AnalysisState:
    """Call Gemini API to analyze the image"""
    print("[LANGGRAPH] NODE: analyze_image_node - Starting Gemini API call")
    try:
        model = configure_gemini()
        
        # Prepare image part
        import base64
        image_bytes = base64.b64decode(state["image_data"])
        
        # Create prompt with image
        response = model.generate_content(
            [
                SYSTEM_PROMPT,
                {
                    "mime_type": state["mime_type"],
                    "data": state["image_data"]
                }
            ],
            generation_config={
                "temperature": 0.4,
                "top_k": 32,
                "top_p": 1,
                "max_output_tokens": 4096,
            }
        )
        
        if not response.text:
            print("[LANGGRAPH] NODE: analyze_image_node - ERROR: No response from API")
            return {
                **state,
                "error": "No response from Gemini API"
            }
        
        print(f"[LANGGRAPH] NODE: analyze_image_node - SUCCESS: Got {len(response.text)} chars")
        return {
            **state,
            "raw_response": response.text,
            "error": None
        }
        
    except Exception as e:
        return {
            **state,
            "error": f"Gemini API error: {str(e)}"
        }


def parse_response_node(state: AnalysisState) -> AnalysisState:
    """Parse JSON from Gemini response"""
    print("[LANGGRAPH] NODE: parse_response_node - Parsing JSON from response")
    if state.get("error"):
        print("[LANGGRAPH] NODE: parse_response_node - SKIPPED: Previous error exists")
        return state
    
    try:
        raw_text = state["raw_response"]
        
        # Extract JSON from response (might have markdown)
        import re
        json_match = re.search(r'\{[\s\S]*\}', raw_text)
        
        if not json_match:
            return {
                **state,
                "error": "No valid JSON found in response"
            }
        
        parsed = json.loads(json_match.group(0))
        print(f"[LANGGRAPH] NODE: parse_response_node - JSON parsed successfully")
        
        # Validate required fields
        required_fields = ["abs", "percentile", "features", "topActions"]
        for field in required_fields:
            if field not in parsed:
                print(f"[LANGGRAPH] NODE: parse_response_node - ERROR: Missing field {field}")
                return {
                    **state,
                    "error": f"Missing required field: {field}"
                }
        
        print(f"[LANGGRAPH] NODE: parse_response_node - SUCCESS: All required fields present")
        return {
            **state,
            "parsed_result": parsed,
            "error": None
        }
        
    except json.JSONDecodeError as e:
        return {
            **state,
            "error": f"JSON parsing error: {str(e)}"
        }
    except Exception as e:
        return {
            **state,
            "error": f"Parsing error: {str(e)}"
        }


def validate_result_node(state: AnalysisState) -> AnalysisState:
    """Validate the analysis result structure"""
    print("[LANGGRAPH] NODE: validate_result_node - Validating result structure")
    if state.get("error"):
        print("[LANGGRAPH] NODE: validate_result_node - SKIPPED: Previous error exists")
        return state
    
    try:
        result = state["parsed_result"]
        
        # Validate score ranges
        score_fields = ["abs", "percentile", "shortTerm", "longTerm", "sexualAppeal"]
        for field in score_fields:
            if field in result:
                score = result[field]
                if not isinstance(score, (int, float)) or score < 0 or score > 100:
                    return {
                        **state,
                        "error": f"Invalid score for {field}: must be between 0-100"
                    }
        
        # Validate features array
        if "features" in result and isinstance(result["features"], list):
            for feature in result["features"]:
                if "name" not in feature or "score" not in feature:
                    print("[LANGGRAPH] NODE: validate_result_node - ERROR: Invalid feature structure")
                    return {
                        **state,
                        "error": "Invalid feature structure"
                    }
        
        print("[LANGGRAPH] NODE: validate_result_node - SUCCESS: Validation complete")
        return state
        
    except Exception as e:
        return {
            **state,
            "error": f"Validation error: {str(e)}"
        }


def create_facial_analysis_agent():
    """Create the LangGraph agent for facial analysis"""
    
    # Create workflow
    workflow = StateGraph(AnalysisState)
    
    # Add nodes
    workflow.add_node("analyze_image", analyze_image_node)
    workflow.add_node("parse_response", parse_response_node)
    workflow.add_node("validate_result", validate_result_node)
    
    # Define edges
    workflow.add_edge(START, "analyze_image")
    workflow.add_edge("analyze_image", "parse_response")
    workflow.add_edge("parse_response", "validate_result")
    workflow.add_edge("validate_result", END)
    
    # Compile with checkpointer for memory
    memory = MemorySaver()
    agent = workflow.compile(checkpointer=memory)
    
    return agent


def run_analysis(image_data: str, mime_type: str, thread_id: str = "default") -> dict:
    """
    Run the facial analysis agent
    
    Args:
        image_data: Base64 encoded image
        mime_type: Image MIME type (e.g., 'image/jpeg')
        thread_id: Thread ID for conversation memory
    
    Returns:
        Analysis result dict or error dict
    """
    print(f"[LANGGRAPH] AGENT: Starting analysis workflow for thread {thread_id}")
    agent = create_facial_analysis_agent()
    print("[LANGGRAPH] AGENT: Graph compiled with 3 nodes + checkpointing")
    
    # Initial state
    initial_state = {
        "image_data": image_data,
        "mime_type": mime_type,
        "raw_response": "",
        "parsed_result": {},
        "error": None
    }
    
    # Run agent
    config = {"configurable": {"thread_id": thread_id}}
    print("[LANGGRAPH] AGENT: Invoking workflow...")
    final_state = agent.invoke(initial_state, config)
    print("[LANGGRAPH] AGENT: Workflow complete")
    
    # Return result or error
    if final_state.get("error"):
        print(f"[LANGGRAPH] AGENT: ERROR - {final_state['error']}")
        return {
            "error": final_state["error"],
            "code": "AGENT_ERROR"
        }
    
    print("[LANGGRAPH] AGENT: SUCCESS - Returning analysis result")
    return final_state["parsed_result"]


if __name__ == "__main__":
    # Test the agent
    print("Facial Analysis Agent initialized successfully")
