# How to Verify the LangGraph Agent is Running

## 🔍 3 Ways to Verify

### 1. **Check Response Headers** (Easiest)

Open browser DevTools → Network tab → Upload & analyze image → Check response headers:

```
✅ X-Powered-By: LangGraph-Agent
✅ X-Agent-Version: 1.0.0
```

**Old endpoint** (`/api/analyze`): No special headers
**New endpoint** (`/api/analyze-agent`): Has agent headers ✅

---

### 2. **Check Vercel Logs** (Most Reliable)

After uploading an image:

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click your project → Functions → `analyze_agent.py`
3. Look for execution logs

**You should see:**

```
[LANGGRAPH] AGENT: Starting analysis workflow for thread user_abc123
[LANGGRAPH] AGENT: Graph compiled with 3 nodes + checkpointing
[LANGGRAPH] AGENT: Invoking workflow...
[LANGGRAPH] NODE: analyze_image_node - Starting Gemini API call
[LANGGRAPH] NODE: analyze_image_node - SUCCESS: Got 1234 chars
[LANGGRAPH] NODE: parse_response_node - Parsing JSON from response
[LANGGRAPH] NODE: parse_response_node - JSON parsed successfully
[LANGGRAPH] NODE: parse_response_node - SUCCESS: All required fields present
[LANGGRAPH] NODE: validate_result_node - Validating result structure
[LANGGRAPH] NODE: validate_result_node - SUCCESS: Validation complete
[LANGGRAPH] AGENT: Workflow complete
[LANGGRAPH] AGENT: SUCCESS - Returning analysis result
```

**If you see these logs → Agent is running! ✅**

---

### 3. **Test Locally** (Before Deploying)

```bash
# Install dependencies
pip install -r requirements.txt

# Run test
python test_local.py
```

**Expected output:**

```
============================================================
TESTING LANGGRAPH AGENT LOCALLY
============================================================

1. Checking dependencies...
   ✅ Agent module imported successfully

2. Checking environment...
   ✅ GEMINI_API_KEY found (ends with ...xyz)

3. Creating LangGraph agent...
   ✅ Agent created successfully
   ✅ Agent type: CompiledStateGraph

4. Testing agent workflow (with dummy data)...
   [LANGGRAPH] AGENT: Starting analysis workflow...
   [LANGGRAPH] NODE: analyze_image_node - Starting...
```

---

## 🔬 Run Full Test Suite

```bash
cd agent
python test_agent.py
```

This runs 4 tests:
- ✅ Agent Workflow Structure
- ✅ State Tracking
- ✅ Execution Logging
- ✅ Direct vs Agent Comparison

---

## 📊 Performance Differences

### Direct Model Call (Old)
- **Response time**: ~2-3 seconds
- **Logs**: Simple API request/response
- **Error handling**: Basic try/catch

### LangGraph Agent (New)
- **Response time**: ~2.5-4 seconds (slightly slower due to multi-step)
- **Logs**: Detailed step-by-step execution with `[LANGGRAPH]` prefix
- **Error handling**: Granular per-node validation
- **Recovery**: Checkpointing allows resumption

---

## 🚨 Troubleshooting

### "No [LANGGRAPH] logs in Vercel"
→ Check if request is hitting `/api/analyze-agent` (not `/api/analyze`)
→ Look in `geminiService.ts` - should call `analyze-agent`

### "Headers don't show X-Powered-By"
→ CORS might strip custom headers
→ Check Network tab → Raw response headers (not preview)

### "Agent test fails locally"
→ Run `pip install -r requirements.txt`
→ Check Python version (need 3.9+)
→ Set `GEMINI_API_KEY` environment variable

---

## ✅ Success Checklist

- [ ] Response headers include `X-Powered-By: LangGraph-Agent`
- [ ] Vercel logs show `[LANGGRAPH]` messages
- [ ] Local test passes with agent creation
- [ ] Analysis results still match expected format
- [ ] Response time is acceptable (<5s)

---

## 📈 Next Steps After Verification

Once verified, you can extend the agent:

1. **Add retry logic** with `RetryPolicy`
2. **Add streaming** with `agent.stream()`
3. **Add interrupts** for human-in-the-loop
4. **Add parallel nodes** for multi-model comparison
5. **Store history** in PostgreSQL checkpointer

See `AGENT_SETUP.md` for more details.
