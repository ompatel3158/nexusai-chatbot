#!/usr/bin/env python3
"""
Simple test server to verify the HuggingFace endpoint
"""

from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route('/api/generate-image-hf', methods=['POST'])
def test_hf_endpoint():
    """Simple test endpoint"""
    try:
        data = request.get_json()
        print(f"Received data: {data}")
        
        return jsonify({
            'success': True,
            'message': 'Test endpoint working!',
            'received_data': data
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    print("🧪 Starting simple test server on port 5001...")
    app.run(host='127.0.0.1', port=5001, debug=True)