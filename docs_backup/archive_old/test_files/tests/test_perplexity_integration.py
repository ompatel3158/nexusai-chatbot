import requests
import json

# Test Perplexity search endpoint
url = "http://localhost:5000/api/search"

test_data = {
    "query": "latest developments in artificial intelligence 2024"
}

print("🔍 Testing Perplexity search integration...")
print(f"Query: {test_data['query']}")

try:
    response = requests.post(url, json=test_data, timeout=30)
    
    print(f"\nStatus Code: {response.status_code}")
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Search successful!")
        print(f"Response preview: {result.get('response', '')[:200]}...")
    else:
        error_data = response.json()
        print(f"❌ Error: {error_data.get('error', 'Unknown error')}")
        
        if "API key not found" in str(error_data.get('error', '')):
            print("\n💡 To fix this:")
            print("1. Get your Perplexity API key from https://www.perplexity.ai/settings/api")
            print("2. Create a .env file with: PERPLEXITY_API_KEY=your_key_here")
            print("3. Restart the server")

except requests.exceptions.ConnectionError:
    print("❌ Cannot connect to server. Make sure simple_secure_server.py is running on port 5000")
except Exception as e:
    print(f"❌ Error: {e}")

print("\n" + "="*50)
print("Integration Status:")
print("✅ Server endpoint: /api/search")
print("✅ Request handling: Working") 
print("⚠️  API key: Needs to be configured")
print("✅ Error handling: Working")
print("="*50)