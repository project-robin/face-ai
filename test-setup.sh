#!/bin/bash

# FACE│SCIENT - Setup Verification Script
# Checks if all dependencies and environment variables are configured

echo "🔍 FACE│SCIENT - Setup Verification"
echo "===================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
echo "📦 Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓${NC} Node.js installed: $NODE_VERSION"
else
    echo -e "${RED}✗${NC} Node.js not found. Please install Node.js 18+"
    exit 1
fi

# Check npm
echo "📦 Checking npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo -e "${GREEN}✓${NC} npm installed: $NPM_VERSION"
else
    echo -e "${RED}✗${NC} npm not found"
    exit 1
fi

echo ""
echo "📁 Checking project structure..."

# Check root dependencies
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✓${NC} Root node_modules exists"
else
    echo -e "${YELLOW}⚠${NC} Root node_modules missing. Run: npm install"
fi

# Check backend dependencies
if [ -d "backend/node_modules" ]; then
    echo -e "${GREEN}✓${NC} Backend node_modules exists"
else
    echo -e "${YELLOW}⚠${NC} Backend node_modules missing. Run: cd backend && npm install"
fi

# Check shared directory
if [ -d "shared" ]; then
    echo -e "${GREEN}✓${NC} Shared modules directory exists"
else
    echo -e "${RED}✗${NC} Shared modules directory missing"
fi

echo ""
echo "🔑 Checking environment variables..."

# Check root .env
if [ -f ".env" ]; then
    echo -e "${GREEN}✓${NC} Root .env file exists"
    
    if grep -q "VITE_SUPABASE_URL" .env; then
        echo -e "${GREEN}  ✓${NC} VITE_SUPABASE_URL configured"
    else
        echo -e "${YELLOW}  ⚠${NC} VITE_SUPABASE_URL missing"
    fi
    
    if grep -q "VITE_SUPABASE_ANON_KEY" .env; then
        echo -e "${GREEN}  ✓${NC} VITE_SUPABASE_ANON_KEY configured"
    else
        echo -e "${YELLOW}  ⚠${NC} VITE_SUPABASE_ANON_KEY missing"
    fi
else
    echo -e "${YELLOW}⚠${NC} Root .env file missing. Copy from .env.example"
fi

# Check backend .env
if [ -f "backend/.env" ]; then
    echo -e "${GREEN}✓${NC} Backend .env file exists"
    
    if grep -q "GEMINI_API_KEY" backend/.env; then
        echo -e "${GREEN}  ✓${NC} GEMINI_API_KEY configured"
    else
        echo -e "${RED}  ✗${NC} GEMINI_API_KEY missing (REQUIRED)"
    fi
    
    if grep -q "SUPABASE_URL" backend/.env; then
        echo -e "${GREEN}  ✓${NC} SUPABASE_URL configured"
    else
        echo -e "${YELLOW}  ⚠${NC} SUPABASE_URL missing"
    fi
    
    if grep -q "SUPABASE_SERVICE_KEY" backend/.env; then
        echo -e "${GREEN}  ✓${NC} SUPABASE_SERVICE_KEY configured"
    else
        echo -e "${YELLOW}  ⚠${NC} SUPABASE_SERVICE_KEY missing"
    fi
else
    echo -e "${RED}✗${NC} Backend .env file missing (REQUIRED)"
    echo -e "${YELLOW}  Create backend/.env with:${NC}"
    echo "  GEMINI_API_KEY=your_key_here"
    echo "  SUPABASE_URL=your_url_here"
    echo "  SUPABASE_SERVICE_KEY=your_key_here"
fi

echo ""
echo "📦 Checking Vercel AI SDK dependencies..."

# Check if ai package is installed in root
if [ -d "node_modules/ai" ]; then
    echo -e "${GREEN}✓${NC} 'ai' package installed (root)"
else
    echo -e "${YELLOW}⚠${NC} 'ai' package missing (root). Run: npm install ai @ai-sdk/google zod"
fi

# Check if ai package is installed in backend
if [ -d "backend/node_modules/ai" ]; then
    echo -e "${GREEN}✓${NC} 'ai' package installed (backend)"
else
    echo -e "${YELLOW}⚠${NC} 'ai' package missing (backend). Run: cd backend && npm install ai @ai-sdk/google zod"
fi

echo ""
echo "📄 Checking key files..."

FILES=(
    "shared/schemas/analysisSchemas.js"
    "shared/gemini/geminiClientSDK.js"
    "shared/auth/supabaseAuth.js"
    "shared/prompts/facialAnalysisPrompt.js"
    "api/analyze.js"
    "api/check-quality.js"
    "backend/server.js"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✓${NC} $file"
    else
        echo -e "${RED}✗${NC} $file missing"
    fi
done

echo ""
echo "===================================="
echo "📋 Summary"
echo "===================================="
echo ""
echo "To start development:"
echo ""
echo "  Terminal 1 (Backend):"
echo "    cd backend"
echo "    npm start"
echo ""
echo "  Terminal 2 (Frontend):"
echo "    npm run dev"
echo ""
echo "Then open: http://localhost:5173"
echo ""

