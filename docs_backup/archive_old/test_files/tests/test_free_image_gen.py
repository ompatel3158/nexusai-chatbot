#!/usr/bin/env python3
"""
Test Free Image Generation using Stable Diffusion XL on Hugging Face
(No credits required - completely free)
"""

import os
import sys
from huggingface_hub import InferenceClient
import base64
from io import BytesIO

def test_free_image_generation():
    """Test free image generation using Stable Diffusion XL"""
    
    print("🧪 Testing Free Image Generation (Stable Diffusion XL)...")
    
    try:
        # Set the API key
        os.environ["HF_TOKEN"] = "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"
        
        print("🔑 API key set")
        
        # Use a completely free model that doesn't require credits
        # stabilityai/stable-diffusion-xl-base-1.0 is available for free
        client = InferenceClient(
            model="stabilityai/stable-diffusion-xl-base-1.0",
            token=os.environ["HF_TOKEN"],
        )
        
        print("✅ Client created successfully (using free Stable Diffusion XL)")
        
        # Generate image using free model
        print("🎨 Generating image: 'Astronaut riding a horse'...")
        image = client.text_to_image(
            "Astronaut riding a horse, digital art, highly detailed, 4k"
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
        image.save("test_free_astronaut_horse.png")
        print("💾 Image saved as: test_free_astronaut_horse.png")
        
        return {
            'success': True,
            'image_base64': image_base64,
            'image_size': image.size,
            'image_mode': image.mode,
            'model': 'stabilityai/stable-diffusion-xl-base-1.0',
            'prompt': 'Astronaut riding a horse, digital art, highly detailed, 4k'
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
    result = test_free_image_generation()
    
    if result['success']:
        print("\n🎉 SUCCESS! Free image generation is working!")
        print("📊 Test Results:")
        print(f"   - Model: {result['model']}")
        print(f"   - Prompt: {result['prompt']}")
        print(f"   - Image size: {result['image_size']}")
        print(f"   - Image mode: {result['image_mode']}")
        print(f"   - Base64 ready for frontend: ✅")
    else:
        print(f"\n💥 FAILED: {result['error']}")
        sys.exit(1)