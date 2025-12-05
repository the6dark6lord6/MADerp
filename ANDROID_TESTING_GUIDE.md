# Android Testing Guide - Video/Photo Capture

**Date**: 2025-11-11  
**Server**: http://192.168.0.64:3001  
**Status**: ✅ Ready for testing

---

## 🚀 Quick Start (Already Done)

✅ Server is running on: **http://192.168.0.64:3001**  
✅ Environment variables updated  
✅ Network accessible

---

## 📱 Step-by-Step Testing on Android

### Step 1: Connect to Same WiFi Network

**Make sure your Android device is on the same WiFi as your computer**:
- Computer IP: 192.168.0.64
- WiFi Network: [Your home/office WiFi]

### Step 2: Open Browser on Android

**Option A: Chrome (Recommended)**
1. Open Chrome on your Android
2. Navigate to: `http://192.168.0.64:3001`
3. You should see the MAD Services login page

**Option B: Firefox (Alternative)**
1. Open Firefox on Android
2. Navigate to: `http://192.168.0.64:3001`

### Step 3: Login

**Test Credentials**:
- Email: `jean.tremblay@madservices.pro`
- Password: `password123`

**Or use auto-fill button** (if visible in dev mode)

### Step 4: Navigate to Test Intervention

After login:
1. Should redirect to `/tech` (tech dashboard)
2. Look for active interventions
3. Click on an intervention to open
4. OR use test incident (if available)

### Step 5: Open Intervention View

Once in intervention view, you'll see **debug buttons** at the top:
- 📋 Acceptance
- 🔧 Readiness
- 📍 Arrival
- 🔍 Diagnostic
- 🔧 Repair
- ✅ Finalization

---

## 🧪 Testing Checklist

### Test 1: Arrival Photos ✅
1. Click **📍 Arrival** debug button
2. Enter problem description: "Test problem"
3. Click "Prendre Photos →"
4. **Should open full-screen camera**
5. Take 4 photos (VIN, Odomètre, Unité, Dommages)
6. Check progress indicator (1/4, 2/4, 3/4, 4/4)
7. Click "Soumettre"
8. Photos should upload
9. Modal should close

**Expected**:
- ✅ Camera access granted
- ✅ Photos have GPS + timestamp watermark
- ✅ Thumbnails visible after capture
- ✅ Can delete and retake
- ✅ Upload works
- ✅ "Téléversement en cours..." shows

**Troubleshooting**:
- If camera blocked: Check Chrome/Firefox permissions in Android settings
- If GPS not available: Enable location services
- If upload fails: Check network connection

---

### Test 2: Diagnostic Video ✅
1. Click **🔍 Diagnostic** debug button
2. Modal opens with instructions
3. Click "📹 Enregistrer Vidéo"
4. **Should open full-screen video recorder**
5. Red REC indicator should show
6. Record for 30+ seconds (talk about test hypothesis)
7. Timer should count up (00:30, 00:31, etc.)
8. Stop button should be enabled after 30s
9. Stop recording
10. Preview video plays
11. Click "Utiliser"
12. Video should upload
13. Click "Soumettre"

**Expected**:
- ✅ Camera opens in video mode
- ✅ REC indicator visible
- ✅ Timer counts up
- ✅ GPS + timestamp watermark visible during recording
- ✅ Cannot stop before 30s (button disabled)
- ✅ Auto-stops at 90s
- ✅ Preview works
- ✅ Upload shows progress
- ✅ RepairModal auto-opens after submit

**Troubleshooting**:
- If no video: Check camera permissions
- If no audio: Check microphone permissions
- If watermark not visible: Check GPS is enabled

---

