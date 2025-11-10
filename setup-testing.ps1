#!/usr/bin/env pwsh
# Setup script for Playwright E2E testing on Windows

Write-Host "🚀 Setting up Playwright E2E Testing for LegaLens" -ForegroundColor Cyan
Write-Host ""

# Check if .env.test exists
if (Test-Path .env.test) {
    Write-Host "✅ .env.test already exists" -ForegroundColor Green
} else {
    Write-Host "📝 Creating .env.test from template..." -ForegroundColor Yellow
    Copy-Item .env.test.example .env.test
    Write-Host "✅ Created .env.test" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  IMPORTANT: Edit .env.test and add your Cognito test credentials!" -ForegroundColor Red
    Write-Host "   - TEST_COGNITO_EMAIL" -ForegroundColor Yellow
    Write-Host "   - TEST_COGNITO_PASSWORD" -ForegroundColor Yellow
    Write-Host ""
}

# Check if node_modules exists
if (Test-Path node_modules) {
    Write-Host "✅ Dependencies already installed" -ForegroundColor Green
} else {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "✅ Dependencies installed" -ForegroundColor Green
}

# Check if Playwright browsers are installed
Write-Host "🌐 Checking Playwright browsers..." -ForegroundColor Yellow
$playwrightVersion = npx playwright --version
if ($playwrightVersion) {
    Write-Host "✅ Playwright $playwrightVersion installed" -ForegroundColor Green
} else {
    Write-Host "📥 Installing Playwright browsers..." -ForegroundColor Yellow
    npx playwright install chromium
    Write-Host "✅ Playwright browsers installed" -ForegroundColor Green
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Edit .env.test with your Cognito credentials" -ForegroundColor White
Write-Host "2. Start dev server: npm run dev" -ForegroundColor White
Write-Host "3. Run tests: npm run test:e2e:ui" -ForegroundColor White
Write-Host ""
Write-Host "Quick commands:" -ForegroundColor Cyan
Write-Host "  npm run test:e2e          - Run all tests" -ForegroundColor White
Write-Host "  npm run test:e2e:headed   - Watch tests run" -ForegroundColor White
Write-Host "  npm run test:e2e:ui       - Interactive UI mode" -ForegroundColor White
Write-Host "  npm run test:e2e:debug    - Debug mode" -ForegroundColor White
Write-Host "  npm run test:e2e:report   - View test report" -ForegroundColor White
Write-Host ""
Write-Host "📚 See TESTING_QUICKSTART.md for more info" -ForegroundColor Cyan
Write-Host ""
