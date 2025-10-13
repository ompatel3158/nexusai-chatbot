#!/usr/bin/env python3
"""
Test script to validate the updated Gemini API integration through the Flask server
"""

import requests
import json

SERVER_URL = "http://127.0.0.1:5000"

def test_gemini_api():
    """Test the Gemini API endpoint with the new SDK"""
    print("🧪 Testing Updated Gemini API Integration")
    print("=" * 50)
    
    # Test data for Gemini API
    test_data = {
        "model": "gemini-2.0-flash-exp",
        "messages": [
            {"role": "user", "content": "Explain the benefits of the new Google genai SDK in 2-3 sentences"}
        ],
        "options": {
            "max_tokens": 200,
            "temperature": 0.7
        }
    }
    
    try:
        print(f"📡 Sending request to: {SERVER_URL}/api/gemini")
        response = requests.post(
            f"{SERVER_URL}/api/gemini",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"📊 Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Success: {result.get('success', False)}")
            
            if 'data' in result and result['data'].get('response'):
                print(f"🤖 Gemini Response: {result['data']['response']}")
                print(f"📈 Usage: {result['data'].get('usage', {})}")
                print(f"🔧 Model Used: {result['data'].get('model', 'N/A')}")
            else:
                print("❌ No response data received")
                
        else:
            print(f"❌ Error: {response.status_code}")
            print(f"📄 Response: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")

def test_server_health():
    """Test server health endpoint"""
    try:
        response = requests.get(f"{SERVER_URL}/health", timeout=10)
        if response.status_code == 200:
            print("✅ Server health check passed")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except:
        print("❌ Server not responding")
        return False

if __name__ == "__main__":
    print("🔍 Checking server availability...")
    if test_server_health():
        print()
        test_gemini_api()
    else:
        print("❌ Server is not available. Please start the Flask server first.")
    
    print("\n🎯 Test Complete!")