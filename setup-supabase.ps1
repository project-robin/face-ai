# Interactive Supabase Setup Script
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   SUPABASE PROJECT SETUP" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Your Supabase organization page is now open in your browser.`n" -ForegroundColor Green

Write-Host "STEP 1: Create or Select Project`n" -ForegroundColor Yellow
Write-Host "Do you have an existing Supabase project for this app?" -ForegroundColor White
Write-Host "If YES: Note down your project name" -ForegroundColor White
Write-Host "If NO: Click 'New project' button to create one`n" -ForegroundColor White

Write-Host "Project Setup Details:" -ForegroundColor Cyan
Write-Host "- Name: face-ai-analysis (or your choice)" -ForegroundColor White
Write-Host "- Database Password: Choose a strong password" -ForegroundColor White
Write-Host "- Region: Choose closest to you" -ForegroundColor White
Write-Host "- Pricing: Free tier is fine for testing`n" -ForegroundColor White

$continue = Read-Host "Have you created/selected a project? (y/n)"

if ($continue -ne "y") {
    Write-Host "`nPlease create or select a project first, then run this script again." -ForegroundColor Yellow
    exit
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "STEP 2: Get Project Details`n" -ForegroundColor Yellow

Write-Host "Now let's get your project information:" -ForegroundColor White
Write-Host "1. Click on your project to open it" -ForegroundColor White
Write-Host "2. Go to Settings > API (or Project Settings > API)`n" -ForegroundColor White

$projectUrl = Read-Host "Enter your Project URL (looks like: https://xxxxxx.supabase.co)"

if ([string]::IsNullOrWhiteSpace($projectUrl)) {
    Write-Host "`nError: Project URL is required!" -ForegroundColor Red
    exit 1
}

# Extract project ID from URL
$projectId = ""
if ($projectUrl -match "https://([^.]+)\.supabase\.co") {
    $projectId = $matches[1]
    Write-Host "`nProject ID detected: $projectId" -ForegroundColor Green
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "STEP 3: Get API Keys`n" -ForegroundColor Yellow

Write-Host "On the same API settings page:" -ForegroundColor White
Write-Host "1. Find 'Project API keys' section" -ForegroundColor White
Write-Host "2. Copy the 'anon public' key (starts with 'eyJ...')`n" -ForegroundColor White

$anonKey = Read-Host "Paste your Supabase anon public key here"

if ([string]::IsNullOrWhiteSpace($anonKey)) {
    Write-Host "`nError: Anon key is required!" -ForegroundColor Red
    exit 1
}

if (-not $anonKey.StartsWith("eyJ")) {
    Write-Host "`nWarning: Key doesn't start with 'eyJ'. Make sure it's the 'anon public' key." -ForegroundColor Yellow
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "STEP 4: Update Configuration Files`n" -ForegroundColor Yellow

# Update .env file
$envPath = ".env"
$envContent = @"
VITE_SUPABASE_URL=$projectUrl
VITE_SUPABASE_ANON_KEY=$anonKey
VITE_GEMINI_API_KEY=
"@

Set-Content -Path $envPath -Value $envContent
Write-Host "✓ Updated .env file" -ForegroundColor Green

# Update supabaseClient.ts with new URL
$clientPath = "src\services\supabaseClient.ts"
if (Test-Path $clientPath) {
    $clientContent = Get-Content $clientPath -Raw
    $clientContent = $clientContent -replace "https://gqfiymyuvmwfhnqvdv\.supabase\.co", $projectUrl
    Set-Content -Path $clientPath -Value $clientContent
    Write-Host "✓ Updated supabaseClient.ts" -ForegroundColor Green
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "STEP 5: Setup Database Tables`n" -ForegroundColor Yellow

Write-Host "Now we need to create the database tables." -ForegroundColor White
Write-Host "Go to your project's SQL Editor and run the migration.`n" -ForegroundColor White

$openSql = Read-Host "Open SQL Editor in browser? (y/n)"
if ($openSql -eq "y" -and $projectId) {
    Start-Process "https://supabase.com/dashboard/project/$projectId/sql"
    Write-Host "`nSQL Editor opened. Copy and paste the migration from:" -ForegroundColor Yellow
    Write-Host "The migration was already applied via MCP, but if you need to reapply:" -ForegroundColor Gray
    Write-Host "Check the SETUP.md file for the database schema." -ForegroundColor Gray
}

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "   SETUP COMPLETE!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Green

Write-Host "Your configuration has been updated with:" -ForegroundColor White
Write-Host "- Project URL: $projectUrl" -ForegroundColor Cyan
Write-Host "- Anon Key: $(($anonKey).Substring(0, 20))..." -ForegroundColor Cyan

Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. The database tables should already be created via MCP" -ForegroundColor White
Write-Host "2. Run: npm install (if not done already)" -ForegroundColor White
Write-Host "3. Run: npm run dev" -ForegroundColor White
Write-Host "4. Open: http://localhost:5173" -ForegroundColor White
Write-Host "5. Test signup and login!`n" -ForegroundColor White

Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
