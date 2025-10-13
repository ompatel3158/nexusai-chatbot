#!/usr/bin/env python3
"""
Test script for image generation using the exact user code and provided API key
"""

import os
from dotenv import load_dotenv

# Set the specific API key for testing
os.environ['GOOGLE_API_KEY'] = 'AIzaSyATh_F1NqSPkxZIa6bFrIPGix6i7KqlONE'

print("🎨 Testing Image Generation with User's Exact Code")
print("=" * 60)
print(f"🔑 Using API Key: {os.environ['GOOGLE_API_KEY'][:20]}...")

try:
    # User's exact code
    from google import genai
    from google.genai import types
    from PIL import Image
    from io import BytesIO

    client = genai.Client()

    prompt = (
        "Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme"
    )

    print(f"🎯 Prompt: {prompt}")
    print("📡 Generating image...")

    response = client.models.generate_content(
        model="gemini-2.5-flash-image-preview",
        contents=[prompt],
    )

    print("✅ Response received, processing parts...")

    image_count = 0
    text_parts = []

    for part in response.candidates[0].content.parts:
        if part.text is not None:
            print(f"📝 Text part: {part.text}")
            text_parts.append(part.text)
        elif part.inline_data is not None:
            print(f"🖼️ Image part found, processing...")
            try:
                image = Image.open(BytesIO(part.inline_data.data))
                filename = f"generated_image_{image_count + 1}.png"
                image.save(filename)
                image_count += 1
                print(f"✅ Image saved as: {filename}")
                print(f"📦 Image size: {len(part.inline_data.data)} bytes")
                print(f"🔍 Image dimensions: {image.size}")
            except Exception as img_error:
                print(f"❌ Error processing image: {img_error}")

    print(f"\n🎉 Generation Complete!")
    print(f"📝 Text parts found: {len(text_parts)}")
    print(f"🖼️ Images generated: {image_count}")
    
    if image_count > 0:
        print(f"✅ SUCCESS: Image generation working with your exact code!")
    else:
        print(f"⚠️ No images generated (may require special access or billing)")

except ImportError as e:
    print(f"❌ Import Error: {e}")
    print("📦 Make sure google-genai and Pillow are installed")

except Exception as e:
    print(f"❌ Error: {e}")
    print("🔍 This might be due to:")
    print("  - API key permissions")
    print("  - Model availability")
    print("  - Billing requirements for image generation")

print("\n" + "=" * 60)