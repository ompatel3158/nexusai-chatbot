#!/usr/bin/env python3
"""
Test Hugging Face FLUX.1-dev image generation
"""

import os
import sys
from huggingface_hub import InferenceClient
import base64
from io import BytesIO

def test_huggingface_image_generation():
    """Test the exact Hugging Face code provided by user"""
    
    print("🧪 Testing Hugging Face FLUX.1-dev Image Generation...")
    
    try:
        # Set the API key
        os.environ["HF_TOKEN"] = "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"
        
        print("🔑 API key set")
        
        # Create client for free Hugging Face Inference API
        # Using the model directly without fal-ai provider to avoid credits issue
        client = InferenceClient(
            model="black-forest-labs/FLUX.1-dev",
            token=os.environ["HF_TOKEN"],
        )
        
        print("✅ Client created successfully (using free Hugging Face Inference API)")
        
        # Generate image exactly as user specified
        print("🎨 Generating image: 'Astronaut riding a horse'...")
        image = client.text_to_image(
            "Astronaut riding a horse",
            model="black-forest-labs/FLUX.1-dev",
        )
        
        print("✅ Image generated successfully!")
        print(f"📏 Image type: {type(image)}")
        print(f"📐 Image size: {image.size}")
        print(f"🎨 Image mode: {image.mode}")
        
        # Convert to base64 for web use
        buffer = BytesIO()
        image.save(buffer, format='PNG')
        buffer.seek(0)
        image_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        
        print(f"📦 Base64 length: {len(image_base64)} characters")
        print(f"🌐 Data URL prefix: data:image/png;base64,{image_base64[:50]}...")
        
        # Save test image locally
        image.save("test_astronaut_horse.png")
        print("💾 Image saved as: test_astronaut_horse.png")
        
        return {
            'success': True,
            'image_base64': image_base64,
            'image_size': image.size,
            'image_mode': image.mode,
            'model': 'black-forest-labs/FLUX.1-dev',
            'prompt': 'Astronaut riding a horse'
        }
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        print(f"💡 Error type: {type(e)}")
        import traceback
        traceback.print_exc()
        return {
            'success': False,
            'error': str(e)
        }

if __name__ == "__main__":
    result = test_huggingface_image_generation()
    
    if result['success']:
        print("\n🎉 SUCCESS! Hugging Face image generation is working!")
        print("📊 Test Results:")
        print(f"   - Model: {result['model']}")
        print(f"   - Prompt: {result['prompt']}")
        print(f"   - Image size: {result['image_size']}")
        print(f"   - Image mode: {result['image_mode']}")
        print(f"   - Base64 ready for frontend: ✅")
    else:
        print(f"\n💥 FAILED: {result['error']}")
        sys.exit(1)