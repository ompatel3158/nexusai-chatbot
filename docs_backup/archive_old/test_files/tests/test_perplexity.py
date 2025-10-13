#!/usr/bin/env python3
"""Test Perplexity Search API directly with correct endpoint"""

import os
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def test_perplexity_search_api():
    """Test the Perplexity Search API with the correct endpoint"""
    try:
        print("🔍 Testing Perplexity Search API...")
        
        # Get API key
        api_key = os.getenv('PERPLEXITY_API_KEY')
        print(f"🔑 API key check: {'Found' if api_key else 'Missing'}")
        
        if not api_key:
            print("❌ PERPLEXITY_API_KEY not found")
            return False
        
        # Use the correct search endpoint from your cURL examples
        url = 'https://api.perplexity.ai/search'
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        # Test data matching your cURL example
        data = {
            "query": "latest AI developments 2024",
            "max_results": 5,
            "max_tokens_per_page": 1024
        }
        
        print(f"� Making request to: {url}")
        print(f"📡 Request data: {data}")
        
        response = requests.post(url, headers=headers, json=data, timeout=30)
        
        print(f"� Response status: {response.status_code}")
        print(f"📡 Response headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Search API successful!")
            print(f"� Response keys: {list(result.keys()) if isinstance(result, dict) else type(result)}")
            
            # Try to display results in your expected format
            if 'results' in result:
                print(f"📄 Found {len(result['results'])} results:")
                for i, res in enumerate(result['results'][:3]):  # Show first 3
                    print(f"  {i+1}. {res.get('title', 'No title')}: {res.get('url', 'No URL')}")
            else:
                print("📄 Response structure:")
                print(result)
            
            return True
        else:
            print(f"❌ API Error: {response.status_code} - {response.text}")
            return False
            
    except Exception as e:
        import traceback
        print(f"❌ Error: {e}")
        print(f"Full traceback: {traceback.format_exc()}")
        return False

if __name__ == "__main__":
    success = test_perplexity_search_api()
    if success:
        print("\n🎉 Perplexity Search API is working correctly!")
    else:
        print("\n� Perplexity Search API test failed!")