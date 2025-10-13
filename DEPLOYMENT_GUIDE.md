# 🚀 Cloud Deployment Guide - NexusAI Backend

## Overview
This guide covers deploying your Flask backend to the cloud so you can access it from anywhere.

---

## 🎯 Best Options for Free Deployment

### Option 1: **Render.com** (⭐ RECOMMENDED - Easiest & Free)

#### Why Render?
✅ Free tier with 750 hours/month
✅ Zero config needed
✅ Auto-deploys from GitHub
✅ HTTPS included
✅ Good for Python/Flask
✅ Easy environment variables management

#### Step-by-Step Deployment:

**1. Prepare Your Code**
```bash
# Make sure these files exist in your project:
# ✅ simple_secure_server.py
# ✅ requirements_deploy.txt
# ✅ Procfile
# ✅ runtime.txt
```

**2. Create GitHub Repository**
```bash
# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit for deployment"

# Create new repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/nexusai-backend.git
git branch -M main
git push -u origin main
```

**3. Deploy on Render**

1. Go to https://render.com/
2. Sign up/Login with GitHub
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Configure:
   ```
   Name: nexusai-backend
   Environment: Python 3
   Build Command: pip install -r requirements_deploy.txt
   Start Command: gunicorn simple_secure_server:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120
   ```

6. **Add Environment Variables** (Click "Environment" tab):
   ```
   GEMINI_API_KEY = AIzaSyDG2A_8vqq4m2LLElJ4wTLJsGnXI1ILji8
   OPENROUTER_API_KEY = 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
   PERPLEXITY_API_KEY = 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
   GPT4ALL_API_KEY = g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf
   NVIDIA_API_KEY = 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
   HOST = 0.0.0.0
   PORT = 5000
   LOG_LEVEL = INFO
   ALLOWED_ORIGINS = *
   ```

7. Click "Create Web Service"
8. Wait 3-5 minutes for deployment
9. Your backend URL: `https://nexusai-backend.onrender.com`

**4. Update Frontend**

Edit `index_java.js`:
```javascript
// Change this line (around line 7):
const BACKEND_API_URL = 'https://nexusai-backend.onrender.com/api';
```

✅ **Done!** Your backend is now accessible from anywhere!

---

### Option 2: **Railway.app** (Fast & Modern)

#### Why Railway?
✅ $5 free credit (good for ~500 hours)
✅ Very fast deployments
✅ Modern UI
✅ Auto SSL
✅ GitHub integration

#### Step-by-Step:

1. Go to https://railway.app/
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Railway auto-detects Python
6. Add environment variables in Settings → Variables:
   ```
   GEMINI_API_KEY=AIzaSyDG2A_8vqq4m2LLElJ4wTLJsGnXI1ILji8
   OPENROUTER_API_KEY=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
   PERPLEXITY_API_KEY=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
   GPT4ALL_API_KEY=g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf
   NVIDIA_API_KEY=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
   ```
7. Go to Settings → Networking → Generate Domain
8. Your URL: `https://nexusai-backend.up.railway.app`

---

### Option 3: **Heroku** (Classic & Reliable)

#### Why Heroku?
✅ Industry standard
✅ Eco dynos (free-ish with credit card)
✅ Lots of documentation
✅ Easy scaling

#### Step-by-Step:

**1. Install Heroku CLI**
```bash
# Windows (PowerShell as Admin):
winget install Heroku.HerokuCLI

# Or download from: https://devcenter.heroku.com/articles/heroku-cli
```

**2. Login & Create App**
```bash
heroku login

# Create app
heroku create nexusai-backend

# Add buildpack
heroku buildpacks:set heroku/python
```

**3. Set Environment Variables**
```bash
heroku config:set GEMINI_API_KEY="AIzaSyDG2A_8vqq4m2LLElJ4wTLJsGnXI1ILji8"
heroku config:set OPENROUTER_API_KEY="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"
heroku config:set PERPLEXITY_API_KEY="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"
heroku config:set GPT4ALL_API_KEY="g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf"
heroku config:set NVIDIA_API_KEY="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"
```

**4. Deploy**
```bash
git push heroku main

# View logs
heroku logs --tail

# Open in browser
heroku open
```

Your URL: `https://nexusai-backend.herokuapp.com`

---

### Option 4: **Vercel** (With Python Runtime)

#### Why Vercel?
✅ Super fast edge network
✅ Great for Next.js + API routes
✅ Free hobby tier
✅ Global CDN

#### Configuration:

Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "simple_secure_server.py",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "simple_secure_server.py"
    }
  ],
  "env": {
    "GEMINI_API_KEY": "@gemini_api_key",
    "OPENROUTER_API_KEY": "@openrouter_api_key",
    "PERPLEXITY_API_KEY": "@perplexity_api_key",
    "GPT4ALL_API_KEY": "@gpt4all_api_key",
    "NVIDIA_API_KEY": "@nvidia_api_key"
  }
}
```

Deploy:
```bash
npm install -g vercel
vercel login
vercel

# Add secrets
vercel env add GEMINI_API_KEY
vercel env add OPENROUTER_API_KEY
vercel env add PERPLEXITY_API_KEY
vercel env add GPT4ALL_API_KEY
vercel env add NVIDIA_API_KEY

# Deploy to production
vercel --prod
```

---

## 🔧 Post-Deployment Configuration

### 1. Update Frontend

Edit `index_java.js` (around line 7):
```javascript
// OLD (local):
const BACKEND_API_URL = 'http://localhost:5000/api';

// NEW (deployed):
const BACKEND_API_URL = 'https://YOUR-DEPLOYED-URL/api';

