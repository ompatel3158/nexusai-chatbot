# 🔧 Update Frontend Script

This PowerShell script will automatically update your frontend to use the cloud backend.

## Usage

1. Open PowerShell
2. Navigate to your project directory
3. Run:

```powershell
.\update_frontend_url.ps1 "https://your-app-name.onrender.com"
```

## What it does

- Updates `BACKEND_API_URL` in `index_java.js` (line 70)
- Updates health check URL in `testBackendConnection()` (line 82)
- Creates a backup of your original file
- Shows confirmation message

## Manual Update (if you prefer)

### Step 1: Open `index_java.js`

### Step 2: Find line 70
```javascript
const BACKEND_API_URL = 'http://localhost:5000/api';
```

### Step 3: Replace with your cloud URL
```javascript
const BACKEND_API_URL = 'https://your-app-name.onrender.com/api';
```

### Step 4: Find line 82
```javascript
const response = await fetch('http://localhost:5000/health');
```

### Step 5: Replace with your cloud URL
```javascript
const response = await fetch('https://your-app-name.onrender.com/health');
```

### Step 6: Save and test!

## Examples of URLs

**Render:**
```javascript
const BACKEND_API_URL = 'https://nexusai-backend.onrender.com/api';
```

**Railway:**
```javascript
const BACKEND_API_URL = 'https://nexusai-backend.up.railway.app/api';
```

**Heroku:**
```javascript
const BACKEND_API_URL = 'https://nexusai-backend.herokuapp.com/api';
```

## Testing After Update

1. Open `index_modern.html` in browser
2. Open browser console (F12)
3. Look for:
   ```
   ✅ Backend server connected: healthy
   ```
4. If you see ❌ error:
   - Check URL is correct (no typos)
   - Verify backend is running (visit URL in browser)
   - Check CORS is configured (ALLOWED_ORIGINS=*)

## Troubleshooting

### Error: "Failed to fetch"
**Solution:** Backend might not be running yet
```powershell
# Check if backend is up:
curl https://your-app-name.onrender.com/health
```

### Error: "CORS policy blocked"
**Solution:** Add to Render environment variables:
```
ALLOWED_ORIGINS=*
```

### Error: "net::ERR_NAME_NOT_RESOLVED"
**Solution:** URL is wrong
- Check spelling
- Make sure it's `https://` not `http://`
- Verify the URL from Render dashboard

## Smart Detection (Advanced)

If you want frontend to work both locally and in cloud:

```javascript
const BACKEND_API_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:5000/api'
  : 'https://your-app-name.onrender.com/api';
```

This automatically detects if you're testing locally or using deployed version.

## Verification Checklist

After updating:
- [ ] Saved `index_java.js`
- [ ] Refreshed browser (Ctrl+F5)
- [ ] Console shows ✅ Backend connected
- [ ] Can send messages
- [ ] Can upload images
- [ ] Search works
- [ ] No red errors in console

## Common Mistakes

❌ **Forgot `/api` at the end**
```javascript
const BACKEND_API_URL = 'https://your-app.onrender.com'; // WRONG
```

✅ **Correct:**
```javascript
const BACKEND_API_URL = 'https://your-app.onrender.com/api'; // CORRECT
```

❌ **Used `http://` instead of `https://`**
```javascript
const BACKEND_API_URL = 'http://your-app.onrender.com/api'; // WRONG
```

✅ **Correct:**
```javascript
const BACKEND_API_URL = 'https://your-app.onrender.com/api'; // CORRECT
```

❌ **Forgot to update health check URL (line 82)**
```javascript
const response = await fetch('http://localhost:5000/health'); // WRONG
```

✅ **Correct:**
```javascript
const response = await fetch('https://your-app.onrender.com/health'); // CORRECT
```

## Success Indicators

When everything works:
1. ✅ Console: "Backend server connected: healthy"
2. ✅ Console: "AI Chatbot initialized with Secure Backend API"
3. ✅ Can send messages without errors
4. ✅ Responses appear normally
5. ✅ No CORS errors
6. ✅ Network tab shows requests to your cloud URL

## Next Steps After Update

1. Test all AI models:
   - [ ] Gemini
   - [ ] DeepSeek/GPT-4 (OpenRouter)
   - [ ] Qwen
   - [ ] Perplexity Search
   - [ ] GPT4All

2. Test image features:
   - [ ] Upload image
   - [ ] Get description
   - [ ] Ask follow-up questions

3. Test history:
   - [ ] Send multiple messages
   - [ ] Verify context is maintained
   - [ ] Check Gemini sees previous conversation

## Need Help?

**Can't find the lines to edit?**
- Press Ctrl+F in your code editor
- Search for: `const BACKEND_API_URL`
- Should find it at line 70

**Changes not taking effect?**
- Hard refresh: Ctrl+F5
- Clear browser cache
- Close and reopen browser

**Still not working?**
- Check browser console for errors
- Verify backend URL in address bar
- Test backend health endpoint directly

---

**Remember:** You only need to change **2 lines** in **1 file** (`index_java.js`)!

Last Updated: December 2024
