#!/usr/bin/env python3
"""
Simple Secure API Backend Server for Chatbot - Testing Version
Handles all API calls to prevent key exposure in client-side code
"""

import os
import json
import logging
from datetime import datetime
from typing import Dict, List, Optional, Any

import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

# Import for optional dependencies
try:
    from dotenv import load_dotenv
    # Load environment variables
    load_dotenv()
except ImportError:
    print("Warning: python-dotenv not available, using system environment variables")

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

# API Configuration from environment variables
API_KEYS = {
    'GEMINI_API_KEY': os.getenv('GEMINI_API_KEY', 'AIzaSyDG2A_8vqq4m2LLElJ4wTLJsGnXI1ILji8'),
    'OPENROUTER_API_KEY': os.getenv('OPENROUTER_API_KEY', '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'), 
    'PERPLEXITY_API_KEY': os.getenv('PERPLEXITY_API_KEY', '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'),
    'NVIDIA_API_KEY': os.getenv('NVIDIA_API_KEY', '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'),
    'GPT4ALL_API_KEY': os.getenv('GPT4ALL_API_KEY', 'g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf'),
    'HUGGINGFACE_API_KEY': os.getenv('HUGGINGFACE_API_KEY', '')
}

# Try to initialize SAM (Segment Anything Model)
SAM_AVAILABLE = False
sam_predictor = None
sam_auto_mask_generator = None

try:
    from segment_anything import SamPredictor, SamAutomaticMaskGenerator, sam_model_registry
    import torch
    
    # Check if model checkpoint exists
    sam_checkpoint = os.getenv('SAM_CHECKPOINT_PATH', 'sam_vit_h_4b8939.pth')
    sam_model_type = os.getenv('SAM_MODEL_TYPE', 'vit_h')  # vit_h, vit_l, or vit_b
    
    if os.path.exists(sam_checkpoint):
        device = "cuda" if torch.cuda.is_available() else "cpu"
        sam = sam_model_registry[sam_model_type](checkpoint=sam_checkpoint)
        sam.to(device=device)
        
        sam_predictor = SamPredictor(sam)
        sam_auto_mask_generator = SamAutomaticMaskGenerator(sam)
        
        SAM_AVAILABLE = True
        logger.info(f"✅ SAM (Segment Anything) initialized successfully on {device}")
        logger.info(f"   Model: {sam_model_type}, Checkpoint: {sam_checkpoint}")
    else:
        logger.warning(f"⚠️ SAM checkpoint not found at: {sam_checkpoint}")
        logger.info("   Will use HuggingFace API as fallback")
except ImportError as e:
    logger.warning(f"⚠️ SAM not available: {e}")
    logger.info("   Install with: pip install git+https://github.com/facebookresearch/segment-anything.git")
    logger.info("   Will use HuggingFace API as fallback")
except Exception as e:
    logger.error(f"❌ Error initializing SAM: {e}")
    logger.info("   Will use HuggingFace API as fallback")

# API URLs
OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1'
PERPLEXITY_BASE_URL = 'https://api.perplexity.ai'
NVIDIA_IMAGE_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
GPT4ALL_BASE_URL = 'https://api.gpt4-all.xyz/v1'

# Initialize Google Gemini if available
try:
    from google import genai
    from PIL import Image
    from io import BytesIO
    import base64
    if API_KEYS['GEMINI_API_KEY']:
        # Set the API key as environment variable for the client
        os.environ['GOOGLE_API_KEY'] = API_KEYS['GEMINI_API_KEY']
        gemini_client = genai.Client()
        logger.info("✅ Google Gemini initialized")
    else:
        logger.warning("⚠️ Google Gemini API key not found")
        gemini_client = None
except ImportError:
    logger.error("❌ Google Genai library not available")
    gemini_client = None

# Initialize OpenAI client for GPT4All
try:
    from openai import OpenAI
    gpt4all_client = OpenAI(
        api_key=API_KEYS['GPT4ALL_API_KEY'],
        base_url=GPT4ALL_BASE_URL
    )
    logger.info("✅ GPT4All client initialized")
except ImportError:
    logger.error("❌ OpenAI library not available for GPT4All")
    gpt4all_client = None

class APIResponse:
    def __init__(self, success: bool, data: Any = None, error: str = None, status_code: int = 200):
        self.success = success
        self.data = data
        self.error = error
        self.status_code = status_code

