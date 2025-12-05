# 📱 Mobile Testing Ready with ngrok

**Date**: 2025-11-12
**Status**: ✅ Ready for Mobile Testing

---

## Setup Complete

### Servers Running

1. **Dev Server**: `http://localhost:3000`
   - Next.js running on port 3000
   - Loaded `.env.local` with ngrok URL

2. **ngrok Tunnel**: `https://coral-unluckiest-september.ngrok-free.dev`
   - Forwarding to `localhost:3000`
   - HTTPS enabled (required for GPS/Camera)
   - Accessible from any device

3. **ngrok Inspector**: `http://127.0.0.1:4040`
   - View all requests
   - Debug API calls
   - Monitor traffic

---

## Testing URLs

### 🌐 Mobile Access (HTTPS)
**URL**: https://coral-unluckiest-september.ngrok-free.dev

Use this URL on your mobile device (Android or iOS).

### 💻 Local Access (HTTP)
**URL**: http://localhost:3000

Use this for desktop testing.

---

## Test Credentials

**Tech User**:
- Email: `jean.tremblay@madservices.pro`
- Password: `password123`
- Role: Tech (mobile-first experience)

**Dispatcher**:
- Email: `marie.gagnon@madservices.pro` 
- Password: `password123`
- Role: Dispatcher

**Admin**:
- Email: `pierre.dubois@madservices.pro`
- Password: `password123`
- Role: Admin

---

## Features to Test on Mobile

### ✅ Authentication
- [ ] Login works on ngrok URL
- [ ] Session persists after navigation
- [ ] Logout works correctly

### ✅ GPS Tracking
- [ ] GPS permission requested
- [ ] Location captured on intervention view
- [ ] GPS watermark visible in photos
- [ ] Heartbeat tracking (every 120s)

### ✅ Camera Access
- [ ] Camera permission requested
- [ ] Photo capture works (ArrivalModal, RepairModal, etc.)
- [ ] Video recording works (DiagnosticModal, RepairModal)
- [ ] GPS watermark embedded in media
- [ ] Preview before submit

### ✅ Video Recording
- [ ] 30-90 second enforcement
- [ ] Auto-stop at 90s
- [ ] Real-time watermark overlay (timestamp, GPS)
- [ ] Retake option
- [ ] Upload successful

### ✅ Photo Capture
- [ ] Multiple photos support
- [ ] Required labels enforced
- [ ] Delete/retake individual photos
- [ ] Watermark drawn on canvas
- [ ] Thumbnail preview

### ✅ Modal Flow
- [ ] AcceptanceModal
- [ ] ReadinessModal
- [ ] ArrivalModal (4 photos required)
- [ ] DiagnosticModal (video 30-90s)
- [ ] RepairModal (video + "Réglé?" question)
- [ ] FinalizationModal (photos + report)

### ✅ Offline Support
- [ ] Upload queued when offline
- [ ] Auto-retry when connection restored
- [ ] No data loss

### ✅ Performance
- [ ] App loads quickly
- [ ] Smooth navigation
- [ ] Video/photo capture responsive
- [ ] No memory leaks

---

## How to Test

### Step 1: Open on Mobile Device

**Android**:
1. Open Chrome or Firefox
2. Navigate to: `https://coral-unluckiest-september.ngrok-free.dev`
3. Click "Visit Site" (ngrok warning page)

**iOS (Safari)**:
1. Open Safari
2. Navigate to: `https://coral-unluckiest-september.ngrok-free.dev`
3. Click "Visit Site" (ngrok warning page)

### Step 2: Login

Use tech credentials:
- Email: `jean.tremblay@madservices.pro`
- Password: `password123`

### Step 3: Navigate to Active Intervention

Dashboard → "Interventions Actives" → Select any intervention

### Step 4: Test Modals

Use debug buttons (if available):
- "Debug: Open Acceptance"
- "Debug: Open Diagnostic"
- "Debug: Open Repair"
- etc.

### Step 5: Grant Permissions

