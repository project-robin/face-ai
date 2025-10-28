# PowerShell Script to Set Vercel Environment Variables for KIE.AI
# Run this script to automatically configure your Vercel project

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Vercel Environment Variables Setup" -ForegroundColor Cyan
Write-Host "KIE.AI Image Transformation" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Check if Vercel CLI is installed
$vercelInstalled = Get-Command vercel -ErrorAction SilentlyContinue

if (-not $vercelInstalled) {
    Write-Host "❌ Vercel CLI not found!" -ForegroundColor Red
    Write-Host "`nPlease install Vercel CLI first:" -ForegroundColor Yellow
    Write-Host "  npm install -g vercel" -ForegroundColor White
    Write-Host "`nOr set variables manually in Vercel Dashboard:" -ForegroundColor Yellow
    Write-Host "  https://vercel.com/dashboard" -ForegroundColor White
    exit 1
}

Write-Host "✅ Vercel CLI found`n" -ForegroundColor Green

# Confirm project
Write-Host "Project: face-ai-dev" -ForegroundColor Yellow
Write-Host "Team: gamingaura24x7-gmailcoms-projects`n" -ForegroundColor Yellow

$confirm = Read-Host "Continue with environment variable setup? (y/n)"
if ($confirm -ne "y") {
    Write-Host "Exiting." -ForegroundColor Red
    exit 0
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Setting Environment Variables..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Function to set environment variable
function Set-VercelEnv {
    param(
        [string]$Name,
        [string]$Value,
        [string]$Environment = "production"
    )
    
    Write-Host "Setting $Name..." -ForegroundColor Yellow
    
    $result = vercel env add $Name $Environment --force 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ $Name set successfully" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Failed to set $Name" -ForegroundColor Red
        Write-Host "  Error: $result" -ForegroundColor Red
    }
}

# KIE.AI Configuration
Write-Host "`n--- KIE.AI Configuration ---`n" -ForegroundColor Cyan

# Set KIE_API_KEY
Write-Host "Enter KIE_API_KEY (default: 05d32f1de7e19db34d6a07855d2fe6ed):" -ForegroundColor Yellow
$kieApiKey = Read-Host
if ([string]::IsNullOrWhiteSpace($kieApiKey)) {
    $kieApiKey = "05d32f1de7e19db34d6a07855d2fe6ed"
}

# Set USE_KIE_IMAGE
Write-Host "`nEnable KIE.AI? (y/n, default: y):" -ForegroundColor Yellow
$enableKie = Read-Host
$useKieImage = if ($enableKie -eq "n") { "false" } else { "true" }

# Set KIE_API_BASE_URL
Write-Host "`nEnter KIE_API_BASE_URL (default: https://api.kie.ai):" -ForegroundColor Yellow
$kieBaseUrl = Read-Host
if ([string]::IsNullOrWhiteSpace($kieBaseUrl)) {
    $kieBaseUrl = "https://api.kie.ai"
}

# Supabase Configuration
Write-Host "`n--- Supabase Configuration ---`n" -ForegroundColor Cyan

Write-Host "Enter SUPABASE_URL (default: https://fuwcmmneoojvjdluuabm.supabase.co):" -ForegroundColor Yellow
$supabaseUrl = Read-Host
if ([string]::IsNullOrWhiteSpace($supabaseUrl)) {
    $supabaseUrl = "https://fuwcmmneoojvjdluuabm.supabase.co"
}

Write-Host "`nEnter SUPABASE_SERVICE_KEY:" -ForegroundColor Yellow
Write-Host "(This is the service_role key from Supabase Dashboard > Settings > API)" -ForegroundColor Gray
$supabaseKey = Read-Host

if ([string]::IsNullOrWhiteSpace($supabaseKey)) {
    Write-Host "`n❌ SUPABASE_SERVICE_KEY is required!" -ForegroundColor Red
    exit 1
}

# Optional: Gemini Fallback
Write-Host "`n--- Optional: Gemini Fallback ---`n" -ForegroundColor Cyan
Write-Host "Add Gemini API key for fallback? (y/n, default: n):" -ForegroundColor Yellow
$addGemini = Read-Host

