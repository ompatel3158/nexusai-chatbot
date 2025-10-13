#!/usr/bin/env python3
"""
Start AI Server - Production Mode
"""

print("🚀 Starting AI Server in Production Mode...")

import subprocess
import sys
import os

# Change to the correct directory
os.chdir(r"B:\My personal Project\chatbot hackathon")

# Start the server
try:
    # First, let's modify the server file temporarily to disable debug mode
    with open('complete_ai_server.py', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace debug=True with debug=False
    content = content.replace('debug=True', 'debug=False')
    
    # Write to a temporary server file
    with open('temp_ai_server.py', 'w', encoding='utf-8') as f:
        f.write(content)
    
    print("✅ Starting server without debug mode...")
    
    # Run the server
    subprocess.run([sys.executable, 'temp_ai_server.py'])
    
except KeyboardInterrupt:
    print("\n🛑 Server stopped by user")
except Exception as e:
    print(f"❌ Error starting server: {e}")
    
finally:
    # Clean up temporary file
    if os.path.exists('temp_ai_server.py'):
        os.remove('temp_ai_server.py')
        print("🧹 Cleaned up temporary files")