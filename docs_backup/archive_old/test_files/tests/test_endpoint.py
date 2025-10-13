#!/usr/bin/env python3
"""
Test the HuggingFace API endpoint directly
"""

import requests
import json

def test_hf_endpoint():
    url = "http://127.0.0.1:5000/api/generate-image-hf"
    
    data = {
        "prompt": "A beautiful sunset over mountains"
    }
    
    try:
        print(f"🧪 Testing endpoint: {url}")
        print(f"📡 Sending data: {data}")
        
        response = requests.post(
            url,
            headers={'Content-Type': 'application/json'},
            json=data,
            timeout=30
        )
        
        print(f"📊 Response status: {response.status_code}")
        print(f"📋 Response headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Success!")
            print(f"📄 Response data: {json.dumps(result, indent=2)}")
        else:
            print("❌ Error!")
            print(f"📄 Response text: {response.text}")
            
    except Exception as e:
        print(f"💥 Exception: {str(e)}")

if __name__ == "__main__":
    test_hf_endpoint()