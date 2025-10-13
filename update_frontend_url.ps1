# Update Frontend URL Script for Cloud Deployment
# Usage: .\update_frontend_url.ps1 "https://your-app-name.onrender.com"

param(
    [Parameter(Mandatory=$true)]
    [string]$BackendURL
)

# Remove trailing slash if present
$BackendURL = $BackendURL.TrimEnd('/')

# File to update
$FilePath = "index_java.js"

# Check if file exists
if (-not (Test-Path $FilePath)) {
    Write-Host "❌ Error: $FilePath not found!" -ForegroundColor Red
    Write-Host "Make sure you're running this script from the project root directory." -ForegroundColor Yellow
    exit 1
}

Write-Host "🔄 Updating frontend to use cloud backend..." -ForegroundColor Cyan
Write-Host "Backend URL: $BackendURL" -ForegroundColor Yellow

# Create backup
$BackupPath = "index_java.js.backup"
Copy-Item $FilePath $BackupPath
Write-Host "✅ Backup created: $BackupPath" -ForegroundColor Green

# Read file content
$content = Get-Content $FilePath -Raw

# Update BACKEND_API_URL (line 70)
$pattern1 = "const BACKEND_API_URL = '[^']*';"
$replacement1 = "const BACKEND_API_URL = '$BackendURL/api';"
$content = $content -replace $pattern1, $replacement1

# Update health check URL (line 82)
$pattern2 = "const response = await fetch\('http://localhost:5000/health'\);"
$replacement2 = "const response = await fetch('$BackendURL/health');"
$content = $content -replace $pattern2, $replacement2

# Write updated content
$content | Set-Content $FilePath -NoNewline

Write-Host ""
Write-Host "✅ Frontend updated successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Changes made:" -ForegroundColor Cyan
Write-Host "  1. BACKEND_API_URL = '$BackendURL/api'" -ForegroundColor White
Write-Host "  2. Health check URL = '$BackendURL/health'" -ForegroundColor White
Write-Host ""
Write-Host "🎯 Next steps:" -ForegroundColor Cyan
Write-Host "  1. Open index_modern.html in browser" -ForegroundColor White
Write-Host "  2. Open browser console (F12)" -ForegroundColor White
Write-Host "  3. Look for: ✅ Backend server connected" -ForegroundColor White
Write-Host "  4. Test sending a message!" -ForegroundColor White
Write-Host ""
Write-Host "💡 To revert changes, restore from: $BackupPath" -ForegroundColor Yellow
Write-Host ""
Write-Host "🚀 Happy chatting!" -ForegroundColor Green
