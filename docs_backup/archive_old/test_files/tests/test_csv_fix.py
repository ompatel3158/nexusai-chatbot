#!/usr/bin/env python3
"""
Simple test for CSV formatting fix
"""

import requests
import json

def test_csv_formatting():
    """Test CSV formatting without code blocks"""
    print("📊 Testing CSV Formatting Fix")
    print("=" * 40)
    
    # Use the working model from our previous tests
    test_data = {
        "model": "gemini-2.0-flash-exp",  # Use the working experimental model
        "messages": [
            {"role": "user", "content": "Create sample CSV data showing sales for 3 products: Laptops, Tablets, Phones with columns Product, Sales, Revenue. Display as a clean readable table without any code formatting or markdown."}
        ]
    }
    
    try:
        response = requests.post(
            "http://127.0.0.1:5000/api/gemini",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success') and 'data' in result:
                response_text = result['data']['response']
                print("📋 Response:")
                print("-" * 50)
                print(response_text)
                print("-" * 50)
                
                # Check formatting
                if '```' in response_text:
                    print("⚠️ Warning: Response contains code blocks (```)")
                else:
                    print("✅ CSV formatting fix working - no code blocks!")
                    
            else:
                print(f"❌ API Error: {result}")
        else:
            print(f"❌ HTTP Error {response.status_code}")
            try:
                error_info = response.json()
                print(f"Error details: {error_info}")
            except:
                print(f"Raw response: {response.text}")
                
    except Exception as e:
        print(f"❌ Test failed: {e}")

def test_server_health():
    """Quick health check"""
    try:
        response = requests.get("http://127.0.0.1:5000/health", timeout=5)
        print(f"✅ Server responding: {response.status_code}")
        return response.status_code == 200
    except:
        print("❌ Server not responding")
        return False

if __name__ == "__main__":
    print("🧪 Testing Enhanced Gemini Features")
    print("=" * 50)
    
    if test_server_health():
        print()
        test_csv_formatting()
    else:
        print("Server not available")
    
    print("\n🎯 Test Complete!")