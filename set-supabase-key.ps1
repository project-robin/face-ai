# PowerShell script to set Supabase anonymous key in .env file

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "SUPABASE KEY SETUP" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

Write-Host "Your Supabase Project URL: " -NoNewline -ForegroundColor Yellow
Write-Host "https://gqfiymyuvmwfhnqvdv.supabase.co`n" -ForegroundColor Green

Write-Host "To get your anonymous key:" -ForegroundColor Yellow
Write-Host "1. Go to: https://supabase.com/dashboard/project/gqfiymyuvmwfhnqvdv/settings/api"
Write-Host "2. Find the 'Project API keys' section"
Write-Host "3. Copy the 'anon public' key (starts with 'eyJ...')`n"

Write-Host "Opening Supabase dashboard in your browser..." -ForegroundColor Cyan
Start-Process "https://supabase.com/dashboard/project/gqfiymyuvmwfhnqvdv/settings/api"

Write-Host "`nWaiting for you to copy the key...`n" -ForegroundColor Yellow

# Prompt for the key
$anonKey = Read-Host "Paste your Supabase anonymous key here"

if ([string]::IsNullOrWhiteSpace($anonKey)) {
    Write-Host "`nError: No key provided. Exiting." -ForegroundColor Red
    exit 1
}

# Validate key format (should start with eyJ)
if (-not $anonKey.StartsWith("eyJ")) {
    Write-Host "`nWarning: The key doesn't start with 'eyJ'. Make sure you copied the correct key." -ForegroundColor Yellow
    $confirm = Read-Host "Continue anyway? (y/n)"
    if ($confirm -ne "y") {
        Write-Host "Exiting." -ForegroundColor Red
        exit 1
    }
}

# Read current .env file
$envPath = Join-Path $PSScriptRoot ".env"
$envContent = ""

if (Test-Path $envPath) {
    $envContent = Get-Content $envPath -Raw
}

# Update or add the VITE_SUPABASE_ANON_KEY
if ($envContent -match "VITE_SUPABASE_ANON_KEY=.*") {
    $envContent = $envContent -replace "VITE_SUPABASE_ANON_KEY=.*", "VITE_SUPABASE_ANON_KEY=$anonKey"
    Write-Host "`nUpdated existing VITE_SUPABASE_ANON_KEY in .env" -ForegroundColor Green
} else {
    if ($envContent -and -not $envContent.EndsWith("`n")) {
        $envContent += "`n"
    }
    $envContent += "VITE_SUPABASE_ANON_KEY=$anonKey`n"
    Write-Host "`nAdded VITE_SUPABASE_ANON_KEY to .env" -ForegroundColor Green
}

# Write back to .env file
Set-Content -Path $envPath -Value $envContent -NoNewline

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "SUCCESS!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Cyan
Write-Host "`nYour .env file has been updated with the Supabase anonymous key." -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Run: npm install (if you haven't already)"
Write-Host "2. Run: npm run dev"
Write-Host "3. Open: http://localhost:5173`n"

Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