### Test 3: Repair Video + Photos ✅
1. **Should auto-open after Diagnostic** (or click 🔧 Repair button)
2. Modal shows hypothesis from diagnostic
3. Click "📹 Enregistrer Vidéo"
4. Record repair video (30-90s)
5. Upload video
6. Click "Soumettre Vidéo"
7. Question appears: "Le problème est-il réglé?"
8. Click "✅ OUI"
9. **Photo capture should open automatically**
10. Take 3+ photos (Réparation, Pièces, Vue d'ensemble)
11. Photos upload automatically
12. Modal closes

**Expected**:
- ✅ Video records and uploads
- ✅ Question appears after video
- ✅ Clicking "OUI" opens photo capture
- ✅ Min 3 photos required
- ✅ Required labels shown
- ✅ Photos upload automatically
- ✅ Auto-submits after photos

**Test Alternative: Click "❌ NON"**:
- ✅ Should re-open DiagnosticModal
- ✅ Shows "Tentative #2"
- ✅ New cycle starts

---

### Test 4: Finalization Photos + Report ✅
1. Click **✅ Finalization** debug button
2. Modal shows summary:
   - "2 problèmes traités"
   - Problem #1 with cycles count
   - Problem #2 with cycles count
3. Click "Commencer Finalisation"
4. **Photo capture opens**
5. Take 3+ final photos
6. Photos upload
7. Report form appears
8. Write final report (free text)
9. Click "Finaliser"

**Expected**:
- ✅ Summary displays correctly
- ✅ Photo capture for final photos
- ✅ Min 3 photos required
- ✅ Required labels: Réparation finale, Vue d'ensemble, Client satisfait
- ✅ Large textarea for report
- ✅ Cannot submit without report
- ✅ Photos + report upload
- ✅ Success message appears

---

### Test 5: GPS Watermarks ✅

**Check on all captured media**:

**Videos**:
- ✅ Top-left overlay visible during recording
- ✅ Shows: REC timer, date/time, GPS coords
- ✅ Example: "🔴 REC 00:45, 2025-11-11 14:32:45, 📍 48.1234, -79.5678"

**Photos**:
- ✅ Watermark embedded in image (top-left)
- ✅ Shows: date/time, GPS coords
- ✅ Black semi-transparent background
- ✅ White text

**Test GPS Accuracy**:
1. Go to different location
2. Capture photo/video
3. Check GPS coordinates changed
4. Coordinates should match your actual location (±50m)

---

### Test 6: Offline Mode ✅

**Steps**:
1. Open intervention
2. Turn OFF WiFi on Android
3. Click Diagnostic button
4. Record video
5. Video should show "Téléversement..." then may fail
6. Turn WiFi back ON
7. **Should auto-retry upload** (future feature)

**Expected (Current)**:
- ✅ Video records fine offline
- ⚠️ Upload may fail (shows error)
- ⚠️ Should queue in IndexedDB (implemented but needs manual retry)

**Future**: Auto-retry when network restored

---

### Test 7: Full Flow End-to-End ✅

**Complete intervention simulation**:

1. **Login** → Tech dashboard
2. **Click Acceptance** → Accept intervention
3. **Click Readiness** → "Oui, j'ai tout"
4. **Click Arrival** → Take 4 photos
5. **Click Diagnostic** → Record video (30-90s)
6. **Repair modal auto-opens** → Record video
7. **Click NON** → New cycle
8. **Diagnostic #2** → Record video
9. **Repair #2** → Record video
10. **Click OUI** → Take 3 photos
11. **Finalization auto-opens** → Summary
12. **Take final photos** (3+)
13. **Write report** → Submit
14. **Success!** ✅

**Total media captured**:
- 4 arrival photos
- 2 diagnostic videos
- 2 repair videos
- 3 resolution photos
- 3 finalization photos
- 1 final report
- **Total: 4 videos + 10 photos + 1 report**

---

## 🔍 What to Check

### Camera Quality
- [ ] Video quality acceptable (720p+)
- [ ] Photo quality acceptable (1080p+)
- [ ] Watermarks readable
- [ ] GPS coordinates accurate

### Performance
- [ ] Camera opens quickly (< 2s)
- [ ] Recording starts immediately
- [ ] No lag during recording
- [ ] Upload completes in reasonable time
- [ ] App doesn't crash

### UX
- [ ] Full-screen capture feels native
- [ ] Instructions clear
- [ ] Progress indicators work
- [ ] Error messages helpful
- [ ] Can retake if needed

### Audio (Video only)
- [ ] Microphone captures audio
- [ ] Audio quality acceptable
- [ ] No echo or distortion

---

## 🐛 Common Issues & Fixes

### Issue 1: Camera Permission Denied

**Error**: "Impossible d'accéder à la caméra"

**Fix**:
1. Go to Android Settings
2. Apps → Chrome (or Firefox)
3. Permissions → Camera
4. Set to "Allow"
5. Also check Microphone permission

### Issue 2: GPS Watermark Shows (0, 0)

**Error**: GPS coordinates show as 0.000000, 0.000000

**Fix**:
1. Enable Location Services in Android settings
2. Grant location permission to Chrome/Firefox
3. Go outside or near window (GPS needs sky view)
4. Wait 30s for GPS lock

### Issue 3: Video Won't Upload

**Error**: "Erreur lors du téléversement"

**Fix**:
1. Check WiFi connection
2. File might be too large (should be < 5MB)
3. Check dev server is still running on computer
4. Try recording shorter video

### Issue 4: Can't Access Server

**Error**: "This site can't be reached"

**Fix**:
1. Verify Android and computer on same WiFi
2. Check computer IP: `ipconfig` → 192.168.0.64
3. Check dev server running: `npm run dev:win`
4. Try: `http://192.168.0.64:3001` (note port 3001)
5. Check Windows Firewall (may need to allow port 3001)

### Issue 5: Server Restarted (Port Changed)

**Error**: Port 3001 now shows different port

**Fix**:
1. Kill other Node processes: `taskkill /F /IM node.exe`
2. Restart: `npm run dev:win`
3. Check which port it's using (3000, 3001, 3003, etc.)
4. Update URL in Android browser

---

## 🎯 Success Criteria

**You'll know it works when**:
- ✅ All 4 modals open and capture media
- ✅ Videos record with visible watermarks
- ✅ Photos capture with embedded watermarks
- ✅ All uploads complete successfully
- ✅ Full flow works start to finish
- ✅ No crashes or major bugs
- ✅ GPS coordinates are accurate
- ✅ Media quality is acceptable

---

## 📸 Screenshots to Take

**For documentation/demo**:
1. Login screen
2. Tech dashboard
3. Intervention view with debug buttons
4. Video recording (with REC indicator + watermark)
5. Photo capture (with thumbnails)
6. Upload progress
7. Finalization summary
8. Captured video playing back
9. Captured photo with watermark

---

## 🚦 Next Steps After Testing

### If Everything Works ✅
1. Document any issues found
2. Note performance observations
3. Get feedback on UX
4. Test on iOS device (if available)
5. Move to next MVP feature

### If Issues Found 🐛
1. Document specific error messages
2. Note which device/browser
3. Take screenshots of errors
4. Check browser console for errors (Chrome DevTools)
5. Report back for fixes

---

## 💡 Pro Tips

1. **Test in good lighting** - Camera needs light
2. **Enable all permissions** - Camera, microphone, location
3. **Stay on WiFi** - Uploads need good connection
4. **Use Chrome** - Best PWA support
5. **Clear cache** if weird behavior - Chrome settings → Clear browsing data
6. **Keep screen on** - Android settings → Developer options → Stay awake
7. **Close other apps** - Free up memory
8. **Test outside** if possible - Better GPS lock

---

## 📱 Device Info to Note

**When testing, note**:
- Android version: _______
- Browser: Chrome / Firefox / Other
- Device model: _______
- Screen size: _______
- GPS accuracy: _______
- Upload speed: Fast / Medium / Slow

---

## 🎊 Ready to Test!

**Server URL**: http://192.168.0.64:3001  
**Login**: jean.tremblay@madservices.pro / password123  
**Start with**: Debug buttons for each modal  

**Good luck! Let me know how it goes!** 🚀
