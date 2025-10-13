#!/usr/bin/env python3
"""
Test script to debug the Gemini API 500 error
"""
import requests
import json

def test_gemini_api():
    url = "http://localhost:5000/api/gemini"
    data = {
        "model": "gemini-1.5-flash",
        "messages": [{"role": "user", "content": "test"}]
    }
    
    try:
        response = requests.post(url, json=data)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        if response.status_code != 200:
            print("ERROR DETAILS:")
            try:
                error_data = response.json()
                print(json.dumps(error_data, indent=2))
            except:
                print("Could not parse error as JSON")
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    test_gemini_api()