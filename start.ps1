# MAD CRM Development Server Startup Script
# This script starts the Next.js development server

Write-Host "🚀 Starting MAD CRM Development Server..." -ForegroundColor Cyan

# Check if .env.local exists
if (-not (Test-Path ".env.local")) {
    Write-Host "⚠️  Warning: .env.local file not found" -ForegroundColor Yellow
}

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
}

# Start the development server
Write-Host "🌐 Starting Next.js development server on http://localhost:3000" -ForegroundColor Green
npm run dev
