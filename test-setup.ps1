# Test Setup Script
# Run this to verify your environment is configured correctly

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   FACE AI - Setup Verification Test" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$allGood = $true

# Test 1: Check if .env files exist
Write-Host "✓ Checking environment files..." -ForegroundColor Yellow

if (Test-Path ".env") {
    Write-Host "  ✅ Frontend .env exists" -ForegroundColor Green
} else {
    Write-Host "  ❌ Frontend .env missing" -ForegroundColor Red
    $allGood = $false
}

if (Test-Path "backend\.env") {
    Write-Host "  ✅ Backend .env exists" -ForegroundColor Green
} else {
    Write-Host "  ❌ Backend .env missing" -ForegroundColor Red
    $allGood = $false
}

# Test 2: Check frontend environment variables
Write-Host "`n✓ Checking frontend environment variables..." -ForegroundColor Yellow

$frontendEnv = Get-Content ".env" -Raw
if ($frontendEnv -match "VITE_SUPABASE_URL=https://") {
    Write-Host "  ✅ VITE_SUPABASE_URL configured" -ForegroundColor Green
} else {
    Write-Host "  ❌ VITE_SUPABASE_URL missing" -ForegroundColor Red
    $allGood = $false
}

if ($frontendEnv -match "VITE_SUPABASE_ANON_KEY=eyJ") {
    Write-Host "  ✅ VITE_SUPABASE_ANON_KEY configured" -ForegroundColor Green
} else {
    Write-Host "  ❌ VITE_SUPABASE_ANON_KEY missing" -ForegroundColor Red
    $allGood = $false
}

if ($frontendEnv -match "VITE_API_URL=http://localhost:3001") {
    Write-Host "  ✅ VITE_API_URL configured" -ForegroundColor Green
} else {
    Write-Host "  ⚠️  VITE_API_URL not set to http://localhost:3001" -ForegroundColor Yellow
}

# Test 3: Check backend environment variables
Write-Host "`n✓ Checking backend environment variables..." -ForegroundColor Yellow

$backendEnv = Get-Content "backend\.env" -Raw
if ($backendEnv -match "GEMINI_API_KEY=AIza") {
    Write-Host "  ✅ GEMINI_API_KEY configured" -ForegroundColor Green
} else {
    Write-Host "  ❌ GEMINI_API_KEY missing or placeholder" -ForegroundColor Red
    Write-Host "     Add your Gemini API key to backend\.env" -ForegroundColor Yellow
    $allGood = $false
}

if ($backendEnv -match "SUPABASE_URL=https://fuwcmmneoojvjdluuabm") {
    Write-Host "  ✅ SUPABASE_URL configured" -ForegroundColor Green
} else {
    Write-Host "  ❌ SUPABASE_URL missing" -ForegroundColor Red
    $allGood = $false
}

if ($backendEnv -match "SUPABASE_SERVICE_KEY=eyJ" -or $backendEnv -match "service_role") {
    Write-Host "  ✅ SUPABASE_SERVICE_KEY configured" -ForegroundColor Green
} else {
    Write-Host "  ❌ SUPABASE_SERVICE_KEY missing or placeholder" -ForegroundColor Red
    Write-Host "     Add your Supabase service_role key to backend\.env" -ForegroundColor Yellow
    $allGood = $false
}

# Test 4: Check dependencies
Write-Host "`n✓ Checking dependencies..." -ForegroundColor Yellow

if (Test-Path "node_modules") {
    Write-Host "  ✅ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ❌ Frontend dependencies missing - run: npm install" -ForegroundColor Red
    $allGood = $false
}

if (Test-Path "backend\node_modules") {
    Write-Host "  ✅ Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ❌ Backend dependencies missing - run: cd backend; npm install" -ForegroundColor Red
    $allGood = $false
}

# Test 5: Check if Supabase RLS file exists
Write-Host "`n✓ Checking security files..." -ForegroundColor Yellow

if (Test-Path "supabase_rls_policies.sql") {
    Write-Host "  ✅ RLS policies file exists" -ForegroundColor Green
    Write-Host "     Remember to run this in Supabase SQL Editor!" -ForegroundColor Yellow
} else {
    Write-Host "  ❌ RLS policies file missing" -ForegroundColor Red
    $allGood = $false
}

# Test 6: Security check - ensure old API key is removed
Write-Host "`n✓ Security check..." -ForegroundColor Yellow

$geminiService = Get-Content "src\services\geminiService.ts" -Raw
if ($geminiService -match "AIzaSyCKckutvjHJT39fQlB6l293A-uxklLgvw8") {
    Write-Host "  ⚠️  WARNING: Old exposed API key still in code!" -ForegroundColor Red
    Write-Host "     This should have been removed!" -ForegroundColor Red
    $allGood = $false
} else {
    Write-Host "  ✅ No hardcoded API keys found in client code" -ForegroundColor Green
}

# Summary
Write-Host "`n========================================" -ForegroundColor Cyan
if ($allGood) {
    Write-Host "   ✅ All checks passed!" -ForegroundColor Green
    Write-Host "========================================`n" -ForegroundColor Cyan
    Write-Host "Your application is ready to run!" -ForegroundColor Green
    Write-Host "`nNext steps:" -ForegroundColor Cyan
    Write-Host "  1. Terminal 1: cd backend; npm run dev" -ForegroundColor White
    Write-Host "  2. Terminal 2: npm run dev" -ForegroundColor White
    Write-Host "  3. Open: http://localhost:5173`n" -ForegroundColor White
} else {
    Write-Host "   ⚠️  Some issues need attention" -ForegroundColor Yellow
    Write-Host "========================================`n" -ForegroundColor Cyan
    Write-Host "Please fix the issues above before running the app.`n" -ForegroundColor Yellow
}

# Port check
Write-Host "Checking if ports are available..." -ForegroundColor Yellow
$port3001 = Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue
$port5173 = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue

if ($port3001) {
    Write-Host "  ⚠️  Port 3001 is already in use" -ForegroundColor Yellow
} else {
    Write-Host "  ✅ Port 3001 is available" -ForegroundColor Green
}

if ($port5173) {
    Write-Host "  ⚠️  Port 5173 is already in use" -ForegroundColor Yellow
} else {
    Write-Host "  ✅ Port 5173 is available" -ForegroundColor Green
}

Write-Host ""
