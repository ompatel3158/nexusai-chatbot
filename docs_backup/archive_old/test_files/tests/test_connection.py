#!/usr/bin/env python3
"""
Test server connection using Python requests
"""

import requests
import time

print("🧪 Testing server connection using Python...")

def test_connection():
    try:
        print("📡 Attempting connection to http://127.0.0.1:5000/health")
        response = requests.get("http://127.0.0.1:5000/health", timeout=5)
        print(f"✅ Success! Status: {response.status_code}")
        print(f"📄 Response: {response.text}")
        return True
    except requests.exceptions.ConnectionError as e:
        print(f"❌ Connection Error: {e}")
        return False
    except requests.exceptions.Timeout as e:
        print(f"⏰ Timeout Error: {e}")
        return False
    except Exception as e:
        print(f"🚨 Unexpected Error: {e}")
        return False

if __name__ == "__main__":
    print("Waiting 2 seconds for server to fully start...")
    time.sleep(2)
    
    success = test_connection()
    
    if not success:
        print("\n🔍 Trying alternative localhost addresses...")
        
        alternatives = [
            "http://localhost:5000/health",
            "http://0.0.0.0:5000/health", 
            "http://172.24.68.31:5000/health"
        ]
        
        for url in alternatives:
            try:
                print(f"📡 Testing {url}")
                response = requests.get(url, timeout=5)
                print(f"✅ Success with {url}! Status: {response.status_code}")
                print(f"📄 Response: {response.text}")
                break
            except Exception as e:
                print(f"❌ Failed {url}: {str(e)[:100]}")
        
        print("\n🔍 Checking if server is actually listening...")
        import subprocess
        try:
            result = subprocess.run(['netstat', '-ano'], capture_output=True, text=True)
            for line in result.stdout.split('\n'):
                if ':5000' in line:
                    print(f"🔍 Found: {line.strip()}")
        except Exception as e:
            print(f"❌ Could not run netstat: {e}")
    
    print("\n🎯 Connection test completed.")