@echo off
REM FACE│SCIENT - Setup Verification Script (Windows)
REM Checks if all dependencies and environment variables are configured

echo.
echo ========================================
echo 🔍 FACE│SCIENT - Setup Verification
echo ========================================
echo.

REM Check Node.js
echo 📦 Checking Node.js...
where node >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
    echo ✓ Node.js installed: %NODE_VERSION%
) else (
    echo ✗ Node.js not found. Please install Node.js 18+
    exit /b 1
)

REM Check npm
echo 📦 Checking npm...
where npm >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
    echo ✓ npm installed: %NPM_VERSION%
) else (
    echo ✗ npm not found
    exit /b 1
)

echo.
echo 📁 Checking project structure...

REM Check root dependencies
if exist "node_modules\" (
    echo ✓ Root node_modules exists
) else (
    echo ⚠ Root node_modules missing. Run: npm install
)

REM Check backend dependencies
if exist "backend\node_modules\" (
    echo ✓ Backend node_modules exists
) else (
    echo ⚠ Backend node_modules missing. Run: cd backend ^&^& npm install
)

REM Check shared directory
if exist "shared\" (
    echo ✓ Shared modules directory exists
) else (
    echo ✗ Shared modules directory missing
)

echo.
echo 🔑 Checking environment variables...

REM Check root .env
if exist ".env" (
    echo ✓ Root .env file exists
    findstr /C:"VITE_SUPABASE_URL" .env >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ VITE_SUPABASE_URL configured
    ) else (
        echo   ⚠ VITE_SUPABASE_URL missing
    )
    findstr /C:"VITE_SUPABASE_ANON_KEY" .env >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ VITE_SUPABASE_ANON_KEY configured
    ) else (
        echo   ⚠ VITE_SUPABASE_ANON_KEY missing
    )
) else (
    echo ⚠ Root .env file missing. Copy from .env.example
)

REM Check backend .env
if exist "backend\.env" (
    echo ✓ Backend .env file exists
    findstr /C:"GEMINI_API_KEY" backend\.env >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ GEMINI_API_KEY configured
    ) else (
        echo   ✗ GEMINI_API_KEY missing (REQUIRED)
    )
    findstr /C:"SUPABASE_URL" backend\.env >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ SUPABASE_URL configured
    ) else (
        echo   ⚠ SUPABASE_URL missing
    )
    findstr /C:"SUPABASE_SERVICE_KEY" backend\.env >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ SUPABASE_SERVICE_KEY configured
    ) else (
        echo   ⚠ SUPABASE_SERVICE_KEY missing
    )
) else (
    echo ✗ Backend .env file missing (REQUIRED)
    echo   Create backend\.env with:
    echo   GEMINI_API_KEY=your_key_here
    echo   SUPABASE_URL=your_url_here
    echo   SUPABASE_SERVICE_KEY=your_key_here
)

echo.
echo 📦 Checking Vercel AI SDK dependencies...

if exist "node_modules\ai\" (
    echo ✓ 'ai' package installed (root)
) else (
    echo ⚠ 'ai' package missing (root). Run: npm install ai @ai-sdk/google zod
)

if exist "backend\node_modules\ai\" (
    echo ✓ 'ai' package installed (backend)
) else (
    echo ⚠ 'ai' package missing (backend). Run: cd backend ^&^& npm install ai @ai-sdk/google zod
)

echo.
echo 📄 Checking key files...

if exist "shared\schemas\analysisSchemas.js" (echo ✓ shared\schemas\analysisSchemas.js) else (echo ✗ shared\schemas\analysisSchemas.js missing)
if exist "shared\gemini\geminiClientSDK.js" (echo ✓ shared\gemini\geminiClientSDK.js) else (echo ✗ shared\gemini\geminiClientSDK.js missing)
if exist "shared\auth\supabaseAuth.js" (echo ✓ shared\auth\supabaseAuth.js) else (echo ✗ shared\auth\supabaseAuth.js missing)
if exist "shared\prompts\facialAnalysisPrompt.js" (echo ✓ shared\prompts\facialAnalysisPrompt.js) else (echo ✗ shared\prompts\facialAnalysisPrompt.js missing)
if exist "api\analyze.js" (echo ✓ api\analyze.js) else (echo ✗ api\analyze.js missing)
if exist "api\check-quality.js" (echo ✓ api\check-quality.js) else (echo ✗ api\check-quality.js missing)
if exist "backend\server.js" (echo ✓ backend\server.js) else (echo ✗ backend\server.js missing)

echo.
echo ========================================
echo 📋 Summary
echo ========================================
echo.
echo To start development:
echo.
echo   Terminal 1 (Backend):
echo     cd backend
echo     npm start
echo.
echo   Terminal 2 (Frontend):
echo     npm run dev
echo.
echo Then open: http://localhost:5173
echo.
pause

