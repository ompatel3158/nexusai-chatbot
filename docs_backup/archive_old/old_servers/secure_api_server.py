#!/usr/bin/env python3
"""
Secure API Backend Server for Chatbot
Handles all API calls to prevent key exposure in client-side code
"""

import os
import json
import asyncio
import logging
from datetime import datetime
from typing import Dict, List, Optional, Any
from dataclasses import dataclass

import httpx
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import google.generativeai as genai
from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=getattr(logging, os.getenv('LOG_LEVEL', 'INFO')),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)

# Configure CORS
allowed_origins = os.getenv('ALLOWED_ORIGINS', '*').split(',')
CORS(app, origins=allowed_origins)

# Rate limiting
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    enabled=os.getenv('RATE_LIMIT_ENABLED', 'True').lower() == 'true'
)

# API Configuration from environment variables
API_KEYS = {
    'GEMINI_API_KEY': os.getenv('GEMINI_API_KEY'),
    'OPENROUTER_API_KEY': os.getenv('OPENROUTER_API_KEY'), 
    'PERPLEXITY_API_KEY': os.getenv('PERPLEXITY_API_KEY'),
    'NVIDIA_API_KEY': os.getenv('NVIDIA_API_KEY')
}

# Validate API keys
missing_keys = [key for key, value in API_KEYS.items() if not value]
if missing_keys:
    logger.warning(f"Missing API keys: {missing_keys}")
    logger.warning("Some functionality may be limited. Please check your .env file.")

# Initialize Google Gemini if API key is available
if API_KEYS['GEMINI_API_KEY']:
    genai.configure(api_key=API_KEYS['GEMINI_API_KEY'])
    logger.info("✅ Google Gemini initialized")
else:
    logger.warning("⚠️ Google Gemini API key not found")

# API URLs
OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1'
PERPLEXITY_BASE_URL = 'https://api.perplexity.ai'
NVIDIA_IMAGE_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'

@dataclass
class APIResponse:
    success: bool
    data: Any = None
    error: str = None
    status_code: int = 200

