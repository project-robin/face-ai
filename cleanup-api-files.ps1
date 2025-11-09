# Cleanup Script for Vercel 12-Function Limit Fix
# This script safely removes the old API files that have been consolidated into /api/utils.js

Write-Host "🧹 Vercel API Cleanup Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Files to remove (now consolidated into /api/utils.js)
$filesToRemove = @(
    "api\detect-demographics.js",
    "api\merge-face-shape.js",
    "api\quota-status.js"
)

Write-Host "📋 Files to be removed:" -ForegroundColor Yellow
foreach ($file in $filesToRemove) {
    if (Test-Path $file) {
        Write-Host "  ✓ $file (exists)" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $file (not found)" -ForegroundColor Red
    }
}
Write-Host ""

# Verify new consolidated file exists
if (Test-Path "api\utils.js") {
    Write-Host "✅ New consolidated file exists: api\utils.js" -ForegroundColor Green
} else {
    Write-Host "❌ ERROR: api\utils.js not found!" -ForegroundColor Red
    Write-Host "   Please create this file before running cleanup." -ForegroundColor Red
    exit 1
}
Write-Host ""

# Ask for confirmation
Write-Host "⚠️  WARNING: This will permanently delete the old API files." -ForegroundColor Yellow
Write-Host "   They have been consolidated into api\utils.js" -ForegroundColor Yellow
Write-Host ""
$confirmation = Read-Host "Do you want to proceed? (yes/no)"

if ($confirmation -ne "yes") {
    Write-Host ""
    Write-Host "❌ Cleanup cancelled." -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "🗑️  Removing old API files..." -ForegroundColor Cyan

$removedCount = 0
foreach ($file in $filesToRemove) {
    if (Test-Path $file) {
        try {
            Remove-Item $file -Force
            Write-Host "  ✓ Removed: $file" -ForegroundColor Green
            $removedCount++
        } catch {
            Write-Host "  ✗ Failed to remove: $file" -ForegroundColor Red
            Write-Host "    Error: $_" -ForegroundColor Red
        }
    } else {
        Write-Host "  ⊘ Already removed: $file" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "✅ Cleanup complete!" -ForegroundColor Green
Write-Host "   Removed $removedCount file(s)" -ForegroundColor Green
Write-Host ""

# Count remaining API files
Write-Host "📊 API Function Count:" -ForegroundColor Cyan
$apiFiles = Get-ChildItem -Path "api" -Filter "*.js" -Recurse -File
$functionCount = $apiFiles.Count

Write-Host "   Total API functions: $functionCount" -ForegroundColor $(if ($functionCount -le 12) { "Green" } else { "Red" })
Write-Host "   Vercel Hobby limit: 12" -ForegroundColor Yellow

if ($functionCount -le 12) {
    Write-Host ""
    Write-Host "🎉 SUCCESS! You are now under the 12-function limit!" -ForegroundColor Green
    Write-Host "   You can now deploy to Vercel." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "⚠️  WARNING: Still over the limit!" -ForegroundColor Red
    Write-Host "   You have $functionCount functions (limit: 12)" -ForegroundColor Red
}

Write-Host ""
Write-Host "📝 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Commit changes: git add . && git commit -m 'fix: consolidate API routes'" -ForegroundColor White
Write-Host "   2. Push to GitHub: git push origin main" -ForegroundColor White
Write-Host "   3. Vercel will auto-deploy" -ForegroundColor White
Write-Host ""
