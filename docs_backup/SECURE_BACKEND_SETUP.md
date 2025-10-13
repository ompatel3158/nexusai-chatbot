# 🔒 Secure API Backend Setup Guide

## Overview

This secure backend solution moves all API keys from your client-side JavaScript code to a secure Python server. This prevents API key exposure and enhances security.

## 🛠️ Quick Setup

### Step 1: Install Dependencies

**Windows:**
```bash
# Double-click or run:
start_secure_backend.bat
```

**Linux/Mac:**
```bash
# Make executable and run:
chmod +x start_secure_backend.sh
./start_secure_backend.sh
```

**Manual Installation:**
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install requirements
pip install -r requirements_secure.txt
```

### Step 2: Configure Environment

1. Copy `.env.template` to `.env`
2. Add your actual API keys to `.env`:

```env
# Your actual API keys (keep these secret!)
GEMINI_API_KEY=your_actual_gemini_key_here
OPENROUTER_API_KEY=your_actual_openrouter_key_here  
PERPLEXITY_API_KEY=your_actual_perplexity_key_here
NVIDIA_API_KEY=your_actual_nvidia_key_here

# Server configuration
HOST=0.0.0.0
PORT=5000
DEBUG=False
```

### Step 3: Start the Server

```bash
python secure_api_server.py
```

The server will be available at `http://localhost:5000`

## 🔌 API Endpoints

### Health Check
- **GET** `/health` - Server health status

### AI Chat Endpoints
- **POST** `/api/gemini` - Google Gemini AI
- **POST** `/api/openrouter` - OpenRouter models (Grok, DeepSeek, etc.)
- **POST** `/api/search` - Perplexity web search  
- **POST** `/api/generate-image` - NVIDIA image generation
- **POST** `/api/multi-call` - Multiple API calls in sequence

### Request Format Examples

**Gemini Chat:**
```json
{
  "model": "gemini-2.0-flash",
  "messages": [
    {"role": "user", "content": "Hello!"}
  ],
  "options": {
    "temperature": 0.7,
    "max_tokens": 4000
  }
}
```

**OpenRouter Chat:**
```json
{
  "model": "x-ai/grok-4-fast:free", 
  "messages": [
    {"role": "user", "content": "Hello!"}
  ],
  "options": {
    "temperature": 0.7,
    "max_tokens": 4000
  }
}
```

**Web Search:**
```json
{
  "query": "latest AI developments 2024",
  "options": {
    "max_tokens": 2000
  }
}
```

**Image Generation:**
```json
{
  "prompt": "A futuristic cityscape at sunset",
  "options": {
    "max_tokens": 1000,
    "temperature": 0.8
  }
}
```

## 🔒 Security Features

### ✅ What's Now Secure:
- ✅ All API keys moved to server-side
- ✅ Rate limiting on all endpoints
- ✅ CORS protection configured
- ✅ Environment variables for secrets
- ✅ Request validation and sanitization
- ✅ Comprehensive error handling
- ✅ Structured logging for monitoring

### 🛡️ Security Best Practices:

1. **Environment Variables**: Never commit `.env` to version control
2. **HTTPS in Production**: Use SSL/TLS certificates
3. **Rate Limiting**: Configured to prevent abuse
4. **Input Validation**: All requests validated
5. **Error Handling**: No sensitive data in error messages

## 🚀 Production Deployment

### Using Gunicorn (Recommended)
```bash
# Install gunicorn
pip install gunicorn

# Start production server
gunicorn -w 4 -b 0.0.0.0:5000 secure_api_server:app
```

### Using Waitress (Windows-friendly)
```bash
# Install waitress
pip install waitress

# Start production server  
waitress-serve --host=0.0.0.0 --port=5000 secure_api_server:app
```

### Environment Variables for Production
```env
# Production settings
DEBUG=False
HOST=0.0.0.0
PORT=5000
SECRET_KEY=your-super-secret-key-here
RATE_LIMIT_ENABLED=True
ALLOWED_ORIGINS=https://yourdomain.com
LOG_LEVEL=INFO
```

## 📊 Monitoring & Logging

The server provides structured logging:
- Request/response logging
- Error tracking with stack traces
- API usage metrics
- Rate limiting events

Example log output:
```
INFO:secure_api_server:Calling Gemini model: gemini-2.0-flash
INFO:secure_api_server:✅ AI response received via secure backend
ERROR:secure_api_server:Rate limit exceeded for IP 127.0.0.1
```

## 🔧 Troubleshooting

### Common Issues:

**"Module not found" errors:**
```bash
# Ensure virtual environment is activated
source venv/bin/activate  # Linux/Mac
venv\Scripts\activate     # Windows

# Reinstall requirements
pip install -r requirements_secure.txt
```

**"Connection refused" errors:**
- Ensure server is running on localhost:5000
- Check firewall settings
- Verify CORS settings match your frontend domain

**API key errors:**
- Check `.env` file exists and has correct keys
- Verify API keys are valid and have quota remaining
- Check for extra spaces in environment variables

**Rate limiting:**
- Configured limits: 200/day, 50/hour per IP
- Adjust in `secure_api_server.py` if needed

### Debug Mode:
```bash
# Enable debug mode (development only!)
export DEBUG=True  # Linux/Mac
set DEBUG=True     # Windows
python secure_api_server.py
```

## 📋 File Structure

```
chatbot-hackathon/
├── secure_api_server.py       # Main secure backend server
├── requirements_secure.txt    # Python dependencies  
├── .env.template             # Environment template
├── .env                      # Your actual API keys (don't commit!)
├── start_secure_backend.bat  # Windows startup script
├── start_secure_backend.sh   # Linux/Mac startup script
├── index_java.js            # Updated frontend (no API keys!)
└── SECURE_BACKEND_SETUP.md  # This guide
```

## 🎯 Client-Side Changes

Your JavaScript now connects to secure backend:
```javascript
// Old way (INSECURE):
const GEMINI_API_KEY = 'exposed-key';

// New way (SECURE):
const BACKEND_API_URL = 'http://localhost:5000/api';
// All API calls now go through secure backend!
```

## ✅ Verification Checklist

- [ ] Server starts without errors
- [ ] Health check returns 200: `curl http://localhost:5000/health`
- [ ] Frontend connects to backend successfully  
- [ ] No API keys visible in browser DevTools
- [ ] Rate limiting works (test with many requests)
- [ ] All AI models respond correctly
- [ ] Web search functionality works
- [ ] Image generation works
- [ ] Error handling provides user-friendly messages

## 🆘 Support

If you encounter issues:

1. Check the server logs for detailed error messages
2. Verify all API keys are valid and have remaining quota
3. Ensure the virtual environment is properly activated
4. Test individual endpoints with curl or Postman
5. Check CORS settings if frontend can't connect

## 🔮 Future Enhancements

Potential improvements:
- Database integration for chat history
- User authentication and authorization  
- API usage analytics and billing
- Caching layer for improved performance
- Load balancing for multiple instances
- Real-time WebSocket connections
- Advanced rate limiting per user

---

🎉 **Congratulations!** Your chatbot now has enterprise-grade API security!