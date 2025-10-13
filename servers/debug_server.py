#!/usr/bin/env python3
"""
Minimal AI Server - Debug Version
"""

from flask import Flask, jsonify
from flask_cors import CORS
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

print("🚀 MINIMAL AI SERVER - DEBUG VERSION")
print("=" * 50)

app = Flask(__name__)
CORS(app)

@app.route('/health', methods=['GET'])
def health_check():
    print("🔍 Health check endpoint called!")
    return jsonify({
        "status": "healthy",
        "message": "Minimal server running!",
        "service": "debug-ai-server"
    })

@app.route('/', methods=['GET'])
def home():
    print("🏠 Home endpoint called!")
    return "Minimal AI Server is Running! Visit /health for status."

if __name__ == '__main__':
    print("📍 Starting server on localhost:5001") 
    try:
        # Try port 5001 first in case 5000 has issues
        app.run(host='localhost', port=5001, debug=False, use_reloader=False, threaded=True)
    except Exception as e:
        print(f"❌ Server error on port 5001: {e}")
        try:
            print("📍 Trying port 5002...")
            app.run(host='0.0.0.0', port=5002, debug=False, use_reloader=False, threaded=True)
        except Exception as e2:
            print(f"❌ Server error on port 5002: {e2}")
            import traceback
            traceback.print_exc()