# HTTPS Setup with ngrok - Fix GPS Error

**Problem**: "GPS error: Only secure origins are allowed"  
**Cause**: Modern browsers require HTTPS for GPS/Camera APIs  
**Solution**: Use ngrok to create HTTPS tunnel ✅

---

## 🚀 Quick Setup (5 minutes)

### Step 1: Download ngrok

**Option A: Download from Website**
1. Go to: https://ngrok.com/download
2. Click "Download for Windows"
3. Extract ZIP to folder (e.g., `C:\ngrok\`)
4. That's it! (No installation needed)

**Option B: Use Chocolatey** (if you have it)
```powershell
choco install ngrok
```

**Option C: Use winget** (Windows 11)
```powershell
winget install ngrok
```

---

### Step 2: Start ngrok Tunnel

**Open NEW PowerShell window** (keep dev server running in other window):

```powershell
# If you extracted to C:\ngrok:
cd C:\ngrok
.\ngrok http 3001

# Or if installed globally:
ngrok http 3001
```

**You'll see**:
```
ngrok

Session Status                online
Version                       3.x.x
Forwarding                    https://abc123def.ngrok.io -> http://localhost:3001
                              http://abc123def.ngrok.io -> http://localhost:3001

Web Interface                 http://127.0.0.1:4040
```

**Copy the HTTPS URL**: `https://abc123def.ngrok.io` ← THIS IS YOUR NEW URL

---

### Step 3: Update Environment Variables

**Edit `.env.local`**:
```env
DATABASE_URL=file:.data/mad_crm.db
BETTER_AUTH_SECRET=your-secret-key-change-in-production
BETTER_AUTH_URL=https://abc123def.ngrok.io
NEXT_PUBLIC_BETTER_AUTH_URL=https://abc123def.ngrok.io
```

**⚠️ Replace `abc123def` with YOUR actual ngrok URL!**

---

### Step 4: Restart Dev Server

**In your dev server terminal**:
1. Press `Ctrl+C` to stop
2. Run: `npm run dev:win`
3. Server will now use ngrok URL

---

### Step 5: Test on Android

**On your Android device**:
1. Open Chrome
2. Go to: `https://abc123def.ngrok.io` (YOUR ngrok URL)
3. Login: jean.tremblay@madservices.pro / password123
4. Click debug button to test GPS/Camera
5. **Should work now!** ✅

---

## 🎯 What Changed?

**Before (HTTP - ❌ Doesn't work)**:
- URL: `http://192.168.0.64:3001`
- Browser: "GPS not allowed over HTTP"
- Error: "Only secure origins are allowed"

**After (HTTPS via ngrok - ✅ Works)**:
- URL: `https://abc123def.ngrok.io`
- Browser: "Secure site, GPS allowed"
- GPS/Camera: Works perfectly!

---

## 💡 How ngrok Works

```
Android (HTTPS) ←→ ngrok Cloud ←→ Your Computer (HTTP)
  📱                  ☁️              💻
  Secure             Tunnel          Local Dev
```

1. Android connects to `https://abc123def.ngrok.io` (HTTPS ✅)
2. ngrok tunnels to `http://localhost:3001` on your computer
3. Your Next.js dev server serves the app
4. Browser is happy because it sees HTTPS!

---

## 🔍 Verify It's Working

### Check ngrok Web Interface
1. Open: http://127.0.0.1:4040
2. See all requests in real-time
3. Inspect request/response details
4. Very useful for debugging!

### Check GPS Access
1. Click Arrival button
2. Should open camera without GPS error
3. Watermark should show real GPS coordinates
4. No more "Only secure origins" error!

---

## ⚠️ Important Notes

### Free Plan Limitations
- ✅ HTTPS tunnel (what we need!)
- ✅ Random URL each time (e.g., `abc123.ngrok.io`)
- ⚠️ URL changes when you restart ngrok
- ⚠️ Session timeout after 8 hours
- ✅ Perfect for testing!

**When URL changes**:
1. Update `.env.local` with new URL
2. Restart dev server
3. Use new URL on Android

### Keep ngrok Running
- **Don't close** ngrok terminal while testing
- You'll see requests in real-time (cool!)
- Errors will show here if connection drops

### Multiple Devices
- ✅ Works from anywhere (not just local WiFi)
- ✅ Share URL with team for testing
- ✅ Test from real mobile network (not just WiFi)
- ✅ Show demo to client over internet!

---

## 🐛 Troubleshooting

### ngrok says "command not found"
**Solution**: Navigate to ngrok folder first
```powershell
cd C:\ngrok
.\ngrok http 3001
```

### ngrok says "failed to start tunnel"
**Solution**: Check if port 3001 is correct
```powershell
# Check what port dev server is using
# Look for "Local: http://localhost:XXXX" in dev server terminal
# Use that port number
ngrok http XXXX
```

### Still getting GPS error
**Solution**: 
1. Make sure URL starts with `https://` (not `http://`)
2. Clear browser cache on Android
3. Try incognito/private mode
4. Check .env.local has correct ngrok URL

### Connection refused
**Solution**:
1. Make sure dev server is running (`npm run dev:win`)
2. Make sure ngrok is running
3. Check firewall isn't blocking ngrok

### URL changed
**Solution**: 
- Free plan generates new URL each time
- Just update `.env.local` and restart dev server
- Or upgrade to ngrok paid plan for static URL

---

## 📊 Testing Checklist with HTTPS

Now that you have HTTPS, test everything:

### GPS Access ✅
- [ ] Arrival modal shows GPS coordinates
- [ ] Diagnostic video has GPS watermark
- [ ] Repair video has GPS watermark
- [ ] Photos have GPS watermark
- [ ] Coordinates are accurate (not 0,0)

### Camera Access ✅
- [ ] Camera opens for photos
- [ ] Camera opens for videos
- [ ] No permission errors
- [ ] Quality is good

### Full Flow ✅
- [ ] Login works
- [ ] All modals open
- [ ] Videos record 30-90s
- [ ] Photos capture
- [ ] Uploads complete
- [ ] No security errors

---

## 🎓 Alternative: Self-Signed Certificate (Advanced)

**If you don't want to use ngrok**, you can set up self-signed cert:
1. More complex setup
2. Requires OpenSSL
3. Need to trust cert on Android
4. Good for offline testing

**But ngrok is easier for now!** Use that first. ✅

---

## 📱 Final Android Testing Steps

### With ngrok running:

1. **Start ngrok**:
   ```powershell
   ngrok http 3001
   ```

2. **Copy HTTPS URL**: e.g., `https://abc123.ngrok.io`

3. **Update `.env.local`** with that URL

4. **Restart dev server**: `npm run dev:win`

5. **On Android**:
   - Open Chrome
   - Go to ngrok HTTPS URL
   - Login
   - Test all buttons
   - GPS should work! ✅

---

## 🎊 Success!

Once ngrok is running:
- ✅ HTTPS everywhere
- ✅ GPS works on Android
- ✅ Camera works on Android
- ✅ No security errors
- ✅ Can test from anywhere
- ✅ Can demo to others

**You're ready to test for real! 🚀**

---

## 📚 Resources

- ngrok Docs: https://ngrok.com/docs
- ngrok Dashboard: https://dashboard.ngrok.com
- Local Inspect: http://127.0.0.1:4040

**Next**: Test all video/photo capture features with real GPS! 📸🗺️
