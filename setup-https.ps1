# Setup HTTPS for Next.js Local Development
# This creates a self-signed certificate for testing

Write-Host "`n=== Setting up HTTPS for Local Dev ===" -ForegroundColor Cyan

# Create certs directory
$certsDir = ".\certs"
if (!(Test-Path $certsDir)) {
    New-Item -ItemType Directory -Path $certsDir | Out-Null
    Write-Host "Created certs directory" -ForegroundColor Green
}

# Generate self-signed certificate
Write-Host "`nGenerating self-signed certificate..." -ForegroundColor Yellow

$cert = New-SelfSignedCertificate `
    -DnsName "192.168.0.64", "localhost" `
    -CertStoreLocation "cert:\CurrentUser\My" `
    -NotAfter (Get-Date).AddYears(1) `
    -FriendlyName "MAD Services Dev" `
    -KeyUsageProperty All `
    -KeyUsage CertSign, CRLSign, DigitalSignature

Write-Host "Certificate created: $($cert.Thumbprint)" -ForegroundColor Green

# Export certificate
$certPath = Join-Path $certsDir "localhost.pfx"
$certPassword = ConvertTo-SecureString -String "dev-password" -Force -AsPlainText

Export-PfxCertificate -Cert $cert -FilePath $certPath -Password $certPassword | Out-Null
Write-Host "Exported to: $certPath" -ForegroundColor Green

# Export as PEM for Next.js
$pemCertPath = Join-Path $certsDir "localhost.pem"
$pemKeyPath = Join-Path $certsDir "localhost-key.pem"

# Export cert to base64
$certBytes = $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert)
$certPem = [System.Convert]::ToBase64String($certBytes, [System.Base64FormattingOptions]::InsertLineBreaks)
"-----BEGIN CERTIFICATE-----`n$certPem`n-----END CERTIFICATE-----" | Out-File -FilePath $pemCertPath -Encoding ascii

Write-Host "PEM certificate: $pemCertPath" -ForegroundColor Green

# Note about private key (requires OpenSSL for full PEM export)
Write-Host "`n⚠️  For full HTTPS setup, we need OpenSSL to export the private key." -ForegroundColor Yellow
Write-Host "    Alternatively, we'll use Option 2 (ngrok) which is easier." -ForegroundColor Yellow

Write-Host "`n✅ Certificate created! See Option 2 below for easiest setup.`n" -ForegroundColor Green
