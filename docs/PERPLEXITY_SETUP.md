# Perplexity API Setup Instructions

## 1. Get Perplexity API Key

1. Go to https://www.perplexity.ai/settings/api
2. Sign up or log in to your Perplexity account
3. Generate an API key
4. Copy the API key (starts with `pplx-`)

## 2. Set Environment Variable

### Option A: Create .env file (Recommended)
Create a file named `.env` in your project folder with:
```
PERPLEXITY_API_KEY=your_actual_api_key_here
```

### Option B: Set Windows Environment Variable
```powershell
$env:PERPLEXITY_API_KEY="your_actual_api_key_here"
```

### Option C: Set Permanent Windows Environment Variable
1. Open Windows Settings
2. Search for "Environment Variables"
3. Add new system variable:
   - Name: `PERPLEXITY_API_KEY`
   - Value: `your_actual_api_key_here`

## 3. Test the Integration

Once the API key is set, you can test Perplexity search by:

1. Make sure your server is running: `python simple_secure_server.py`
2. Open your chatbot interface
3. Try a search query like "latest news about AI"
4. The search should now use Perplexity instead of DuckDuckGo

## 4. API Features

The Perplexity integration provides:
- Real-time web search
- Current information retrieval
- Better search quality than DuckDuckGo
- Formatted responses with sources

## 5. Troubleshooting

If you get "API key not found" error:
- Check that your .env file is in the same folder as simple_secure_server.py
- Restart the server after setting the environment variable
- Make sure the API key starts with `pplx-`

If you get rate limit errors:
- Perplexity has usage limits on free tier
- Check your usage at https://www.perplexity.ai/settings/api