#!/usr/bin/env python3
"""
Test the minimal server
"""

import requests
import json

def test_minimal_server():
    url = "http://127.0.0.1:5002/api/generate-image-hf"
    
    data = {
        "prompt": "A beautiful sunset over mountains"
    }
    
    try:
        print(f"🧪 Testing minimal server: {url}")
        
        response = requests.post(
            url,
            headers={'Content-Type': 'application/json'},
            json=data,
            timeout=10
        )
        
        print(f"📊 Response status: {response.status_code}")
        print(f"📄 Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Success! Minimal server works!")
            return True
        else:
            print("❌ Error with minimal server")
            return False
            
    except Exception as e:
        print(f"💥 Exception: {str(e)}")
        return False

if __name__ == "__main__":
    test_minimal_server()