class SecureAPIHandler:
    """Handles all external API calls securely"""
    
    def __init__(self):
        self.http_client = httpx.AsyncClient(timeout=120.0)
    
    async def call_gemini(self, model: str, messages: List[Dict], **kwargs) -> APIResponse:
        """Call Google Gemini API"""
        try:
            logger.info(f"Calling Gemini model: {model}")
            
            # Initialize the model
            gemini_model = genai.GenerativeModel(model)
            
            # Convert messages to Gemini format
            if len(messages) == 1:
                # Single message
                response = await asyncio.to_thread(
                    gemini_model.generate_content, 
                    messages[0]['content']
                )
            else:
                # Multi-turn conversation
                chat = gemini_model.start_chat(history=[])
                for msg in messages[:-1]:
                    if msg['role'] == 'user':
                        await asyncio.to_thread(chat.send_message, msg['content'])
                
                # Send final message
                response = await asyncio.to_thread(
                    chat.send_message, 
                    messages[-1]['content']
                )
            
            return APIResponse(
                success=True,
                data={
                    'response': response.text,
                    'model': model,
                    'usage': {
                        'prompt_tokens': response.usage_metadata.prompt_token_count if hasattr(response, 'usage_metadata') else 0,
                        'completion_tokens': response.usage_metadata.candidates_token_count if hasattr(response, 'usage_metadata') else 0
                    }
                }
            )
            
        except Exception as e:
            logger.error(f"Gemini API error: {str(e)}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )
    
    async def call_openrouter(self, model: str, messages: List[Dict], **kwargs) -> APIResponse:
        """Call OpenRouter API"""
        try:
            logger.info(f"Calling OpenRouter model: {model}")
            
            headers = {
                'Authorization': f'Bearer {API_KEYS["OPENROUTER_API_KEY"]}',
                'Content-Type': 'application/json',
                'X-Title': 'Secure Chatbot Backend'
            }
            
            data = {
                'model': model,
                'messages': messages,
                'max_tokens': kwargs.get('max_tokens', 4000),
                'temperature': kwargs.get('temperature', 0.7),
                'stream': False
            }
            
            response = await self.http_client.post(
                f'{OPENROUTER_BASE_URL}/chat/completions',
                headers=headers,
                json=data
            )
            
            if response.status_code == 200:
                result = response.json()
                return APIResponse(
                    success=True,
                    data={
                        'response': result['choices'][0]['message']['content'],
                        'model': model,
                        'usage': result.get('usage', {})
                    }
                )
            else:
                error_text = response.text
                logger.error(f"OpenRouter API error: {response.status_code} - {error_text}")
                return APIResponse(
                    success=False,
                    error=f"OpenRouter API error: {response.status_code}",
                    status_code=response.status_code
                )
                
        except Exception as e:
            logger.error(f"OpenRouter API error: {str(e)}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )
    
    async def call_perplexity_search(self, query: str, **kwargs) -> APIResponse:
        """Call Perplexity Search API"""
        try:
            logger.info(f"Calling Perplexity search for: {query}")
            
            headers = {
                'Authorization': f'Bearer {API_KEYS["PERPLEXITY_API_KEY"]}',
                'Content-Type': 'application/json'
            }
            
            data = {
                'model': 'llama-3.1-sonar-small-128k-online',
                'messages': [
                    {'role': 'user', 'content': f'Search and provide current information about: {query}'}
                ],
                'max_tokens': kwargs.get('max_tokens', 2000),
                'temperature': 0.2,
                'stream': False
            }
            
            response = await self.http_client.post(
                f'{PERPLEXITY_BASE_URL}/chat/completions',
                headers=headers,
                json=data
            )
            
            if response.status_code == 200:
                result = response.json()
                return APIResponse(
                    success=True,
                    data={
                        'response': result['choices'][0]['message']['content'],
                        'query': query,
                        'citations': result.get('citations', []),
                        'usage': result.get('usage', {})
                    }
                )
            else:
                error_text = response.text
                logger.error(f"Perplexity API error: {response.status_code} - {error_text}")
                return APIResponse(
                    success=False,
                    error=f"Perplexity API error: {response.status_code}",
                    status_code=response.status_code
                )
                
        except Exception as e:
            logger.error(f"Perplexity API error: {str(e)}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )
    
    async def call_nvidia_image_generation(self, prompt: str, **kwargs) -> APIResponse:
        """Call NVIDIA API for image generation"""
        try:
            logger.info(f"Calling NVIDIA image generation for: {prompt[:50]}...")
            
            headers = {
                'Authorization': f'Bearer {API_KEYS["NVIDIA_API_KEY"]}',
                'Content-Type': 'application/json'
            }
            
            # Enhanced prompt for better image generation
            enhanced_prompt = f"""Generate a high-quality, detailed image based on this description: {prompt}

Style guidelines:
- High resolution and professional quality
- Vibrant colors and good composition
- Clear details and sharp focus
- Artistic and visually appealing"""
            
            data = {
                'model': 'nvidia/nemotron-4-340b-instruct',
                'messages': [
                    {'role': 'user', 'content': enhanced_prompt}
                ],
                'max_tokens': 1000,
                'temperature': 0.8
            }
            
            response = await self.http_client.post(
                NVIDIA_IMAGE_API_URL,
                headers=headers,
                json=data
            )
            
            if response.status_code == 200:
                result = response.json()
                return APIResponse(
                    success=True,
                    data={
                        'response': result['choices'][0]['message']['content'],
                        'prompt': prompt,
                        'usage': result.get('usage', {})
                    }
                )
            else:
                error_text = response.text
                logger.error(f"NVIDIA API error: {response.status_code} - {error_text}")
                return APIResponse(
                    success=False,
                    error=f"NVIDIA API error: {response.status_code}",
                    status_code=response.status_code
                )
                
        except Exception as e:
            logger.error(f"NVIDIA API error: {str(e)}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )

# Initialize API handler
api_handler = SecureAPIHandler()

# Health check endpoint
@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'version': '1.0.0'
    })

# Gemini API endpoint
@app.route('/api/gemini', methods=['POST'])
@limiter.limit("30 per minute")
async def gemini_chat():
    """Handle Gemini API requests"""
    try:
        data = request.get_json()
        
        if not data or 'model' not in data or 'messages' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: model, messages'
            }), 400
        
        result = await api_handler.call_gemini(
            model=data['model'],
            messages=data['messages'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"Gemini endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# OpenRouter API endpoint
@app.route('/api/openrouter', methods=['POST'])
@limiter.limit("50 per minute")
async def openrouter_chat():
    """Handle OpenRouter API requests"""
    try:
        data = request.get_json()
        
        if not data or 'model' not in data or 'messages' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: model, messages'
            }), 400
        
        result = await api_handler.call_openrouter(
            model=data['model'],
            messages=data['messages'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        error_str = str(e)
        logger.error(f"OpenRouter endpoint error: {error_str}")
        
        # Pass through OpenRouter timeout/connection errors so frontend can handle fallbacks
        if any(keyword in error_str for keyword in ['Read timed out', 'HTTPSConnectionPool', 'openrouter.ai', 'Connection', 'timeout']):
            return jsonify({
                'success': False,
                'error': error_str
            }), 500
        
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# Perplexity Search API endpoint
@app.route('/api/search', methods=['POST'])
@limiter.limit("20 per minute")
async def perplexity_search():
    """Handle Perplexity search requests"""
    try:
        data = request.get_json()
        
        if not data or 'query' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: query'
            }), 400
        
        result = await api_handler.call_perplexity_search(
            query=data['query'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"Search endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# NVIDIA Image Generation endpoint
@app.route('/api/generate-image', methods=['POST'])
@limiter.limit("10 per minute")
async def nvidia_image_generation():
    """Handle NVIDIA image generation requests"""
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: prompt'
            }), 400
        
        result = await api_handler.call_nvidia_image_generation(
            prompt=data['prompt'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"Image generation endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# Multiple API calls endpoint (for complex requests)
@app.route('/api/multi-call', methods=['POST'])
@limiter.limit("10 per minute")
async def multi_api_call():
    """Handle multiple API calls in sequence"""
    try:
        data = request.get_json()
        
        if not data or 'calls' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: calls'
            }), 400
        
        results = []
        
        for call in data['calls']:
            call_type = call.get('type')
            call_data = call.get('data', {})
            
            if call_type == 'gemini':
                result = await api_handler.call_gemini(**call_data)
            elif call_type == 'openrouter':
                result = await api_handler.call_openrouter(**call_data)
            elif call_type == 'search':
                result = await api_handler.call_perplexity_search(**call_data)
            elif call_type == 'image':
                result = await api_handler.call_nvidia_image_generation(**call_data)
            else:
                result = APIResponse(success=False, error=f"Unknown call type: {call_type}")
            
            results.append({
                'type': call_type,
                'result': result.__dict__
            })
        
        return jsonify({
            'success': True,
            'results': results
        })
        
    except Exception as e:
        logger.error(f"Multi-call endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'success': False,
        'error': 'Endpoint not found'
    }), 404

