# PowerShell Setup Script for Analytics & SEO
# Run this in PowerShell: .\setup-analytics.ps1

Write-Host "🚀 FACE│SCIENT Analytics & SEO Setup" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Google Analytics 4" -ForegroundColor Yellow
Write-Host "1. Visit: https://analytics.google.com/"
Write-Host "2. Create a new GA4 property"
Write-Host "3. Get your Measurement ID (format: G-XXXXXXXXXX)"
Write-Host ""
$GA_ID = Read-Host "Enter your Google Analytics Measurement ID"

if ($GA_ID) {
    # Replace in index.html
    $content = Get-Content -Path "index.html" -Raw
    $content = $content -replace "GA_MEASUREMENT_ID", $GA_ID
    Set-Content -Path "index.html" -Value $content
    Write-Host "✓ Google Analytics ID configured" -ForegroundColor Green
} else {
    Write-Host "No GA ID provided. Skipping..." -ForegroundColor Red
}

Write-Host ""
Write-Host "Step 2: Microsoft Clarity" -ForegroundColor Yellow
Write-Host "1. Visit: https://clarity.microsoft.com/"
Write-Host "2. Sign up and add your website"
Write-Host "3. Get your Project ID"
Write-Host ""
$CLARITY_ID = Read-Host "Enter your Microsoft Clarity Project ID"

if ($CLARITY_ID) {
    $content = Get-Content -Path "index.html" -Raw
    $content = $content -replace "PROJECT_ID", $CLARITY_ID
    Set-Content -Path "index.html" -Value $content
    Write-Host "✓ Microsoft Clarity ID configured" -ForegroundColor Green
} else {
    Write-Host "No Clarity ID provided. Skipping..." -ForegroundColor Red
}

Write-Host ""
Write-Host "Step 3: Environment Variables" -ForegroundColor Yellow
Write-Host "Creating .env file..."

$envContent = @"
# Analytics IDs
VITE_GA_MEASUREMENT_ID=$GA_ID
VITE_CLARITY_PROJECT_ID=$CLARITY_ID
"@

Set-Content -Path ".env" -Value $envContent
Write-Host "✓ .env file created" -ForegroundColor Green

Write-Host ""
Write-Host "Step 4: Vercel Environment Variables" -ForegroundColor Yellow
Write-Host "Add these to your Vercel project settings:"
Write-Host ""
Write-Host "VITE_GA_MEASUREMENT_ID = $GA_ID" -ForegroundColor Cyan
Write-Host "VITE_CLARITY_PROJECT_ID = $CLARITY_ID" -ForegroundColor Cyan
Write-Host ""
Write-Host "Or run these commands:" -ForegroundColor Yellow
Write-Host "vercel env add VITE_GA_MEASUREMENT_ID" -ForegroundColor Green
Write-Host "vercel env add VITE_CLARITY_PROJECT_ID" -ForegroundColor Green
Write-Host ""

Write-Host "Step 5: Build and Test" -ForegroundColor Yellow
Write-Host "Running build..."
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Build successful" -ForegroundColor Green
} else {
    Write-Host "✗ Build failed. Check errors above." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Create an OG image (1200x630px) and save as public/og-image.jpg"
Write-Host "2. Deploy to Vercel: git push"
Write-Host "3. Submit your sitemap to:"
Write-Host "   - Google Search Console: https://search.google.com/search-console"
Write-Host "   - Bing Webmaster: https://www.bing.com/webmasters"
Write-Host "4. Test your site: https://face-ai-dev.vercel.app/"
Write-Host ""
Write-Host "📚 Read ANALYTICS_SEO_SETUP.md for detailed instructions" -ForegroundColor Cyan
Write-Host ""

# Open setup guide
$response = Read-Host "Open setup guide now? (Y/N)"
if ($response -eq "Y" -or $response -eq "y") {
    Start-Process "ANALYTICS_SEO_SETUP.md"
}
