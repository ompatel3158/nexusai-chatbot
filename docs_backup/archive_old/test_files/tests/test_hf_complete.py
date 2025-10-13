#!/usr/bin/env python3
"""
Test the new HuggingFace FLUX.1-schnell implementation
"""

import requests
import json
import os
import base64
from datetime import datetime

def test_huggingface_flux_schnell():
    """Test the HuggingFace FLUX.1-schnell API directly"""
    
    print("🧪 Testing HuggingFace FLUX.1-schnell Direct API...")
    
    # HuggingFace API configuration
    hf_token = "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"
    api_url = "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell"
    
    headers = {
        "Authorization": f"Bearer {hf_token}",
        "Content-Type": "application/json",
    }
    
    # Test prompt
    prompt = "A beautiful sunset over mountains"
    payload = {
        "inputs": f'"{prompt}"'
    }
    
    try:
        print(f"📡 Making request to: {api_url}")
        print(f"📝 Prompt: {prompt}")
        print(f"🔑 Using token: {hf_token[:10]}...{hf_token[-4:]}")
        
        response = requests.post(
            api_url,
            headers=headers,
            json=payload,
            timeout=60
        )
        
        print(f"📊 Response status: {response.status_code}")
        print(f"📋 Response headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            # Success! We got an image
            image_data = response.content
            image_size = len(image_data)
            
            print(f"✅ Success! Generated image")
            print(f"📦 Image size: {image_size} bytes ({image_size/1024:.1f} KB)")
            
            # Save the image locally
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"test_flux_schnell_{timestamp}.png"
            
            with open(filename, 'wb') as f:
                f.write(image_data)
            
            print(f"💾 Saved image as: {filename}")
            
            # Convert to base64 for web use
            image_base64 = base64.b64encode(image_data).decode('utf-8')
            print(f"🌐 Base64 length: {len(image_base64)} characters")
            print(f"🔍 Base64 preview: data:image/png;base64,{image_base64[:50]}...")
            
            return {
                'success': True,
                'image_size': image_size,
                'filename': filename,
                'base64_length': len(image_base64),
                'model': 'FLUX.1-schnell'
            }
            
        else:
            # Error occurred
            error_text = response.text
            print(f"❌ Error response:")
            print(f"   Status: {response.status_code}")
            print(f"   Body: {error_text}")
            
            if response.status_code == 402:
                print("💳 Payment Required - Credits exhausted")
            elif response.status_code == 503:
                print("🔄 Service Unavailable - Model loading")
            elif response.status_code == 429:
                print("🐌 Rate Limited - Too many requests")
            
            return {
                'success': False,
                'status_code': response.status_code,
                'error': error_text
            }
            
    except requests.exceptions.Timeout:
        print("⏰ Request timed out")
        return {
            'success': False,
            'error': 'Request timeout'
        }
        
    except Exception as e:
        print(f"💥 Exception occurred: {str(e)}")
        return {
            'success': False,
            'error': str(e)
        }

def test_backend_endpoint():
    """Test our backend endpoint"""
    
    print("\n🧪 Testing Backend Endpoint...")
    
    backend_url = "http://127.0.0.1:5000/api/generate-image-hf"
    
    payload = {
        "prompt": "A beautiful sunset over mountains"
    }
    
    try:
        print(f"📡 Making request to: {backend_url}")
        
        response = requests.post(
            backend_url,
            headers={'Content-Type': 'application/json'},
            json=payload,
            timeout=30
        )
        
        print(f"📊 Response status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Backend endpoint working!")
            print(f"📄 Response keys: {list(data.keys())}")
            
            if data.get('success') and data.get('image_base64'):
                image_size = len(data['image_base64']) * 3 / 4  # Rough base64 to bytes conversion
                print(f"🎨 Image generated successfully!")
                print(f"📦 Estimated image size: {image_size:.0f} bytes ({image_size/1024:.1f} KB)")
                print(f"🏷️ Model: {data.get('model')}")
                print(f"🔧 Provider: {data.get('provider')}")
                
            return {
                'success': True,
                'backend_working': True,
                'response_data': data
            }
        else:
            error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            print(f"❌ Backend error: {error_data}")
            
            return {
                'success': False,
                'backend_working': False,
                'error': error_data
            }
            
    except requests.exceptions.ConnectionError:
        print("🔌 Connection error - Is the backend server running?")
        print("💡 Start server with: python simple_secure_server.py")
        
        return {
            'success': False,
            'backend_working': False,
            'error': 'Connection refused - server not running'
        }
        
    except Exception as e:
        print(f"💥 Backend test exception: {str(e)}")
        
        return {
            'success': False,
            'backend_working': False,
            'error': str(e)
        }

if __name__ == "__main__":
    print("🚀 HuggingFace FLUX.1-schnell Integration Test")
    print("=" * 50)
    
    # Test 1: Direct HuggingFace API
    hf_result = test_huggingface_flux_schnell()
    
    # Test 2: Backend endpoint
    backend_result = test_backend_endpoint()
    
    # Summary
    print("\n📋 Test Summary:")
    print("=" * 30)
    
    if hf_result['success']:
        print("✅ HuggingFace Direct API: Working")
        print(f"   Model: {hf_result['model']}")
        print(f"   Image: {hf_result['filename']}")
    else:
        print("❌ HuggingFace Direct API: Failed")
        print(f"   Error: {hf_result.get('error', 'Unknown error')}")
    
    if backend_result['success']:
        print("✅ Backend Endpoint: Working")
        print("   Integration: Ready for frontend")
    else:
        print("❌ Backend Endpoint: Failed")
        print(f"   Error: {backend_result.get('error', 'Unknown error')}")
    
    # Overall status
    if hf_result['success'] and backend_result['success']:
        print("\n🎉 All tests passed! Your system is ready!")
        print("🌐 You can now generate images through your chatbot interface")
        print("🔥 Firebase integration will work once configured")
    elif hf_result['success']:
        print("\n⚠️ HuggingFace API works, but backend needs attention")
        print("💡 Check that your backend server is running")
    else:
        print("\n❌ HuggingFace API issues detected")
        print("💡 Check API credits or try again later")