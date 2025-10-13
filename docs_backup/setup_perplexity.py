#!/usr/bin/env python3
"""
Perplexity API Setup Guide
This script helps you set up Perplexity API for real-time web search
"""

print("=" * 70)
print("🔧 PERPLEXITY API SETUP GUIDE")
print("=" * 70)

print("""
🌐 PERPLEXITY AI - REAL-TIME WEB SEARCH

Perplexity AI provides the most advanced real-time web search capabilities
for your chatbot. It's much better than DuckDuckGo for current information!

📋 SETUP STEPS:

1. 🌐 Visit: https://perplexity.ai/settings/api
2. 📝 Create an account or sign in
3. 🔑 Generate a new API key
4. 📋 Copy your API key (starts with 'pplx-')
5. ✏️  Update complete_ai_server.py:

   Find this line:
   'PERPLEXITY_API_KEY': 'pplx-YOUR-ACTUAL-API-KEY-HERE'
   
   Replace with your real API key:
   'PERPLEXITY_API_KEY': 'pplx-your-actual-key'

💰 PRICING (Very affordable):
• Free tier: 5 requests per day
• Pro plan: $20/month for 5000+ requests
• Pro+ plan: $200/month for unlimited

⚡ FEATURES:
• Real-time web search
• Current news and data
• Multiple sources
• High accuracy
• Fast responses

🔧 FALLBACK:
If you don't have a Perplexity API key, the system will use fallback
search methods and still provide helpful responses.

🚀 BENEFITS:
Your chatbot will have access to:
• Latest news and current events
• Real-time stock prices and market data  
• Current weather information
• Recent updates and developments
• Live information from the web
""")

print("=" * 70)
print("Once you've added your Perplexity API key, restart the server!")
print("python complete_ai_server.py")
print("=" * 70)

# Test if current key is set
try:
    import sys
    import os
    
    # Read the current server file to check API key status
    server_file = 'complete_ai_server.py'
    if os.path.exists(server_file):
        with open(server_file, 'r', encoding='utf-8') as f:
            content = f.read()
            
        if 'pplx-YOUR-ACTUAL-API-KEY-HERE' in content:
            print("⚠️  STATUS: Perplexity API key not configured yet")
            print("   Please follow the steps above to add your API key")
        elif "'PERPLEXITY_API_KEY': 'pplx-" in content and len(content.split("'PERPLEXITY_API_KEY': 'pplx-")[1].split("'")[0]) > 20:
            print("✅ STATUS: Perplexity API key appears to be configured!")
            print("   Your chatbot now has real-time web search capabilities!")
        else:
            print("🔍 STATUS: Please check your Perplexity API key configuration")
    else:
        print("❌ complete_ai_server.py not found in current directory")
        
except Exception as e:
    print(f"ℹ️  Could not check API key status: {e}")

print("\n🎯 Ready to test? Start your server and try asking about:")
print("   • 'What's the latest news today?'")
print("   • 'Current weather in [your city]'") 
print("   • 'What happened this week?'")
print("   • 'Latest developments in AI'")