@app.errorhandler(429)
def rate_limit_exceeded(error):
    return jsonify({
        'success': False,
        'error': 'Rate limit exceeded. Please try again later.'
    }), 429

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'success': False,
        'error': 'Internal server error'
    }), 500

if __name__ == '__main__':
    # Server configuration from environment
    host = os.getenv('HOST', '0.0.0.0')
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('DEBUG', 'False').lower() == 'true'
    
    print("🚀 Starting Secure API Backend Server...")
    print(f"📡 Server will be available at: http://{host}:{port}")
    print("🔒 All API keys are now secure and loaded from environment!")
    print("📋 Available endpoints:")
    print("  - GET  /health - Health check")
    print("  - POST /api/gemini - Gemini AI chat")
    print("  - POST /api/openrouter - OpenRouter AI chat")
    print("  - POST /api/search - Perplexity web search")
    print("  - POST /api/generate-image - NVIDIA image generation")
    print("  - POST /api/multi-call - Multiple API calls")
    print(f"🔧 Debug mode: {'ON' if debug else 'OFF'}")
    print(f"🛡️ Rate limiting: {'ON' if limiter.enabled else 'OFF'}")
    
    # Security reminder
    if debug:
        print("⚠️ WARNING: Debug mode is enabled. Do not use in production!")
    
    app.run(
        host=host,
        port=port,
        debug=debug,
        threaded=True
    )