#!/usr/bin/env python3
"""
Comprehensive test for the enhanced CSV formatting fix and image generation
"""

import requests
import json
import time

SERVER_URL = "http://127.0.0.1:5000"

def test_csv_formatting_comprehensive():
    """Test CSV formatting with multiple scenarios"""
    print("📊 Testing Enhanced CSV Formatting Fix")
    print("=" * 50)
    
    test_cases = [
        {
            "name": "Basic CSV Request",
            "content": "Create a CSV table with 3 products: Laptops, Tablets, Phones. Include columns: Product, Sales, Revenue."
        },
        {
            "name": "Data Analysis Request", 
            "content": "Show me sample data for sales analysis with product names, quantities sold, and revenue generated."
        },
        {
            "name": "Table with Columns",
            "content": "Generate a table showing company departments with columns: Department, Employees, Budget."
        },
        {
            "name": "Spreadsheet Data",
            "content": "Create spreadsheet data for inventory management with Item, Quantity, Price columns."
        }
    ]
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\n🧪 Test {i}: {test_case['name']}")
        print("-" * 30)
        
        test_data = {
            "model": "gemini-2.0-flash-exp",
            "messages": [
                {"role": "user", "content": test_case['content'] + " Display as clean readable format, no code blocks."}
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
                if result.get('success') and 'data' in result:
                    response_text = result['data']['response']
                    
                    # Check for code blocks
                    code_blocks = response_text.count('```')
                    backticks = response_text.count('`')
                    
                    print(f"📄 Response preview: {response_text[:200]}...")
                    print(f"🔍 Code blocks found: {code_blocks // 2} (``` pairs)")
                    print(f"🔍 Backticks found: {backticks}")
                    
                    if code_blocks == 0 and backticks == 0:
                        print("✅ PERFECT: No code formatting detected!")
                    elif code_blocks == 0:
                        print("✅ GOOD: No code blocks, only minor backticks")
                    else:
                        print("⚠️ WARNING: Code blocks still present")
                        print(f"Raw response: {response_text}")
                        
                else:
                    print(f"❌ API Error: {result}")
            else:
                print(f"❌ HTTP Error {response.status_code}")
                
        except Exception as e:
            print(f"❌ Test failed: {e}")
        
        time.sleep(1)  # Small delay between tests

def test_image_generation_updated():
    """Test the updated image generation with user's exact code pattern"""
    print("\n\n🎨 Testing Updated Image Generation")
    print("=" * 50)
    
    test_data = {
        "prompt": "Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme",
        "options": {}
    }
    
    try:
        print(f"📡 Sending image generation request...")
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
                    print(f"📝 Text Response: {data['text_response'][:200]}...")
                
                if data.get('images') and len(data['images']) > 0:
                    print(f"🖼️ Generated {len(data['images'])} image(s)")
                    
                    for i, img_data in enumerate(data['images']):
                        print(f"  ✅ Image {i+1}: {img_data['filename']}")
                        print(f"    📦 Size: {img_data['size']} bytes")
                        print(f"    🔗 Data URL length: {len(img_data['data_url'])} chars")
                    
                    print("🎉 Image generation with user's exact code pattern successful!")
                else:
                    print("⚠️ No images were generated (may require special access)")
                    
            else:
                print("❌ No data in response")
                
        else:
            print(f"❌ Error: {response.status_code}")
            try:
                error_data = response.json()
                print(f"📄 Error details: {error_data}")
            except:
                print(f"📄 Raw response: {response.text[:500]}...")
            
    except Exception as e:
        print(f"❌ Request failed: {e}")

def test_server_health():
    """Test server health endpoint"""
    try:
        response = requests.get(f"{SERVER_URL}/health", timeout=5)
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
    print("🚀 Testing Enhanced Gemini Features")
    print("=" * 60)
    
    if test_server_health():
        test_csv_formatting_comprehensive()
        test_image_generation_updated()
    else:
        print("❌ Server is not available. Please start the Flask server first.")
    
    print("\n🎯 All Tests Complete!")
    print("=" * 60)