#!/usr/bin/env python3
"""
Python backend server for Perplexity search to bypass CORS restrictions
Run this server and call it from your JavaScript frontend
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
import json

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Perplexity API configuration
PERPLEXITY_API_KEY = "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"
PERPLEXITY_BASE_URL = "https://api.perplexity.ai/search"

@app.route('/search', methods=['POST'])
def search():
    try:
        # Get request data
        data = request.get_json()
        query = data.get('query', '')
        max_results = data.get('max_results', 5)
        max_tokens_per_page = data.get('max_tokens_per_page', 1024)
        country = data.get('country', None)
        
        if not query:
            return jsonify({'error': 'Query parameter is required'}), 400
        
        # Prepare request to Perplexity API
        headers = {
            'Authorization': f'Bearer {PERPLEXITY_API_KEY}',
            'Content-Type': 'application/json'
        }
        
        payload = {
            'query': query,
            'max_results': max_results,
            'max_tokens_per_page': max_tokens_per_page
        }
        
        # Add country filter if specified
        if country:
            payload['country'] = country
            
        # Make request to Perplexity API
        response = requests.post(PERPLEXITY_BASE_URL, headers=headers, json=payload)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({
                'error': 'Perplexity API error',
                'status_code': response.status_code,
                'message': response.text
            }), response.status_code
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/multi-search', methods=['POST'])
def multi_search():
    try:
        data = request.get_json()
        queries = data.get('queries', [])
        max_results = data.get('max_results', 5)
        
        if not queries:
            return jsonify({'error': 'Queries parameter is required'}), 400
        
        headers = {
            'Authorization': f'Bearer {PERPLEXITY_API_KEY}',
            'Content-Type': 'application/json'
        }
        
        payload = {
            'query': queries,
            'max_results': max_results
        }
        
        response = requests.post(PERPLEXITY_BASE_URL, headers=headers, json=payload)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({
                'error': 'Perplexity API error',
                'status_code': response.status_code,
                'message': response.text
            }), response.status_code
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'Perplexity Search Proxy'})

if __name__ == '__main__':
    print("🔍 Starting Perplexity Search Server...")
    print("📡 Server will run on http://localhost:5001")
    print("🌐 CORS enabled for browser requests")
    print("🔑 Using Perplexity API key:", PERPLEXITY_API_KEY[:10] + "...")
    
    app.run(debug=True, port=5001, host='0.0.0.0')