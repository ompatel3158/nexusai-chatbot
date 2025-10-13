# 🔍 Web Search Setup Guide

Due to CORS restrictions in browsers, the Perplexity API cannot be called directly from JavaScript. This guide shows you how to set up a Python backend server to enable real-time web search.

## 🚀 Quick Setup

### Option 1: Windows (Batch File)
1. Double-click `start_search_server.bat`
2. Wait for the server to start
3. Your chatbot will now have live web search capabilities!

### Option 2: Manual Setup
1. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Start the search server:
   ```bash
   python search_server.py
   ```

3. Server will run on `http://localhost:5001`

## 🔧 How It Works

### Architecture
```
Browser (JavaScript) → Python Backend → Perplexity API → Results
```

1. **JavaScript Frontend**: Your chatbot in the browser
2. **Python Backend**: Proxy server that handles API calls
3. **Perplexity API**: Provides real-time web search results

### API Endpoints

- **`POST /search`**: Basic web search
  ```json
  {
    "query": "latest AI developments 2024",
    "max_results": 5,
    "max_tokens_per_page": 1024,
    "country": "US" // optional
  }
  ```

- **`POST /multi-search`**: Multiple query search
  ```json
  {
    "queries": ["AI trends", "machine learning"],
    "max_results": 5
  }
  ```

- **`GET /health`**: Server health check

## 🛠️ Troubleshooting

### Server Won't Start
- **Missing Dependencies**: Run `pip install flask flask-cors requests`
- **Port In Use**: Change port in `search_server.py` (line 89)
- **Python Not Found**: Install Python 3.7+ from python.org

### API Key Issues
- **Invalid Key**: Update `PERPLEXITY_API_KEY` in `search_server.py`
- **Rate Limits**: Perplexity API has usage limits

### Browser Console Errors
- **Connection Refused**: Make sure Python server is running
- **CORS Errors**: Server should handle CORS automatically

## 📝 Alternative Options

### Option A: Use Current Wikipedia Search
The chatbot already has Wikipedia search working without a server.

### Option B: Manual Search Integration
Users can search manually and paste results into the chat.

### Option C: Browser Extension
Create a browser extension to bypass CORS (advanced).

## 🔑 Security Notes

- Keep your Perplexity API key secure
- Don't commit API keys to version control
- Consider rate limiting for production use

## ✨ Features

### With Python Backend:
- ✅ Real-time web search via Perplexity
- ✅ Regional search by country
- ✅ Multiple query support
- ✅ Rich result formatting
- ✅ Date and source information

### Fallback (No Backend):
- ✅ Wikipedia search and summaries
- ✅ Topic-specific resource guidance
- ✅ Local date/time queries
- ✅ Comprehensive fallback responses

## 🏃‍♂️ Quick Test

1. Start the Python server
2. Ask your chatbot: "What are the latest AI developments in 2024?"
3. You should see live web search results!

---

**Need Help?** Check the server logs for error messages or ask your chatbot about troubleshooting steps.