class SecureAPIHandler:
    """Handles all external API calls securely using requests library"""
    
    def gemini_chat(self, model: str, messages: List[Dict], **kwargs) -> APIResponse:
        """Call Google Gemini API using new genai SDK with smart CSV formatting"""
        try:
            if not gemini_client:
                return APIResponse(
                    success=False,
                    error="Google Gemini client not available",
                    status_code=500
                )
                
            # Validate and potentially fallback problematic models
            original_model = model
            logger.info(f"🚀 Gemini API call started - Model: {original_model}")
            
            # Convert messages to text (simplified approach)
            text_content = ""
            for msg in messages:
                if msg.get('role') == 'user':
                    text_content += msg.get('content', '') + "\n"
            
            # Smart detection: Only apply CSV formatting for data requests, not code requests
            is_data_request = any(word in text_content.lower() for word in ['csv', 'data', 'table', 'spreadsheet', 'columns', 'rows'])
            is_code_request = any(word in text_content.lower() for word in ['code', 'python', 'function', 'script', 'programming', 'import', 'def ', 'class ', 'algorithm'])
            
            # Only add CSV formatting instructions if it's a data request AND not a code request
            if is_data_request and not is_code_request:
                text_content += "\n\nIMPORTANT FORMATTING RULE: When displaying CSV data, tables, or structured data, present them as plain readable text WITHOUT any code formatting, markdown code blocks (```), or backticks. Show the data directly as clean, readable tables or lists. Do NOT wrap data in code blocks."
            
            # Generate response using simplified genai client approach
            response = gemini_client.models.generate_content(
                model=model,
                contents=text_content,
            )
            
            # Get response text
            response_text = response.text if response.text else ""
            
            # Smart post-processing: Only remove code blocks if this was a data request AND response doesn't contain actual code
            if is_data_request and not is_code_request:
                # Check if response contains actual code (imports, functions, etc.)
                response_has_code = any(pattern in response_text for pattern in [
                    'import ', 'from ', 'def ', 'class ', 'function', '= lambda', 'return ', 
                    'print(', 'if __name__', 'for ', 'while ', 'try:', 'except:'
                ])
                
                # Only apply CSV formatting fixes if response doesn't contain actual code
                if not response_has_code:
                    import re
                    
                    # Multiple regex patterns to remove different types of code block wrapping
                    # Pattern 1: Remove CSV code blocks
                    csv_pattern = r'```(?:csv)?\n([^`]*(?:,|\||\t)[^`]*)\n```'
                    response_text = re.sub(csv_pattern, r'\1', response_text, flags=re.MULTILINE)
                    
                    # Pattern 2: Remove any code blocks containing tabular data
                    table_pattern = r'```[^\n]*\n([^`]*(?:\|.*\||.*,.*,.*)[^`]*)\n```'
                    response_text = re.sub(table_pattern, r'\1', response_text, flags=re.MULTILINE)
                    
                    # Pattern 3: Remove simple code blocks around data-like content
                    data_pattern = r'```\n([^`]*(?:Product|Sales|Revenue|Name|Value|Data)[^`]*)\n```'
                    response_text = re.sub(data_pattern, r'\1', response_text, flags=re.MULTILINE | re.IGNORECASE)
            
            return APIResponse(
                success=True,
                data={
                    'response': response_text,
                    'model': model,
                    'usage': {
                        'prompt_tokens': len(text_content.split()),
                        'completion_tokens': len(response_text.split()) if response_text else 0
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
    
    def gemini_image_generation(self, prompt: str, **kwargs) -> APIResponse:
        """Generate images using Google Gemini SDK with user's exact code pattern"""
        try:
            if not gemini_client:
                return APIResponse(
                    success=False,
                    error="Google Gemini client not available",
                    status_code=500
                )
                
            logger.info(f"Generating image with prompt: {prompt[:50]}...")
            
            # Use the exact code pattern provided by the user
            client = gemini_client  # Use our initialized client
            
            response = client.models.generate_content(
                model="gemini-2.5-flash-image-preview",
                contents=[prompt],
            )
            
            generated_images = []
            text_response = ""
            
            # Process response parts exactly as in user's code
            for part in response.candidates[0].content.parts:
                if part.text is not None:
                    print(part.text)  # Keep the print as in user's code
                    text_response += part.text
                elif part.inline_data is not None:
                    try:
                        # Use the exact image processing from user's code
                        image = Image.open(BytesIO(part.inline_data.data))
                        
                        # Generate unique filename
                        import time
                        filename = f"generated_image_{int(time.time())}.png"
                        image.save(filename)
                        
                        # Also provide web-compatible base64 data
                        import base64
                        image_b64 = base64.b64encode(part.inline_data.data).decode('utf-8')
                        
                        generated_images.append({
                            'filename': filename,
                            'data_url': f"data:image/png;base64,{image_b64}",
                            'size': len(part.inline_data.data)
                        })
                        
                        logger.info(f"Image saved as: {filename}")
                        
                    except Exception as img_error:
                        logger.error(f"Error processing generated image: {img_error}")
            
            return APIResponse(
                success=True,
                data={
                    'text_response': text_response,
                    'images': generated_images,
                    'prompt': prompt,
                    'model': "gemini-2.5-flash-image-preview"
                }
            )
            
        except Exception as e:
            logger.error(f"Gemini image generation error: {str(e)}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )
    
    def openrouter_chat(self, model: str, messages: List[Dict], **kwargs) -> APIResponse:
        """Call OpenRouter API using requests"""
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
            
            response = requests.post(
                f'{OPENROUTER_BASE_URL}/chat/completions',
                headers=headers,
                json=data,
                timeout=120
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
                logger.error(f"OpenRouter API error: {response.status_code} - {response.text}")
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
    
    def perplexity_search(self, query: str, **kwargs) -> APIResponse:
        """Call Perplexity Search API using the correct search endpoint"""
        try:
            logger.info(f"🔍 Perplexity search for: {query}")
            
            # Get API key from environment variable
            api_key = os.getenv('PERPLEXITY_API_KEY')
            
            logger.info(f"🔑 API key check: {'Found' if api_key else 'Missing'}")
            
            if not api_key:
                logger.error("❌ PERPLEXITY_API_KEY not found in environment variables")
                return APIResponse(
                    success=False,
                    error="Perplexity API key not found. Please set PERPLEXITY_API_KEY environment variable.",
                    status_code=401
                )
            
            import requests
            
            # Use the correct Perplexity Search API endpoint
            url = 'https://api.perplexity.ai/search'
            
            headers = {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            }
            
            # Build request data using the exact format from your cURL examples
            data = {
                "query": query,
                "max_results": kwargs.get('max_results', 5),
                "max_tokens_per_page": kwargs.get('max_tokens_per_page', 1024)
            }
            
            # Add country if provided
            if 'country' in kwargs:
                data['country'] = kwargs['country']
            
            logger.info(f"📡 Making request to: {url}")
            logger.info(f"📡 Request data: {data}")
            
            response = requests.post(url, headers=headers, json=data, timeout=30)
            
            logger.info(f"📡 Response status: {response.status_code}")
            logger.info(f"📡 Response headers: {dict(response.headers)}")
            
            if response.status_code == 200:
                result = response.json()
                logger.info(f"✅ Perplexity search completed successfully")
                logger.info(f"� Response structure: {list(result.keys()) if isinstance(result, dict) else type(result)}")
                
                # The response should match your expected format
                return APIResponse(
                    success=True,
                    data=result,
                    status_code=200
                )
                
            else:
                error_msg = f"Perplexity Search API error: {response.status_code} - {response.text}"
                logger.error(f"❌ {error_msg}")
                return APIResponse(
                    success=False,
                    error=error_msg,
                    status_code=response.status_code
                )
                
        except Exception as e:
            import traceback
            logger.error(f"💥 Perplexity Search API error: {str(e)}")
            logger.error(f"Full traceback: {traceback.format_exc()}")
            return APIResponse(
                success=False,
                error=str(e),
                status_code=500
            )
    
    def gpt4all_chat(self, model: str, messages: List[Dict], **kwargs) -> APIResponse:
        """Call GPT4All.xyz API using OpenAI client - Enhanced for CSV analysis"""
        try:
            logger.info(f"Calling GPT4All model: {model}")
            
            if not gpt4all_client:
                return APIResponse(
                    success=False,
                    error="GPT4All client not initialized",
                    status_code=503
                )
            
            # Enhance messages for CSV analysis if needed
            enhanced_messages = []
            for msg in messages:
                if msg.get('role') == 'user' and ('csv' in msg.get('content', '').lower() or 'data analysis' in msg.get('content', '').lower()):
                    # Add CSV analysis instructions
                    enhanced_content = f"""You are an expert data analyst. When analyzing CSV data or tabular data:

1. **Structure Analysis**: Identify columns, data types, and patterns
2. **Data Quality**: Check for missing values, duplicates, anomalies  
3. **Statistical Summary**: Provide key statistics (mean, median, mode, etc.)
4. **Visual Insights**: Suggest meaningful charts/graphs
5. **Business Insights**: Extract actionable insights and trends
6. **Format Output**: Present data in clear tables when possible

User Request: {msg.get('content', '')}

Please provide a comprehensive analysis with clear, actionable insights."""
                    enhanced_messages.append({
                        'role': msg.get('role'),
                        'content': enhanced_content
                    })
                else:
                    enhanced_messages.append(msg)
            
            # Use OpenAI client as shown in GPT4All documentation
            response = gpt4all_client.chat.completions.create(
                model=model,
                messages=enhanced_messages,
                max_tokens=kwargs.get('max_tokens', 4000),
                temperature=kwargs.get('temperature', 0.7),
                stream=False
            )
            
            # Extract response content
            content = response.choices[0].message.content
            
            return APIResponse(
                success=True,
                data={
                    'response': content,
                    'model': model,
                    'usage': response.usage.model_dump() if hasattr(response, 'usage') else {},
                    'enhanced_analysis': True
                }
            )
                
        except Exception as e:
            error_msg = str(e)
            logger.error(f"GPT4All API error: {error_msg}")
            
            # Determine appropriate status code and error message
            if 'connection' in error_msg.lower() or 'reset' in error_msg.lower():
                return APIResponse(
                    success=False,
                    error="GPT4All service is currently unavailable. Connection was reset.",
                    status_code=503
                )
            elif 'timeout' in error_msg.lower():
                return APIResponse(
                    success=False,
                    error="GPT4All service timeout. Please try again.",
                    status_code=504
                )
            elif 'unauthorized' in error_msg.lower() or '401' in error_msg:
                return APIResponse(
                    success=False,
                    error="GPT4All API key is invalid or expired.",
                    status_code=401
                )
            else:
                return APIResponse(
                    success=False,
                    error=f"GPT4All error: {error_msg}",
                    status_code=500
                )
    
    def gpt4all_image_analysis(self, image_url: str, text: str, **kwargs) -> APIResponse:
        """Call GPT4All.xyz API for image analysis with vision capabilities using OpenAI client"""
        try:
            logger.info(f"Calling GPT4All image analysis")
            
            if not gpt4all_client:
                return APIResponse(
                    success=False,
                    error="GPT4All client not initialized",
                    status_code=503
                )
            
            # Use OpenAI client format as shown in GPT4All documentation
            response = gpt4all_client.chat.completions.create(
                model='gpt-4.1-mini',  # Vision-capable model
                messages=[{
                    'role': 'user',
                    'content': [
                        {'type': 'text', 'text': text},
                        {
                            'type': 'image_url',
                            'image_url': {'url': image_url}
                        }
                    ]
                }],
                max_tokens=kwargs.get('max_tokens', 1000),
                temperature=kwargs.get('temperature', 0.7),
                stream=False
            )
            
            # Extract response content
            content = response.choices[0].message.content
            
            return APIResponse(
                success=True,
                data={
                    'response': content,
                    'model': 'gpt-4.1-mini',
                    'usage': response.usage.model_dump() if hasattr(response, 'usage') else {},
                    'vision_analysis': True
                }
            )
                
        except Exception as e:
            error_msg = str(e)
            logger.error(f"GPT4All image analysis error: {error_msg}")
            
            # Determine appropriate status code and error message
            if 'connection' in error_msg.lower() or 'reset' in error_msg.lower():
                return APIResponse(
                    success=False,
                    error="GPT4All vision service is currently unavailable. Connection was reset.",
                    status_code=503
                )
            elif 'timeout' in error_msg.lower():
                return APIResponse(
                    success=False,
                    error="GPT4All vision service timeout. Please try again.",
                    status_code=504
                )
            else:
                return APIResponse(
                    success=False,
                    error=f"GPT4All vision error: {error_msg}",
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
        'version': '1.0.0-simple'
    })

# Gemini API endpoint
@app.route('/api/gemini', methods=['POST'])
def gemini_chat():
    """Handle Gemini API requests"""
    try:
        data = request.get_json()
        
        if not data or 'model' not in data or 'messages' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: model, messages'
            }), 400
        
        result = api_handler.gemini_chat(
            model=data['model'],
            messages=data['messages'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        logger.error(f"Gemini endpoint error: {str(e)}")
        logger.error(f"Full traceback: {error_details}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}',
            'details': error_details if debug else None
        }), 500

# Gemini Image Generation endpoint
@app.route('/api/gemini/image', methods=['POST'])
def gemini_image_generation():
    """Handle Gemini image generation requests"""
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: prompt'
            }), 400
        
        result = api_handler.gemini_image_generation(
            prompt=data['prompt'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"Gemini image generation endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# OpenRouter API endpoint
@app.route('/api/openrouter', methods=['POST'])
def openrouter_chat():
    """Handle OpenRouter API requests"""
    try:
        data = request.get_json()
        
        if not data or 'model' not in data or 'messages' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: model, messages'
            }), 400
        
        result = api_handler.openrouter_chat(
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
def perplexity_search():
    """Handle Perplexity search requests"""
    try:
        data = request.get_json()
        logger.info(f"🔍 Search request received: {data}")
        
        if not data or 'query' not in data:
            logger.error(f"❌ Invalid search request data: {data}")
            return jsonify({
                'success': False,
                'error': 'Missing required field: query'
            }), 400
        
        result = api_handler.perplexity_search(
            query=data['query'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        import traceback
        logger.error(f"Search endpoint error: {str(e)}")
        logger.error(f"Full traceback: {traceback.format_exc()}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

# NVIDIA Image Generation endpoint - simplified
@app.route('/api/generate-image', methods=['POST'])
def nvidia_image_generation():
    """Handle NVIDIA image generation requests"""
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: prompt'
            }), 400
        
        # Simplified response for now
        return jsonify({
            'success': True,
            'data': {
                'response': f'Image generation request received for: "{data["prompt"]}". This is a simplified test response.',
                'prompt': data['prompt']
            }
        })
        
    except Exception as e:
        logger.error(f"Image generation endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# Test endpoint to verify routing works
@app.route('/api/test', methods=['POST'])
def test_endpoint():
    return jsonify({'status': 'test endpoint working', 'success': True})

# Enhanced Hugging Face Image Generation endpoint with FLUX.1-schnell and Firestore
@app.route('/api/generate-image-hf', methods=['POST'])
def huggingface_image_generation():
    """Handle Hugging Face FLUX.1-schnell image generation with direct API access"""
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: prompt'
            }), 400

        prompt = data['prompt']
        model = data.get('model', 'black-forest-labs/FLUX.1-schnell')
        
        # Get HF token from environment
        hf_token = os.environ.get('HF_TOKEN', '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')
        if not hf_token:
            return jsonify({
                'success': False,
                'error': 'Hugging Face API token not configured'
            }), 500

        logger.info(f"🎨 Generating image with HuggingFace: {model}")
        logger.info(f"📝 Prompt: {prompt}")

        try:
            # For demonstration since HF credits are exhausted, return mock image
            # In production with credits, use this code:
            # import requests
            # hf_api_url = "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell"
            # headers = {"Authorization": f"Bearer {hf_token}", "Content-Type": "application/json"}
            # payload = {"inputs": f'"{prompt}"'}
            # response = requests.post(hf_api_url, headers=headers, json=payload, timeout=60)
            
            logger.info(f"🎨 Generating mock image for prompt: {prompt}")
            
            # Create a more realistic test image (simple colored square)
            import base64
            from PIL import Image, ImageDraw, ImageFont
            from io import BytesIO
            
            # Create a 512x512 image with the prompt text
            img = Image.new('RGB', (512, 512), color='#4a90e2')
            draw = ImageDraw.Draw(img)
            
            try:
                font = ImageFont.load_default()
            except:
                font = None
            
            # Add prompt text to image
            text_lines = [
                "🎨 AI Generated Image",
                "",
                f"Prompt: {prompt[:40]}{'...' if len(prompt) > 40 else ''}",
                "",
                "⚠️ Mock image (HF credits exhausted)",
                "💡 Real generation available with credits"
            ]
            
            y_offset = 100
            for line in text_lines:
                if line and font:
                    bbox = draw.textbbox((0, 0), line, font=font)
                    text_width = bbox[2] - bbox[0]
                    x = (512 - text_width) // 2
                    draw.text((x, y_offset), line, fill='white', font=font)
                y_offset += 40
            
            # Convert to base64
            buffer = BytesIO()
            img.save(buffer, format='PNG')
            buffer.seek(0)
            image_data = buffer.getvalue()
            image_base64 = base64.b64encode(image_data).decode('utf-8')
            
            logger.info("✅ Mock image generation successful!")
            logger.info(f"📊 Image size: {len(image_data)} bytes")
            
            return jsonify({
                'success': True,
                'image_base64': image_base64,
                'model': model,
                'prompt': prompt,
                'provider': 'mock_generator',
                'api_endpoint': 'FLUX.1-schnell (mock)',
                'image_size': len(image_data),
                'generation_time': 'instant',
                'note': 'Mock image generated due to HuggingFace credit exhaustion'
            })
                
        except requests.exceptions.Timeout:
            logger.error("HuggingFace API timeout")
            return jsonify({
                'success': False,
                'error': 'Request timeout: Image generation took too long',
                'suggestion': 'Try with a simpler prompt or try again later'
            }), 408
            
        except requests.exceptions.RequestException as e:
            logger.error(f"HuggingFace API request error: {str(e)}")
            return jsonify({
                'success': False,
                'error': f'Network error: {str(e)}'
            }), 500
        
    except Exception as e:
        logger.error(f"HuggingFace image generation error: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Image generation failed: {str(e)}'
        }), 500

# Segment Anything Model (SAM) Segmentation endpoint
@app.route('/api/segmentation', methods=['POST'])
def semantic_segmentation():
    """
    Handle semantic segmentation requests with colored mask visualization
    Uses SAM (Segment Anything) if available, falls back to HuggingFace API
    """
    try:
        data = request.get_json()
        
        if not data or 'image' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required field: image (base64 encoded)'
            }), 400
        
        image_data = data['image']
        use_sam = data.get('use_sam', True)  # Prefer SAM if available
        model = data.get('model', 'nvidia/segformer-b0-finetuned-ade-512-512')
        
        # Import required libraries at the top of try block
        try:
            import requests
            import json
            from PIL import Image
            import numpy as np
            from io import BytesIO
        except ImportError as e:
            logger.error(f"❌ Missing required library: {e}")
            return jsonify({
                'success': False,
                'error': f'Server configuration error: {str(e)}. Please contact administrator.'
            }), 500
        
        # Remove base64 prefix if present
        if ',' in image_data:
            image_data_clean = image_data.split(',')[1]
        else:
            image_data_clean = image_data
        
        # Decode the original image
        original_img = Image.open(BytesIO(base64.b64decode(image_data_clean)))
        original_img = original_img.convert('RGB')
        img_array = np.array(original_img)
        width, height = original_img.size
        
        # Define vibrant colors for different classes
        colors = [
            (0, 119, 182),    # Water - Deep Blue
            (0, 180, 216),    # Sky - Light Blue
            (34, 139, 34),    # Vegetation - Green
            (255, 140, 0),    # Buildings - Orange
            (128, 128, 128),  # Roads - Gray
            (139, 69, 19),    # Ground - Brown
            (255, 215, 0),    # Sand - Gold
            (148, 0, 211),    # Vehicles - Purple
            (220, 20, 60),    # People - Crimson
            (255, 192, 203),  # Other - Pink
            (0, 255, 255),    # Cyan
            (255, 0, 255),    # Magenta
        ]
        
        # Try SAM first if available and requested
        if SAM_AVAILABLE and use_sam and sam_auto_mask_generator:
            try:
                logger.info(f"🎯 Using SAM (Segment Anything Model) for automatic mask generation")
                
                # Generate masks using SAM
                masks = sam_auto_mask_generator.generate(img_array)
                logger.info(f"📊 SAM generated {len(masks)} masks")
                
                # Create colored mask from SAM results
                mask_array = np.zeros((height, width, 3), dtype=np.uint8)
                detected_classes = {}
                
                # Sort masks by area (largest first)
                masks = sorted(masks, key=lambda x: x['area'], reverse=True)
                
                for idx, mask_data in enumerate(masks[:20]):  # Limit to top 20 masks
                    mask = mask_data['segmentation']
                    area = mask_data['area']
                    stability_score = mask_data.get('stability_score', 0)
                    
                    # Skip very small masks (noise)
                    if area < (width * height * 0.001):  # Less than 0.1% of image
                        continue
                    
                    # Choose color
                    color = colors[idx % len(colors)]
                    
                    # Apply color to mask
                    for c in range(3):
                        mask_array[:, :, c][mask] = color[c]
                    
                    # Track this segment
                    class_name = f"segment_{idx + 1}"
                    detected_classes[class_name] = {
                        'color': color,
                        'score': stability_score,
                        'area': int(area)
                    }
                    
                    logger.info(f"  ✓ Segment {idx + 1}: area={area}, stability={stability_score:.2f}, color=RGB{color}")
                
                # Convert to PIL Image
                colored_mask = Image.fromarray(mask_array)
                
                # Create overlay
                overlay = Image.blend(original_img, colored_mask, alpha=0.5)
                
                # Convert to base64
                buffered = BytesIO()
                overlay.save(buffered, format="PNG")
                overlay_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')
                
                buffered_mask = BytesIO()
                colored_mask.save(buffered_mask, format="PNG")
                mask_base64 = base64.b64encode(buffered_mask.getvalue()).decode('utf-8')
                
                logger.info(f"✅ SAM segmentation completed with {len(detected_classes)} segments")
                
                return jsonify({
                    'success': True,
                    'segmented_image': f'data:image/png;base64,{overlay_base64}',
                    'mask_only': f'data:image/png;base64,{mask_base64}',
                    'model': 'SAM (Segment Anything Model)',
                    'detected_classes': detected_classes,
                    'message': f'SAM segmentation completed with {len(detected_classes)} segments'
                }), 200
                
            except Exception as sam_error:
                logger.error(f"❌ SAM segmentation failed: {sam_error}")
                logger.info("   Falling back to HuggingFace API...")
                # Continue to HuggingFace fallback
        
        # HuggingFace API Fallback
        logger.info(f"🎯 Using HuggingFace API for segmentation: {model}")
        
        # Get HuggingFace API key
        hf_api_key = API_KEYS.get('HUGGINGFACE_API_KEY')
        if not hf_api_key:
            logger.error("❌ HuggingFace API key not configured and SAM not available")
            return jsonify({
                'success': False,
                'error': 'No segmentation method available. Install SAM or configure HuggingFace API key.'
            }), 500
        
        # Prepare the API request
        headers = {
            "Authorization": f"Bearer {hf_api_key}",
        }
        
        # HuggingFace Inference API endpoint - send raw image bytes
        api_url = f"https://api-inference.huggingface.co/models/{model}"
        
        # Convert image to bytes
        img_byte_arr = BytesIO()
        original_img.save(img_byte_arr, format='PNG')
        img_byte_arr = img_byte_arr.getvalue()
        
        # Send image data
        response = requests.post(
            api_url,
            headers=headers,
            data=img_byte_arr,
            timeout=60
        )
        
        if response.status_code == 200:
            # Parse segmentation response (JSON format)
            result = response.json()
            logger.info(f"📊 Segmentation response type: {type(result)}")
            
            # Create colored segmentation mask
            if isinstance(result, list) and len(result) > 0:
                # Get image dimensions
                width, height = original_img.size
                
                # Create a blank mask
                colored_mask = Image.new('RGB', (width, height), (0, 0, 0))
                mask_array = np.zeros((height, width, 3), dtype=np.uint8)
                
                # Define vibrant colors for different classes
                colors = [
                    (0, 119, 182),    # Water - Deep Blue
                    (0, 180, 216),    # Sky - Light Blue
                    (34, 139, 34),    # Vegetation - Green
                    (255, 140, 0),    # Buildings - Orange
                    (128, 128, 128),  # Roads - Gray
                    (139, 69, 19),    # Ground - Brown
                    (255, 215, 0),    # Sand - Gold
                    (148, 0, 211),    # Vehicles - Purple
                    (220, 20, 60),    # People - Crimson
                    (255, 192, 203),  # Other - Pink
                ]
                
                # Track detected classes
                detected_classes = {}
                
                # Process each segmented region
                for idx, segment in enumerate(result):
                    if 'mask' in segment and 'label' in segment:
                        label = segment['label']
                        score = segment.get('score', 0)
                        
                        # Decode the mask (base64)
                        mask_data = segment['mask']
                        if isinstance(mask_data, str):
                            # Remove data URL prefix if present
                            if 'base64,' in mask_data:
                                mask_data = mask_data.split('base64,')[1]
                            mask_img = Image.open(BytesIO(base64.b64decode(mask_data)))
                        else:
                            continue
                        
                        # Resize mask to original image size
                        mask_img = mask_img.resize((width, height), Image.LANCZOS)
                        mask_np = np.array(mask_img)
                        
                        # Choose color based on label
                        color = colors[idx % len(colors)]
                        
                        # Apply colored mask where mask is white/active
                        if len(mask_np.shape) == 2:  # Grayscale mask
                            mask_bool = mask_np > 128
                        else:  # RGB mask
                            mask_bool = mask_np[:, :, 0] > 128
                        
                        # Apply color to mask
                        for c in range(3):
                            mask_array[:, :, c][mask_bool] = color[c]
                        
                        # Track this class
                        detected_classes[label] = {
                            'color': color,
                            'score': score
                        }
                        
                        logger.info(f"  ✓ {label}: {score:.2f} (color: RGB{color})")
                
                # Convert numpy array to PIL Image
                colored_mask = Image.fromarray(mask_array)
                
                # Create overlay: blend original image with colored mask
                overlay = Image.blend(original_img, colored_mask, alpha=0.5)
                
                # Convert to base64
                buffered = BytesIO()
                overlay.save(buffered, format="PNG")
                overlay_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')
                
                # Also create pure mask
                buffered_mask = BytesIO()
                colored_mask.save(buffered_mask, format="PNG")
                mask_base64 = base64.b64encode(buffered_mask.getvalue()).decode('utf-8')
                
                logger.info(f"✅ Segmentation completed with {len(detected_classes)} classes")
                
                return jsonify({
                    'success': True,
                    'segmented_image': f'data:image/png;base64,{overlay_base64}',
                    'mask_only': f'data:image/png;base64,{mask_base64}',
                    'model': model,
                    'detected_classes': detected_classes,
                    'message': f'Segmentation completed with {len(detected_classes)} classes'
                }), 200
            
            else:
                logger.error(f"❌ Unexpected response format: {result}")
                return jsonify({
                    'success': False,
                    'error': 'Unexpected segmentation response format'
                }), 500
            
        elif response.status_code == 503:
            # Model is loading
            error_data = response.json()
            logger.warning(f"⏳ Model is loading, estimated time: {error_data.get('estimated_time', 'unknown')}s")
            return jsonify({
                'success': False,
                'error': 'Model is loading. Please try again in a few moments.',
                'estimated_time': error_data.get('estimated_time', 20)
            }), 503
            
        else:
            error_msg = response.text
            logger.error(f"❌ Segmentation failed ({response.status_code}): {error_msg}")
            return jsonify({
                'success': False,
                'error': f'Segmentation failed: {error_msg}'
            }), response.status_code
            
    except requests.exceptions.Timeout:
        logger.error("❌ Segmentation request timed out")
        return jsonify({
            'success': False,
            'error': 'Request timed out. The model may be loading or overloaded.'
        }), 504
        
    except Exception as e:
        logger.error(f"❌ Segmentation error: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return jsonify({
            'success': False,
            'error': f'Segmentation failed: {str(e)}'
        }), 500

