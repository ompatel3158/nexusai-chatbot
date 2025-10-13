#!/usr/bin/env python3
"""
Simple test server to verify Flask and port 5000 are working
"""

from flask import Flask, jsonify
from flask_cors import CORS

print("🧪 Testing Flask server setup...")

app = Flask(__name__)
CORS(app)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy', 
        'message': 'Test server is working!',
        'port': 5000
    })

@app.route('/', methods=['GET'])
def home():
    return "Test Server is Running! Visit /health for health check."

if __name__ == '__main__':
    print("🚀 Starting test server on http://localhost:5000")
    try:
        app.run(host='0.0.0.0', port=5000, debug=False, use_reloader=False)
    except Exception as e:
        print(f"❌ Test server failed: {e}")
        print("Trying port 5001...")
        try:
            app.run(host='0.0.0.0', port=5001, debug=False, use_reloader=False)
        except Exception as e2:
            print(f"❌ Port 5001 also failed: {e2}")