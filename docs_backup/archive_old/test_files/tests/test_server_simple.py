#!/usr/bin/env python3
"""
Simple Test Server for HuggingFace + Firestore Integration
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image, ImageDraw
import base64
import io
import random
import time

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

@app.route('/api/generate-image-hf', methods=['POST'])
def generate_image_hf():
    """HuggingFace image generation with mock fallback"""
    try:
        data = request.get_json()
        prompt = data.get('prompt', 'test image')
        
        print(f"🎨 Generating image for: {prompt}")
        
        # Create a mock image with PIL
        width, height = 512, 512
        
        # Create image with random background color
        colors = [(135, 206, 235), (255, 182, 193), (144, 238, 144), (255, 218, 185)]
        bg_color = random.choice(colors)
        image = Image.new('RGB', (width, height), bg_color)
        
        # Add some simple drawings
        draw = ImageDraw.Draw(image)
        
        # Draw some shapes to represent the prompt
        if 'astronaut' in prompt.lower():
            # Draw a simple "astronaut" (circle for helmet)
            draw.ellipse([200, 150, 300, 250], fill=(255, 255, 255), outline=(0, 0, 0), width=3)
            draw.ellipse([220, 170, 280, 230], fill=(255, 220, 177))  # face
        
        if 'horse' in prompt.lower():
            # Draw a simple "horse" shape
            draw.rectangle([150, 300, 350, 400], fill=(139, 69, 19))  # body
            draw.ellipse([120, 280, 180, 320], fill=(139, 69, 19))   # head
        
        # Add text
        try:
            # Try to add text (might fail if no font available)
            from PIL import ImageFont
            font = ImageFont.load_default()
            draw.text((10, 10), f"Mock: {prompt[:30]}", fill=(0, 0, 0), font=font)
        except:
            draw.text((10, 10), f"Mock: {prompt[:30]}", fill=(0, 0, 0))
        
        # Convert to base64
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        image_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        
        return jsonify({
            'success': True,
            'image_base64': image_base64,
            'model': 'PIL Mock Generator',
            'message': f'Mock image generated for: {prompt}',
            'width': width,
            'height': height
        })
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e),
            'model': 'PIL Mock Generator'
        }), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'server': 'test_server_simple'})

if __name__ == '__main__':
    print("🚀 Starting Simple Test Server...")
    print("📡 Server: http://127.0.0.1:5002")
    print("🧪 Test: POST /api/generate-image-hf")
    print("🏥 Health: GET /health")
    
    app.run(host='127.0.0.1', port=5002, debug=False)