// Examples:
// Render: 'https://nexusai-backend.onrender.com/api'
// Railway: 'https://nexusai-backend.up.railway.app/api'
// Heroku: 'https://nexusai-backend.herokuapp.com/api'
```

### 2. Test Deployment

```bash
# Health check
curl https://YOUR-DEPLOYED-URL/health

# Test Gemini endpoint
curl -X POST https://YOUR-DEPLOYED-URL/api/gemini \
  -H "Content-Type: application/json" \
  -d '{"model":"gemini-1.5-flash","messages":[{"role":"user","content":"Hello!"}]}'
```

### 3. Configure CORS

If you deploy frontend separately, update `ALLOWED_ORIGINS`:

**Render Dashboard:**
1. Go to Environment tab
2. Add/Edit `ALLOWED_ORIGINS`
3. Value: `https://your-frontend-domain.com,https://www.your-frontend-domain.com`

**Railway:**
1. Click Variables
2. Add `ALLOWED_ORIGINS=https://your-frontend-domain.com`

---

## 📊 Comparison Table

| Service | Free Tier | Deployment Time | Difficulty | Best For |
|---------|-----------|-----------------|------------|----------|
| **Render** | 750hrs/mo | ~5 min | ⭐ Easy | Beginners, hobby |
| **Railway** | $5 credit | ~2 min | ⭐⭐ Medium | Fast iteration |
| **Heroku** | Eco dyno | ~10 min | ⭐⭐⭐ Hard | Production apps |
| **Vercel** | Unlimited | ~3 min | ⭐⭐ Medium | Serverless/Edge |

---

## 🐛 Troubleshooting

### Error: "Application Error"
```bash
# Check logs
# Render: Dashboard → Logs
# Railway: Click on service → Logs
# Heroku: heroku logs --tail
```

### Error: "Module not found"
```bash
# Make sure requirements_deploy.txt is correct
# Rebuild application from dashboard
```

### Error: "CORS policy blocked"
```bash
# Add your frontend domain to ALLOWED_ORIGINS
# Example: ALLOWED_ORIGINS=https://myapp.com,http://localhost:5173
```

### Error: "Timeout"
```bash
# Increase timeout in Procfile:
# gunicorn simple_secure_server:app --timeout 300
```

### Cold Start (Render Free Tier)
- Free tier sleeps after 15 min inactivity
- First request takes ~30 seconds to wake up
- Solution: Upgrade to paid ($7/mo for always-on)

---

## 🔒 Security Checklist

✅ **Never commit `.env` file to Git**
```bash
# Add to .gitignore:
echo ".env" >> .gitignore
```

✅ **Use environment variables for all secrets**
- Set them in hosting dashboard, not in code

✅ **Enable HTTPS only**
- All platforms provide free SSL

✅ **Restrict CORS origins**
```python
# Don't use '*' in production
ALLOWED_ORIGINS=https://your-actual-domain.com
```

✅ **Monitor API usage**
- Check Gemini, OpenRouter dashboards regularly
- Set up usage alerts

✅ **Rate limiting** (optional but recommended)
```bash
pip install flask-limiter

# Add to simple_secure_server.py:
from flask_limiter import Limiter
limiter = Limiter(app, key_func=lambda: request.remote_addr)

@limiter.limit("100 per hour")
@app.route('/api/gemini', methods=['POST'])
def gemini_chat():
    ...
```

---

## 💰 Cost Estimates

### Free Tier Limits:
- **Render**: 750 hours/month (enough for hobby use)
- **Railway**: $5 credit (≈500 hours)
- **Heroku**: Limited free dynos (requires credit card)
- **Vercel**: Unlimited (serverless pricing)

### Paid Plans (if you exceed free tier):
- **Render**: $7/month (Basic)
- **Railway**: Pay-as-you-go ($0.000231/GB-hour)
- **Heroku**: $7/month (Eco dynos)
- **Vercel**: $20/month (Pro)

---

## 🎯 Quick Start (Recommended Path)

**For absolute beginners:**
```bash
1. Push code to GitHub
2. Sign up on Render.com
3. Connect GitHub repo
4. Add environment variables
5. Deploy!
6. Update frontend URL
7. Test and enjoy!
```

**Total time: ~15 minutes** ⏱️

---

## 📝 Next Steps

After deployment:
1. ✅ Test all endpoints
2. ✅ Update frontend with new URL
3. ✅ Monitor logs for errors
4. ✅ Set up uptime monitoring (UptimeRobot.com)
5. ✅ Configure custom domain (optional)

---

## 🆘 Need Help?

**Common Issues:**
- Backend won't start → Check logs for missing dependencies
- CORS errors → Update ALLOWED_ORIGINS
- API errors → Verify environment variables are set
- Slow response → Check if free tier is sleeping

**Resources:**
- Render Docs: https://render.com/docs
- Railway Docs: https://docs.railway.app
- Heroku Docs: https://devcenter.heroku.com

---

## ✅ Success Checklist

After deployment, verify:
- [ ] Health check endpoint works: `https://YOUR-URL/health`
- [ ] Gemini API works: Test in frontend
- [ ] OpenRouter works: Test with DeepSeek
- [ ] Search works: Test with Perplexity
- [ ] CORS configured: Frontend can access backend
- [ ] Logs are clean: No errors in dashboard
- [ ] Performance is good: < 3s response times

---

**🎉 Congratulations! Your backend is now accessible from anywhere in the world!**

## Status
📋 **READY FOR DEPLOYMENT**

Last Updated: December 2024
