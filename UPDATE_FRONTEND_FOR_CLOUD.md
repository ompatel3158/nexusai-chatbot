# 🔗 Update Frontend to Use Cloud Backend

## Quick Steps

### 1. Find Your Deployed Backend URL

After deploying to Render/Railway/Heroku, you'll get a URL like:
- Render: `https://nexusai-backend.onrender.com`
- Railway: `https://nexusai-backend.up.railway.app`
- Heroku: `https://nexusai-backend.herokuapp.com`

### 2. Update `index_java.js`

**Find this line (around line 7):**
```javascript
const BACKEND_API_URL = 'http://localhost:5000/api';
```

**Replace with your cloud URL:**
```javascript
const BACKEND_API_URL = 'https://YOUR-DEPLOYED-URL/api';
```

**Examples:**
```javascript
// For Render:
const BACKEND_API_URL = 'https://nexusai-backend.onrender.com/api';

// For Railway:
const BACKEND_API_URL = 'https://nexusai-backend.up.railway.app/api';

// For Heroku:
const BACKEND_API_URL = 'https://nexusai-backend.herokuapp.com/api';
```

### 3. Test Your Frontend

Open `index_modern.html` in browser and:
1. Send a message to Gemini
2. Try uploading an image to GPT-4
3. Use search with Perplexity
4. Check browser console for errors (F12)

### 4. Verify CORS is Working

If you see CORS errors in console:
```
Access to fetch at 'https://your-backend.com' from origin 'http://localhost' has been blocked by CORS policy
```

**Fix:** Update `ALLOWED_ORIGINS` in your cloud platform:

**Render:**
1. Go to Dashboard → Your Service
2. Click "Environment" tab
3. Add/Update: `ALLOWED_ORIGINS`
4. Value: `*` (for testing) or specific domains

**Railway:**
1. Click on your service
2. Go to Variables tab
3. Add: `ALLOWED_ORIGINS=*`

**Heroku:**
```bash
heroku config:set ALLOWED_ORIGINS="*"
```

### 5. Deploy Frontend (Optional)

If you want your frontend also on cloud:

**Option A: Netlify (Free & Easy)**
1. Drag & drop `index_modern.html` + assets
2. Get URL like: `https://your-app.netlify.app`

**Option B: Vercel (Free)**
```bash
npm install -g vercel
vercel
```

**Option C: GitHub Pages (Free)**
1. Push to GitHub
2. Go to Settings → Pages
3. Select branch → Save
4. Get URL: `https://USERNAME.github.io/REPO`

### 6. Update CORS After Frontend Deployment

Once frontend is deployed, update backend CORS:

```bash
# Instead of ALLOWED_ORIGINS=*
# Use specific domain:
ALLOWED_ORIGINS=https://your-frontend.netlify.app,https://www.your-frontend.netlify.app
```

## Testing Checklist

- [ ] Backend health check works: `curl https://YOUR-BACKEND-URL/health`
- [ ] Frontend can reach backend (no CORS errors)
- [ ] Gemini chat works
- [ ] Image upload works with GPT-4
- [ ] Search works with Perplexity
- [ ] All API keys are working
- [ ] Response times are acceptable (< 5s)

## Troubleshooting

### Problem: Frontend can't connect to backend
**Solution:** Check browser console for exact error
```javascript
// Open browser console (F12)
// Look for red errors
```

### Problem: "Failed to fetch"
**Solutions:**
1. Verify backend URL is correct (no typos)
2. Check backend is running: `curl https://YOUR-URL/health`
3. Check CORS is configured: `ALLOWED_ORIGINS=*`
4. Ensure backend uses HTTPS (not HTTP)

### Problem: "CORS policy blocked"
**Solutions:**
1. Add `*` to `ALLOWED_ORIGINS` (testing only)
2. Add your frontend domain to `ALLOWED_ORIGINS`
3. Restart backend after changing environment variables

### Problem: Requests work locally but not when deployed
**Solutions:**
1. Check mixed content (HTTPS frontend → HTTP backend ❌)
2. Both must use HTTPS ✅
3. Check browser console for certificate errors

## Advanced: Multiple Environments

**Development (localhost):**
```javascript
const BACKEND_API_URL = 'http://localhost:5000/api';
```

**Production (cloud):**
```javascript
const BACKEND_API_URL = 'https://nexusai-backend.onrender.com/api';
```

**Smart Detection:**
```javascript
const BACKEND_API_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:5000/api'
  : 'https://nexusai-backend.onrender.com/api';
```

## Quick Commands

**Test backend health:**
```bash
curl https://YOUR-BACKEND-URL/health
```

**Test Gemini endpoint:**
```bash
curl -X POST https://YOUR-BACKEND-URL/api/gemini \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"gemini-1.5-flash\",\"messages\":[{\"role\":\"user\",\"content\":\"Hello!\"}]}"
```

**View backend logs (Render):**
```bash
# Go to Dashboard → Logs tab
```

**View backend logs (Heroku):**
```bash
heroku logs --tail
```

**Redeploy backend:**
```bash
git push
# Most platforms auto-deploy on push
```

## ✅ Success Criteria

Your setup is complete when:
1. ✅ Frontend loads without errors
2. ✅ Can send messages to all AI models
3. ✅ Image uploads work
4. ✅ Search functionality works
5. ✅ No CORS errors in console
6. ✅ Response times are under 5 seconds
7. ✅ Works from any device/network

---

**🎉 Done! Your chatbot is now fully cloud-powered!**

You can now:
- Access from any device
- Share with friends
- Use on mobile
- No need to run local server

Last Updated: December 2024