$geminiKey = ""
if ($addGemini -eq "y") {
    Write-Host "`nEnter GEMINI_API_KEY:" -ForegroundColor Yellow
    $geminiKey = Read-Host
}

# Summary
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Configuration Summary" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "KIE_API_KEY: $kieApiKey" -ForegroundColor White
Write-Host "USE_KIE_IMAGE: $useKieImage" -ForegroundColor White
Write-Host "KIE_API_BASE_URL: $kieBaseUrl" -ForegroundColor White
Write-Host "SUPABASE_URL: $supabaseUrl" -ForegroundColor White
Write-Host "SUPABASE_SERVICE_KEY: ****${supabaseKey.Substring([Math]::Max(0, $supabaseKey.Length - 10))}" -ForegroundColor White

if (-not [string]::IsNullOrWhiteSpace($geminiKey)) {
    Write-Host "GEMINI_API_KEY: ****${geminiKey.Substring([Math]::Max(0, $geminiKey.Length - 10))}" -ForegroundColor White
}

Write-Host "`nProceed with setting these variables? (y/n):" -ForegroundColor Yellow
$finalConfirm = Read-Host

if ($finalConfirm -ne "y") {
    Write-Host "Exiting." -ForegroundColor Red
    exit 0
}

# Set variables using Vercel CLI
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Applying Configuration..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Note: Vercel CLI requires interactive input for env values
# This script provides the commands - you'll need to paste values when prompted

Write-Host "Run these commands manually (Vercel CLI requires interactive input):`n" -ForegroundColor Yellow

Write-Host "vercel env add KIE_API_KEY production" -ForegroundColor White
Write-Host "  Value: $kieApiKey`n" -ForegroundColor Gray

Write-Host "vercel env add USE_KIE_IMAGE production" -ForegroundColor White
Write-Host "  Value: $useKieImage`n" -ForegroundColor Gray

Write-Host "vercel env add KIE_API_BASE_URL production" -ForegroundColor White
Write-Host "  Value: $kieBaseUrl`n" -ForegroundColor Gray

Write-Host "vercel env add SUPABASE_URL production" -ForegroundColor White
Write-Host "  Value: $supabaseUrl`n" -ForegroundColor Gray

Write-Host "vercel env add SUPABASE_SERVICE_KEY production" -ForegroundColor White
Write-Host "  Value: [your service key]`n" -ForegroundColor Gray

if (-not [string]::IsNullOrWhiteSpace($geminiKey)) {
    Write-Host "vercel env add GEMINI_API_KEY production" -ForegroundColor White
    Write-Host "  Value: $geminiKey`n" -ForegroundColor Gray
}

Write-Host "`nOr set them in Vercel Dashboard:" -ForegroundColor Yellow
Write-Host "https://vercel.com/gamingaura24x7-gmailcoms-projects/face-ai-dev/settings/environment-variables`n" -ForegroundColor White

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Alternative: Use Vercel Dashboard" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "1. Go to: https://vercel.com/dashboard" -ForegroundColor White
Write-Host "2. Select: face-ai-dev project" -ForegroundColor White
Write-Host "3. Navigate: Settings → Environment Variables" -ForegroundColor White
Write-Host "4. Add each variable above" -ForegroundColor White
Write-Host "5. Select environment: Production" -ForegroundColor White
Write-Host "6. Click Save" -ForegroundColor White
Write-Host "7. Redeploy the project`n" -ForegroundColor White

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Next Steps" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "1. Set environment variables (see commands above)" -ForegroundColor White
Write-Host "2. Redeploy: vercel --prod" -ForegroundColor White
Write-Host "3. Test transformation feature" -ForegroundColor White
Write-Host "4. Check logs: vercel logs" -ForegroundColor White

Write-Host "`n✅ Setup guide complete!" -ForegroundColor Green
Write-Host "See KIE_SETUP_GUIDE.md for detailed instructions`n" -ForegroundColor Yellow

