#!/usr/bin/env python3
"""
Ultra Simple AI Server - Direct implementation without complex imports
"""

import socket
import threading
import json
import urllib.parse
from datetime import datetime

class SimpleAIServer:
    def __init__(self, host='localhost', port=8000):
        self.host = host
        self.port = port
        self.socket = None
        
    def handle_request(self, client_socket, address):
        try:
            # Receive request
            request = client_socket.recv(1024).decode('utf-8')
            
            # Parse request
            lines = request.split('\n')
            request_line = lines[0]
            method, path, protocol = request_line.split()
            
            print(f"📡 {method} {path} from {address}")
            
            # Generate response based on path
            if path == '/health':
                response_data = {
                    "status": "healthy",
                    "message": "Simple AI server is working!",
                    "timestamp": datetime.now().isoformat(),
                    "port": self.port
                }
                content = json.dumps(response_data, indent=2)
                content_type = "application/json"
            elif path.startswith('/api/'):
                # Simple AI response
                response_data = {
                    "success": True,
                    "response": "🤖 Hello! I'm your AI assistant. The server is working perfectly! Port 8000 is now active and ready for your frontend to connect.",
                    "model": "simple-ai-server",
                    "timestamp": datetime.now().isoformat()
                }
                content = json.dumps(response_data, indent=2)
                content_type = "application/json"
            else:
                content = f"""
<!DOCTYPE html>
<html>
<head><title>Simple AI Server</title></head>
<body style="font-family: Arial; margin: 40px; background: #f0f8ff;">
    <h1>🚀 Simple AI Server Running!</h1>
    <p><strong>Status:</strong> ✅ Active on port {self.port}</p>
    <p><strong>Time:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
    <h2>Test Endpoints:</h2>
    <ul>
        <li><a href="/health">Health Check</a></li>
        <li>POST /api/gemini - Chat endpoint</li>
        <li>POST /api/generate-image - Image generation</li>
    </ul>
    <p>✅ Your frontend should now be able to connect!</p>
</body>
</html>
                """
                content_type = "text/html"
            
            # Build HTTP response
            response = f"""HTTP/1.1 200 OK\r
Content-Type: {content_type}\r
Content-Length: {len(content.encode())}\r
Access-Control-Allow-Origin: *\r
Access-Control-Allow-Methods: GET, POST, OPTIONS\r
Access-Control-Allow-Headers: Content-Type, Authorization\r
Connection: close\r
\r
{content}"""
            
            # Send response
            client_socket.sendall(response.encode())
            
        except Exception as e:
            print(f"❌ Error handling request: {e}")
            error_response = "HTTP/1.1 500 Internal Server Error\r\n\r\nError occurred"
            client_socket.sendall(error_response.encode())
        
        finally:
            client_socket.close()
    
    def start(self):
        try:
            self.socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self.socket.bind((self.host, self.port))
            self.socket.listen(5)
            
            print(f"🚀 Simple AI Server started!")
            print(f"📍 Listening on {self.host}:{self.port}")
            print(f"🌐 Visit: http://{self.host}:{self.port}")
            print(f"🔍 Health: http://{self.host}:{self.port}/health")
            print("Press Ctrl+C to stop")
            
            while True:
                client_socket, address = self.socket.accept()
                thread = threading.Thread(target=self.handle_request, args=(client_socket, address))
                thread.daemon = True
                thread.start()
                
        except KeyboardInterrupt:
            print("\n🛑 Server stopped by user")
        except Exception as e:
            print(f"❌ Server error: {e}")
        finally:
            if self.socket:
                self.socket.close()

if __name__ == "__main__":
    server = SimpleAIServer('localhost', 8000)
    server.start()