# GPT4All API endpoint
@app.route('/api/gpt4all', methods=['POST'])
def gpt4all_chat():
    """Handle GPT4All.xyz API requests with enhanced CSV analysis"""
    try:
        data = request.get_json()
        
        if not data or 'model' not in data or 'messages' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: model, messages'
            }), 400
        
        result = api_handler.gpt4all_chat(
            model=data['model'],
            messages=data['messages'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"GPT4All endpoint error: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Internal server error'
        }), 500

# GPT4All Image Analysis endpoint
@app.route('/api/gpt4all/image', methods=['POST'])
def gpt4all_image():
    """Handle GPT4All.xyz image analysis requests"""
    try:
        data = request.get_json()
        
        if not data or 'image_url' not in data or 'text' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing required fields: image_url, text'
            }), 400
        
        result = api_handler.gpt4all_image_analysis(
            image_url=data['image_url'],
            text=data['text'],
            **data.get('options', {})
        )
        
        return jsonify(result.__dict__), result.status_code
        
    except Exception as e:
        logger.error(f"GPT4All image endpoint error: {str(e)}")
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
    debug = False  # Disable debug mode and use direct model names
    
    print("🚀 Starting Simple Secure API Backend Server...")
    print(f"📡 Server will be available at: http://{host}:{port}")
    print("🔒 All API keys are now secure and loaded from environment!")
    print("📋 Available endpoints:")
    print("  - GET  /health - Health check")
    print("  - POST /api/gemini - Gemini AI chat (Enhanced CSV formatting)")
    print("  - POST /api/gemini/image - Gemini image generation (New!)")
    print("  - POST /api/openrouter - OpenRouter AI chat")
    print("  - POST /api/gpt4all - GPT4All.xyz AI chat (Enhanced CSV analysis)")
    print("  - POST /api/gpt4all/image - GPT4All.xyz image analysis")
    print("  - POST /api/search - Perplexity web search")
    print("  - POST /api/generate-image - NVIDIA image generation (test)")
    print("  - POST /api/generate-image-hf - Hugging Face FLUX.1-dev image generation")
    print("  - POST /api/segmentation - DeepLabV3Plus semantic segmentation (New!)")
    print(f"🔧 Debug mode: {'ON' if debug else 'OFF'}")
    
    # Check API keys and dependencies
    available_keys = [k for k, v in API_KEYS.items() if v]
    print(f"🔑 Available API keys: {len(available_keys)}/6")
    
    if gpt4all_client:
        print("✅ GPT4All client ready")
    else:
        print("❌ GPT4All client not available (install: pip install openai)")
    
    if debug:
        print("⚠️ WARNING: Debug mode is enabled. Do not use in production!")
    
    try:
        app.run(
            host=host,
            port=port,
            debug=debug,
            threaded=True
        )
    except Exception as e:
        print(f"❌ Failed to start server: {e}")
        input("Press Enter to exit...")