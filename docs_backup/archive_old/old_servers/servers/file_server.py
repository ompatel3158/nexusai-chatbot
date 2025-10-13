#!/usr/bin/env python3
"""
File Server for serving HTML files
"""

import http.server
import socketserver
import os
import webbrowser
import threading
import time

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

def start_file_server():
    """Start file server for HTML files"""
    PORT = 3000
    
    # Change to the project directory
    project_dir = r"b:\My personal Project\chatbot hackathon"
    os.chdir(project_dir)
    
    try:
        with socketserver.TCPServer(("", PORT), CustomHTTPRequestHandler) as httpd:
            print(f"📁 File server running on http://localhost:{PORT}")
            print(f"🌐 Open: http://localhost:{PORT}/index.html")
            print(f"🔧 Test page: http://localhost:{PORT}/connection_test.html")
            print(f"📂 Serving files from: {project_dir}")
            print("Press Ctrl+C to stop")
            
            # Open browser automatically
            def open_browser():
                time.sleep(1)
                webbrowser.open(f'http://localhost:{PORT}/index.html')
            
            browser_thread = threading.Thread(target=open_browser)
            browser_thread.daemon = True
            browser_thread.start()
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n🛑 File server stopped")

if __name__ == '__main__':
    start_file_server()