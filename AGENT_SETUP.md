# LangGraph Agent Setup

## Overview
This app now uses a **LangGraph agent** to analyze facial images. The agent is built with:
- **LangGraph StateGraph API** - stateful workflow orchestration
- **Google Gemini 2.5 Flash** - vision model for analysis
- **Python Vercel Serverless** - scalable deployment

## Architecture

```
User uploads image → Frontend → /api/analyze-agent (Python) → LangGraph Agent
                                                              ↓
                                      [analyze_image] → [parse_response] → [validate_result]
                                                              ↓
                                                         Analysis Result
```

## Local Development

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Test Agent Locally

```bash
python agent/facial_analysis_agent.py
```

### 3. Run Frontend

```bash
npm install
npm run dev
```

### 4. Environment Variables

Add to `.env`:
```
GEMINI_API_KEY=your_gemini_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key
```

## Deployment (Vercel)

### 1. Add Environment Variables
In Vercel dashboard, add:
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`

### 2. Deploy

```bash
vercel --prod
```

Vercel automatically detects:
- **Python runtime** for `/api/analyze_agent.py`
- **Node.js runtime** for other API routes
- **Vite** for frontend build

## How It Works

### LangGraph Agent Workflow

1. **analyze_image_node**: Calls Gemini 2.5 Flash with image + prompt
2. **parse_response_node**: Extracts JSON from model response
3. **validate_result_node**: Validates scores, structure, required fields

### State Management
- Uses `MemorySaver` checkpoint for state persistence
- Thread ID based on user ID for per-user memory
- Stateful execution resumes from failures

### Benefits Over Direct API Call
- ✅ **Robust error handling** - each step validated
- ✅ **State persistence** - recovers from failures
- ✅ **Extensible** - easy to add new analysis nodes
- ✅ **Debuggable** - clear workflow visualization
- ✅ **Production-ready** - built-in retry, memory, checkpointing

## API Changes

**Old endpoint**: `/api/analyze` (Node.js, direct Gemini call)
**New endpoint**: `/api/analyze-agent` (Python, LangGraph agent)

Frontend automatically routes to new endpoint. Both return identical JSON structure for backward compatibility.

## Troubleshooting

### Import Errors
Ensure `agent/` directory has `__init__.py`

### Vercel Build Fails
Check Python version in `vercel.json` matches requirements

### Agent Timeout
Increase `maxDuration` in `vercel.json` if needed (default 30s)

### Memory Issues
Agent requires ~512MB minimum. Increase `memory` in config if needed.

## Next Steps

- Add human-in-the-loop interrupts for review
- Implement streaming results with `stream_mode`
- Add multiple analysis models in parallel nodes
- Store analysis history in checkpointer for comparisons
