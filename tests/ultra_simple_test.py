#!/usr/bin/env python3
import socket
import time
import threading

def handle_client(client_socket, addr):
    """Handle client connection"""
    print(f"📡 Connection from {addr}")
    
    try:
        request = client_socket.recv(1024).decode()
        print(f"📝 Request: {request[:100]}...")
        
        # Simple HTTP response
        response = """HTTP/1.1 200 OK
Content-Type: application/json
Access-Control-Allow-Origin: *
Content-Length: 85

{"status": "working", "message": "✅ Ultra Simple Server is WORKING!", "port": 8000}"""
        
        client_socket.send(response.encode())
        print("✅ Response sent")
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        client_socket.close()

def start_ultra_simple_server():
    """Start ultra simple server"""
    HOST = 'localhost'
    PORT = 8000
    
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    
    try:
        server_socket.bind((HOST, PORT))
        server_socket.listen(5)
        print(f"✅ ULTRA SIMPLE SERVER listening on {HOST}:{PORT}")
        print("🌐 Test: http://localhost:8000")
        print("Press Ctrl+C to stop")
        
        while True:
            client_socket, addr = server_socket.accept()
            thread = threading.Thread(target=handle_client, args=(client_socket, addr))
            thread.start()
            
    except KeyboardInterrupt:
        print("\n🛑 Server stopped")
    except Exception as e:
        print(f"❌ Server error: {e}")
    finally:
        server_socket.close()

if __name__ == '__main__':
    start_ultra_simple_server()