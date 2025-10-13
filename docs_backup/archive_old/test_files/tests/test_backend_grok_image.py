#!/usr/bin/env python3
"""
Test OpenRouter Grok-4-Fast image analysis through the backend server
"""
import requests
import base64
import json

def test_grok_image_analysis():
    """Test Grok-4-Fast image analysis via backend"""
    
    # Test with URL-based image
    url_test_payload = {
        "model": "x-ai/grok-4-fast:free",
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": "What is in this image? Describe it in detail."
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Gfp-wisconsin-madison-the-nature-boardwalk.jpg/2560px-Gfp-wisconsin-madison-the-nature-boardwalk.jpg"
                        }
                    }
                ]
            }
        ],
        "options": {
            "temperature": 0.7,
            "max_tokens": 1000
        }
    }
    
    try:
        print("🧪 Testing Grok-4-Fast image analysis via backend server...")
        
        response = requests.post(
            'http://localhost:5000/api/openrouter',
            json=url_test_payload,
            headers={'Content-Type': 'application/json'},
            timeout=60
        )
        
        print(f"📡 Response Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                print("✅ Grok-4-Fast image analysis successful!")
                print(f"🤖 Response: {data.get('response', 'No response')}")
            else:
                print(f"❌ Backend returned error: {data.get('error', 'Unknown error')}")
        else:
            print(f"❌ HTTP Error: {response.status_code}")
            try:
                error_data = response.json()
                print(f"Error details: {error_data}")
            except:
                print(f"Raw response: {response.text}")
                
    except requests.exceptions.Timeout:
        print("⏰ Request timed out - this might indicate OpenRouter connection issues")
    except requests.exceptions.ConnectionError:
        print("🔌 Connection error - make sure the backend server is running on localhost:5000")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")

if __name__ == "__main__":
    test_grok_image_analysis()