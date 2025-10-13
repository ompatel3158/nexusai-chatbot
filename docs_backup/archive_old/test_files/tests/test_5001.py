#!/usr/bin/env python3
"""
Test server connection on port 5001
"""

import requests

def test_port_5001():
    try:
        print("📡 Testing connection to http://localhost:5001/health")
        response = requests.get("http://localhost:5001/health", timeout=5)
        print(f"✅ Success! Status: {response.status_code}")
        print(f"📄 Response: {response.text}")
        return True
    except Exception as e:
        print(f"❌ Failed: {e}")
        return False

if __name__ == "__main__":
    import time
    time.sleep(2)  # Wait for server
    success = test_port_5001()
    
    if success:
        print("🎉 Server is working on port 5001!")
    else:
        print("❌ Server connection failed on port 5001")