When prompted:
- ✅ Allow Location
- ✅ Allow Camera
- ✅ Allow Microphone

### Step 6: Test Features

- Record videos (verify 30-90s enforcement)
- Capture photos (verify GPS watermark)
- Complete full flow (Arrival → Diagnostic → Repair → Finalization)
- Check uploads in IndexedDB

---

## Troubleshooting

### GPS Not Working
**Problem**: "GPS error: Only secure origins are allowed"

**Solution**: Make sure you're using the HTTPS ngrok URL, not HTTP.

### Camera Not Working
**Problem**: Camera permission denied or not showing

**Solutions**:
1. Check browser permissions (Settings → Site Settings)
2. Reload page and allow when prompted
3. Use HTTPS URL (required for camera API)

### Upload Failing
**Problem**: Photos/videos not uploading

**Solutions**:
1. Check network connection
2. Open browser console for errors
3. Check IndexedDB for queued uploads
4. Verify ngrok tunnel is running

### ngrok URL Not Working
**Problem**: "ERR_CONNECTION_REFUSED" or similar

**Solutions**:
1. Verify ngrok is running: `Get-Process ngrok`
2. Check tunnel URL: `curl http://127.0.0.1:4040/api/tunnels`
3. Restart ngrok if needed: `ngrok http 3000`
4. Verify dev server is running on port 3000

### Session Lost After Navigation
**Problem**: Logged out after navigating

**Solutions**:
1. Clear browser cache
2. Verify `.env.local` has correct ngrok URL
3. Restart dev server after env changes
4. Check Better Auth cookies (should be set for ngrok domain)

---

## ngrok Free Plan Limitations

⚠️ **Important**: ngrok free plan has limits:

- ✅ 1 tunnel at a time
- ⚠️ URL changes every restart
- ⚠️ Session timeout after 8 hours
- ⚠️ Bandwidth limits

**If URL changes**:
1. Get new URL: `curl http://127.0.0.1:4040/api/tunnels`
2. Update `.env.local` with new URL
3. Restart dev server
4. Use new URL on mobile

---

## Inspector Tool

**URL**: http://127.0.0.1:4040

Use ngrok inspector to:
- View all HTTP requests
- See request/response headers
- Debug API calls
- Monitor upload progress
- Check authentication flow

---

## Current Configuration

**Files**:
```
.env.local:
  BETTER_AUTH_URL=https://coral-unluckiest-september.ngrok-free.dev
  NEXT_PUBLIC_BETTER_AUTH_URL=https://coral-unluckiest-september.ngrok-free.dev

package.json:
  "dev:win": "set NODE_OPTIONS=--max-old-space-size=4096 && next dev"
```

**Ports**:
- Dev Server: 3000
- ngrok API: 4040
- ngrok Web: 4040

---

## Quick Commands

**Check Status**:
```powershell
# Check if ngrok is running
Get-Process ngrok

# Get tunnel URL
curl http://127.0.0.1:4040/api/tunnels | ConvertFrom-Json | Select-Object -ExpandProperty tunnels | Select-Object public_url

# Check if dev server is running
netstat -ano | findstr :3000
```

**Restart Everything**:
```powershell
# Kill ngrok
Get-Process ngrok | Stop-Process -Force

# Start ngrok on port 3000
ngrok http 3000

# In another terminal: Start dev server
npm run dev:win

# Update .env.local with new ngrok URL
# Restart dev server
```

---

## ✅ Ready for Testing!

Everything is configured and running. You can now:

1. **Open ngrok URL on mobile**: `https://coral-unluckiest-september.ngrok-free.dev`
2. **Login as tech**: jean.tremblay@madservices.pro / password123
3. **Test GPS/Camera/Video features**
4. **Complete full intervention flow**

**GPS and Camera will work** because you're using HTTPS! 🎉

---

## Next Session

When you come back:
1. Check if ngrok is still running
2. If URL changed, update `.env.local` and restart dev
3. Continue testing from where you left off

**Note**: ngrok free sessions timeout after 8 hours. Just restart if needed.
