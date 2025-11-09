# 🚀 UPLOAD PDFs NOW - Step by Step

**Your Files:** 4 PDFs ready in `style-guides folder/`  
**Status:** ✅ Scripts ready, just need to install package  
**Time:** 5-10 minutes total

---

## ⚡ QUICK UPLOAD (3 Commands)

### Step 1: Install Package (2-3 minutes)

Open PowerShell in project root and run:

```powershell
python -m pip install google-genai --user
```

**Wait for:** "Successfully installed google-genai"

---

### Step 2: Upload PDFs (2-3 minutes)

```powershell
$env:GEMINI_API_KEY = "AIzaSyDfsvBrXrud2tg1fqAifw-gvpWhyJ3sUMs"
python scripts/upload_pdfs_python.py
```

**What happens:**
```
═══════════════════════════════════════════════════════════════
📚 GEMINI FILE SEARCH - PDF UPLOAD (PYTHON)
═══════════════════════════════════════════════════════════════

🔍 Step 1: Validating environment...
✅ API key found

📄 Step 2: Finding PDF files...
✅ Found 4 PDF files:
   - Accessory Matching Guide.pdf (0.14 MB)
   - Clothing Style Guide.pdf (0.38 MB)
   - Color Theory Guide.pdf (0.29 MB)
   - Hairstyle Guide.pdf (0.15 MB)

🔌 Step 3: Initializing Gemini client...
✅ Client initialized

📦 Step 4: Getting/creating File Search Store...
   Creating new File Search Store...
   ✅ Store created: fileSearchStores/style-guides-20251109-xxxxx

📤 Step 5: Uploading PDFs to File Search Store...

[1/4] Uploading: Accessory Matching Guide.pdf
   ⏳ Indexing... ✅ Success!

[2/4] Uploading: Clothing Style Guide.pdf
   ⏳ Indexing... ✅ Success!

[3/4] Uploading: Color Theory Guide.pdf
   ⏳ Indexing... ✅ Success!

[4/4] Uploading: Hairstyle Guide.pdf
   ⏳ Indexing... ✅ Success!

═══════════════════════════════════════════════════════════════
📊 UPLOAD SUMMARY
═══════════════════════════════════════════════════════════════
✅ Successfully uploaded: 4
❌ Failed: 0

🎉 SUCCESS! Your PDFs are indexed and ready for search.

📝 NEXT STEPS:
1. Add to backend/.env:
   STYLE_GUIDES_STORE_NAME=fileSearchStores/style-guides-20251109-xxxxx
```

---

### Step 3: Save Store Name

Copy the `STYLE_GUIDES_STORE_NAME` from the output above and add to `backend/.env`:

```bash
STYLE_GUIDES_STORE_NAME=fileSearchStores/style-guides-20251109-xxxxx
GEMINI_API_KEY=AIzaSyDfsvBrXrud2tg1fqAifw-gvpWhyJ3sUMs
```

---

### Step 4: Test It (30 seconds)

```powershell
python scripts/test_file_search_python.py
```

**Expected:**
- 4 test queries run successfully
- Each shows AI response with citations
- All tests pass ✅

---

## 🐛 TROUBLESHOOTING

### Issue: "No module named 'google'"

**Solution:**
```powershell
# Try with python -m pip
python -m pip install google-genai --user

# Or try without --user
python -m pip install google-genai
```

### Issue: Installation stuck/slow

**Solution:**
- Wait 2-3 minutes (downloading packages)
- Check internet connection
- Try with verbose output:
```powershell
python -m pip install google-genai --user -v
```

### Issue: "API key not found"

**Solution:**
Set environment variable before running:
```powershell
$env:GEMINI_API_KEY = "AIzaSyDfsvBrXrud2tg1fqAifw-gvpWhyJ3sUMs"
python scripts/upload_pdfs_python.py
```

### Issue: "No PDF files found"

**Solution:**
- Verify files are in `style-guides folder/` directory
- Check they are `.pdf` files (not `.PDF` or other extensions)
- Run from project root directory

---

## ✅ YOUR FILES READY TO UPLOAD

Located in: `D:\building apps\face ai\face-ai-dev\style-guides folder\`

1. ✅ **Accessory Matching Guide.pdf** (0.14 MB)
   - Watch, belt, shoe coordination
   - Formal vs casual accessory rules
   
2. ✅ **Clothing Style Guide.pdf** (0.38 MB)
   - Body type recommendations
   - Style categories
   - Outfit coordination
   
3. ✅ **Color Theory Guide.pdf** (0.29 MB)
   - Skin tone analysis
   - Seasonal color palettes
   - Color matching rules
   
4. ✅ **Hairstyle Guide.pdf** (0.15 MB)
   - Face shape recommendations
   - Hair styling tips
   - Maintenance guides

**Total:** 0.96 MB - Perfect for File Search! ✅

---

## 🎯 AFTER UPLOAD

### What You Get:

✅ **Semantic Search** - AI understands context, not just keywords  
✅ **Citations** - Responses show which guide was used  
✅ **Fast Queries** - Sub-second response times  
✅ **Persistent Storage** - Files stored indefinitely  
✅ **Cost-Effective** - $0.03/month for 1,000 queries  

### Integration Ready:

Your AI agent can now:
```python
# Query with user context
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=f"""
    User has {face_shape} face and {skin_tone} skin tone.
    What hairstyle and clothing colors work best?
    """,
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
```

---

## 📊 COMPLETE FLOW

```
1. Install Package    → google-genai installed
   ↓
2. Run Upload Script  → 4 PDFs uploaded & indexed
   ↓
3. Save Store Name    → Added to .env
   ↓
4. Test Queries       → Verify it works
   ↓
5. Integrate Backend  → Add to your API
   ↓
6. GO LIVE! 🚀
```

---

## 🚀 READY TO START?

```powershell
# Run these 3 commands now:

# 1. Install (wait 2-3 minutes)
python -m pip install google-genai --user

# 2. Upload (wait 2-3 minutes)  
$env:GEMINI_API_KEY = "AIzaSyDfsvBrXrud2tg1fqAifw-gvpWhyJ3sUMs"
python scripts/upload_pdfs_python.py

# 3. Test (30 seconds)
python scripts/test_file_search_python.py
```

---

## 📚 DETAILED GUIDES

- **This File:** Quick upload steps
- **FILE_SEARCH_SETUP_GUIDE.md:** Complete setup guide
- **IMPLEMENTATION_COMPLETE_PYTHON.md:** Technical details
- **START_HERE_FILE_SEARCH.md:** Quick reference

---

## ✅ SUCCESS CRITERIA

You'll know it worked when you see:

```
✅ Successfully uploaded: 4
❌ Failed: 0

🎉 SUCCESS! Your PDFs are indexed and ready for search.
```

Then your File Search is **LIVE**! 🚀

---

**Current Status:** Package installing in background  
**Next Step:** Wait for install to complete, then run upload script  
**Time Remaining:** 5-7 minutes total
