#!/usr/bin/env pwsh
# Clean Next.js cache and restart server
# Usage: .\clean-cache.ps1

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                                   ║" -ForegroundColor Cyan
Write-Host "║     🧹 Nettoyage Cache Next.js                                   ║" -ForegroundColor White
Write-Host "║                                                                   ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (!(Test-Path "package.json")) {
    Write-Host "❌ Erreur: package.json introuvable" -ForegroundColor Red
    Write-Host "   Exécuter ce script depuis la racine du projet" -ForegroundColor Yellow
    exit 1
}

# 1. Stop processes on port 3000
Write-Host "1. Vérification port 3000..." -ForegroundColor Yellow
$connections = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($connections) {
    Write-Host "   Arrêt du serveur sur port 3000..." -ForegroundColor Yellow
    foreach ($conn in $connections) {
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    Write-Host "   ✅ Serveur arrêté" -ForegroundColor Green
    Start-Sleep -Seconds 1
} else {
    Write-Host "   ℹ️  Aucun serveur sur port 3000" -ForegroundColor Gray
}

# 2. Clean .next
Write-Host ""
Write-Host "2. Suppression dossier .next..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
    Write-Host "   ✅ .next supprimé" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  .next n'existe pas" -ForegroundColor Gray
}

# 3. Clean node_modules/.cache (optional)
Write-Host ""
Write-Host "3. Suppression node_modules/.cache..." -ForegroundColor Yellow
if (Test-Path "node_modules/.cache") {
    Remove-Item -Recurse -Force node_modules/.cache -ErrorAction SilentlyContinue
    Write-Host "   ✅ node_modules/.cache supprimé" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  node_modules/.cache n'existe pas" -ForegroundColor Gray
}

# 4. Clean out (optional Turso build artifacts)
Write-Host ""
Write-Host "4. Suppression out/..." -ForegroundColor Yellow
if (Test-Path "out") {
    Remove-Item -Recurse -Force out -ErrorAction SilentlyContinue
    Write-Host "   ✅ out/ supprimé" -ForegroundColor Green
} else {
    Write-Host "   ℹ️  out/ n'existe pas" -ForegroundColor Gray
}

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║                                                                   ║" -ForegroundColor Green
Write-Host "║     ✅ Cache Nettoyé avec Succès!                                ║" -ForegroundColor White
Write-Host "║                                                                   ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 Redémarrer le serveur:" -ForegroundColor Yellow
Write-Host "   npm run dev:win" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Dans le navigateur:" -ForegroundColor Yellow
Write-Host "   Ctrl + Shift + R" -ForegroundColor Cyan -NoNewline
Write-Host " (hard refresh)" -ForegroundColor Gray
Write-Host ""
