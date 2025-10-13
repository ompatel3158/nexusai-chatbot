#!/usr/bin/env python3
"""
Test script for the new Gemini image generation feature
"""

import requests
import json
import base64
from PIL import Image
from io import BytesIO

SERVER_URL = "http://127.0.0.1:5000"

def test_gemini_image_generation():
    """Test the new Gemini image generation endpoint"""
    print("🎨 Testing Gemini Image Generation")
    print("=" * 50)
    
    # Test data for image generation
    test_data = {
        "prompt": "Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme",
        "options": {
            "temperature": 0.8
        }
    }
    
    try:
        print(f"📡 Sending image generation request to: {SERVER_URL}/api/gemini/image")
        print(f"🎯 Prompt: {test_data['prompt']}")
        
        response = requests.post(
            f"{SERVER_URL}/api/gemini/image",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=60  # Longer timeout for image generation
        )
        
        print(f"📊 Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Success: {result.get('success', False)}")
            
            if 'data' in result:
                data = result['data']
                
                if data.get('text_response'):
                    print(f"📝 Text Response: {data['text_response']}")
                
                if data.get('images') and len(data['images']) > 0:
                    print(f"🖼️ Generated {len(data['images'])} image(s)")
                    
                    for i, img_data in enumerate(data['images']):
                        print(f"  - Image {i+1}: {img_data['filename']} ({img_data['size']} bytes)")
                        print(f"    Data URL length: {len(img_data['data_url'])} characters")
                    
                    print("✅ Image generation successful!")
                else:
                    print("⚠️ No images were generated")
                    
            else:
                print("❌ No data in response")
                
        else:
            print(f"❌ Error: {response.status_code}")
            try:
                error_data = response.json()
                print(f"📄 Error details: {error_data}")
            except:
                print(f"📄 Raw response: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")

def test_csv_formatting():
    """Test the improved CSV formatting"""
    print("\n📊 Testing CSV Formatting Fix")
    print("=" * 40)
    
    test_data = {
        "model": "gemini-2.0-flash-exp",
        "messages": [
            {"role": "user", "content": "Create a sample CSV data table showing sales data for 3 products with columns: Product, Sales, Revenue. Show it as a clean table without code blocks."}
        ]
    }
    
    try:
        response = requests.post(
            f"{SERVER_URL}/api/gemini",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            if 'data' in result and result['data'].get('response'):
                print("📋 CSV Response:")
                print("-" * 30)
                print(result['data']['response'])
                print("-" * 30)
                
                # Check if response contains code blocks
                response_text = result['data']['response']
                if '```' in response_text:
                    print("⚠️ Warning: Response still contains code blocks")
                else:
                    print("✅ CSV formatting fix working - no code blocks detected")
            else:
                print("❌ No response data")
        else:
            print(f"❌ CSV test failed: {response.status_code}")
            
    except Exception as e:
        print(f"❌ CSV test error: {e}")

def test_server_health():
    """Test server health endpoint"""
    try:
        response = requests.get(f"{SERVER_URL}/health", timeout=10)
        if response.status_code == 200:
            print("✅ Server health check passed")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except:
        print("❌ Server not responding")
        return False

if __name__ == "__main__":
    print("🔍 Checking server availability...")
    if test_server_health():
        test_csv_formatting()
        print()
        test_gemini_image_generation()
    else:
        print("❌ Server is not available. Please start the Flask server first.")
    
    print("\n🎯 Test Complete!")