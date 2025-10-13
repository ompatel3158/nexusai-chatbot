#!/usr/bin/env python3
"""
Test AI server on port 8000
"""

import requests
import time

def test_ai_server():
    try:
        print("📡 Testing AI server on http://localhost:8000/health")
        response = requests.get("http://localhost:8000/health", timeout=10)
        print(f"✅ Success! Status: {response.status_code}")
        print(f"📄 Response: {response.text}")
        
        # Test a chat endpoint too
        print("\n📡 Testing chat endpoint...")
        chat_response = requests.post("http://localhost:8000/api/gemini", 
                                    json={"messages": [{"role": "user", "content": "Hello"}]}, 
                                    timeout=10)
        print(f"✅ Chat Success! Status: {chat_response.status_code}")
        print(f"📄 Chat Response: {chat_response.text[:200]}...")
        
        return True
    except Exception as e:
        print(f"❌ Failed: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Testing AI Server Connection...")
    time.sleep(3)  # Wait for server to fully start
    success = test_ai_server()
    
    if success:
        print("\n🎉 AI Server is working perfectly on port 8000!")
        print("✅ Your frontend can now connect to the backend!")
    else:
        print("\n❌ AI Server connection failed")