#!/usr/bin/env python3
"""
Alternative Image Generation using Diffusers (Completely Free)
This bypasses HuggingFace's paid inference API and runs models locally
"""

import os
import sys
import base64
from io import BytesIO

def test_local_image_generation():
    """Test local image generation using diffusers library"""
    
    print("🧪 Testing Local Image Generation (Diffusers)...")
    
    try:
        # Import diffusers (will try to install if not available)
        try:
            from diffusers import DiffusionPipeline
            import torch
            print("✅ Diffusers library found")
        except ImportError:
            print("📦 Installing diffusers library...")
            os.system("pip install diffusers torch torchvision transformers accelerate")
            from diffusers import DiffusionPipeline
            import torch
            print("✅ Diffusers library installed and imported")
        
        print("🔧 Loading Stable Diffusion model locally...")
        
        # Load a lightweight model for faster local generation
        pipe = DiffusionPipeline.from_pretrained(
            "runwayml/stable-diffusion-v1-5",
            torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
            safety_checker=None,  # Disable safety checker for faster processing
            requires_safety_checker=False
        )
        
        # Use GPU if available, otherwise CPU
        if torch.cuda.is_available():
            pipe = pipe.to("cuda")
            print("🚀 Using GPU acceleration")
        else:
            pipe = pipe.to("cpu")
            print("🐌 Using CPU (will be slower)")
        
        print("✅ Model loaded successfully")
        
        # Generate image locally (no API calls needed)
        print("🎨 Generating image: 'Astronaut riding a horse'...")
        
        image = pipe(
            "Astronaut riding a horse, digital art, highly detailed, 4k",
            num_inference_steps=20,  # Reduced steps for faster generation
            guidance_scale=7.5,
            height=512,  # Smaller size for faster generation
            width=512
        ).images[0]
        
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
        image.save("test_local_astronaut_horse.png")
        print("💾 Image saved as: test_local_astronaut_horse.png")
        
        return {
            'success': True,
            'image_base64': image_base64,
            'image_size': image.size,
            'image_mode': image.mode,
            'model': 'runwayml/stable-diffusion-v1-5 (local)',
            'prompt': 'Astronaut riding a horse, digital art, highly detailed, 4k',
            'generation_type': 'local_diffusers'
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
    result = test_local_image_generation()
    
    if result['success']:
        print("\n🎉 SUCCESS! Local image generation is working!")
        print("📊 Test Results:")
        print(f"   - Model: {result['model']}")
        print(f"   - Prompt: {result['prompt']}")
        print(f"   - Image size: {result['image_size']}")
        print(f"   - Image mode: {result['image_mode']}")
        print(f"   - Generation type: {result['generation_type']}")
        print(f"   - Base64 ready for frontend: ✅")
    else:
        print(f"\n💥 FAILED: {result['error']}")
        print("\n💡 Alternative: You can:")
        print("   1. Wait for HuggingFace credits to reset next month")
        print("   2. Subscribe to HuggingFace PRO")
        print("   3. Use the local generation method above")
        sys.exit(1)