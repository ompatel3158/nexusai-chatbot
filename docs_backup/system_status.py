#!/usr/bin/env python3
"""
System Status Checker - Verify all components are working
"""

import requests
import json
import time
import socket

def check_port_open(host, port):
    """Check if a port is open"""
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(1)
        result = sock.connect_ex((host, port))
        sock.close()
        return result == 0
    except:
        return False

def test_backend_health():
    """Test backend server health"""
    try:
        response = requests.get('http://localhost:8000/health', timeout=5)
        if response.status_code == 200:
            data = response.json()
            return True, data
        return False, f"HTTP {response.status_code}"
    except Exception as e:
        return False, str(e)

def test_backend_ai():
    """Test AI endpoint"""
    try:
        payload = {
            "messages": [{"role": "user", "content": "Hello, test message"}]
        }
        response = requests.post('http://localhost:8000/api/gemini', 
                               json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return True, data.get('response', 'No response field')
        return False, f"HTTP {response.status_code}"
    except Exception as e:
        return False, str(e)

def test_file_server():
    """Test file server"""
    try:
        response = requests.get('http://localhost:3000/index.html', timeout=5)
        return response.status_code == 200, response.status_code
    except Exception as e:
        return False, str(e)

def run_system_check():
    """Run comprehensive system check"""
    print("🔍 AI CHATBOT SYSTEM STATUS CHECK")
    print("=" * 50)
    
    # Check ports
    print("\n📡 Port Status:")
    backend_port_open = check_port_open('localhost', 8000)
    frontend_port_open = check_port_open('localhost', 3000)
    
    print(f"  Backend (8000): {'✅ OPEN' if backend_port_open else '❌ CLOSED'}")
    print(f"  Frontend (3000): {'✅ OPEN' if frontend_port_open else '❌ CLOSED'}")
    
    # Test backend health
    print("\n🤖 Backend Health:")
    health_ok, health_data = test_backend_health()
    if health_ok:
        print(f"  ✅ Health Check: {health_data.get('status', 'unknown')}")
        print(f"  📝 Message: {health_data.get('message', 'No message')}")
    else:
        print(f"  ❌ Health Check Failed: {health_data}")
    
    # Test AI functionality
    print("\n🧠 AI Functionality:")
    ai_ok, ai_response = test_backend_ai()
    if ai_ok:
        print(f"  ✅ AI Response: {ai_response[:100]}...")
    else:
        print(f"  ❌ AI Test Failed: {ai_response}")
    
    # Test file server
    print("\n📁 File Server:")
    file_ok, file_status = test_file_server()
    print(f"  {'✅ HTML Served' if file_ok else '❌ File Server Failed'}: {file_status}")
    
    # Overall status
    print("\n" + "=" * 50)
    all_ok = backend_port_open and health_ok and ai_ok and frontend_port_open and file_ok
    
    if all_ok:
        print("🎉 SYSTEM STATUS: ALL SYSTEMS GO!")
        print("✅ Your chatbot is ready to use!")
        print("🌐 Open: http://localhost:3000/index.html")
    else:
        print("⚠️ SYSTEM STATUS: ISSUES DETECTED")
        if not backend_port_open:
            print("   - Start backend server: python guaranteed_ai_server.py")
        if not frontend_port_open:
            print("   - Start file server: python file_server.py")
        if not (health_ok and ai_ok):
            print("   - Check backend server logs for errors")
    
    print("=" * 50)

if __name__ == '__main__':
    run_system_check()