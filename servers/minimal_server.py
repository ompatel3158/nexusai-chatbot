#!/usr/bin/env python3
"""
Minimal Flask server to test HuggingFace endpoint 
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import logging

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'Minimal server running'})

@app.route('/api/test', methods=['POST'])
def test():
    logger.info("Test endpoint called!")
    return jsonify({'success': True, 'message': 'Test working!'})

@app.route('/api/generate-image-hf', methods=['POST'])
def hf_test():
    logger.info("HuggingFace endpoint called!")
    try:
        data = request.get_json()
        logger.info(f"Received data: {data}")
        
        return jsonify({
            'success': True,
            'image_base64': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            'model': 'test-model',
            'prompt': data.get('prompt', ''),
            'provider': 'test_mock',
            'warning': 'This is a test response from minimal server'
        })
    except Exception as e:
        logger.error(f"Error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    print("🧪 Starting minimal server on port 5002...")
    app.run(host='127.0.0.1', port=5002, debug=False)
