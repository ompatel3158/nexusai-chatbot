#!/usr/bin/env python3
"""
Quick GPT4All Test Script
Tests the GPT4All.xyz API integration
"""

import os
from openai import OpenAI

def test_gpt4all_api():
    """Test GPT4All.xyz API with the provided example"""
    
    # Use the API key from environment
    api_key = os.getenv('GPT4ALL_API_KEY', 'g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf')
    
    client = OpenAI(
        api_key=api_key, 
        base_url="https://api.gpt4-all.xyz/v1"
    )
    
    try:
        print("🧪 Testing GPT4All.xyz API...")
        print(f"🔑 API Key: {api_key[:10]}...")
        
        response = client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=[{"role": "user", "content": "Hi! Can you analyze CSV data?"}],
            stream=False,
        )
        
        print("✅ GPT4All API Response:")
        print(response.choices[0].message.content)
        print("\n✅ GPT4All integration working!")
        return True
        
    except Exception as e:
        print(f"❌ GPT4All API Error: {e}")
        return False

def test_csv_analysis():
    """Test CSV analysis with GPT4All"""
    
    api_key = os.getenv('GPT4ALL_API_KEY', 'g4a-6P3NXQywmvmC3vioqAQi81MbkCx1L4ycaLf')
    
    client = OpenAI(
        api_key=api_key, 
        base_url="https://api.gpt4-all.xyz/v1"
    )
    
    csv_data = """Product,Sales,Revenue
Laptops,150,75000
Tablets,200,40000
Phones,300,90000"""
    
    try:
        print("\n📊 Testing CSV Analysis with GPT4All...")
        
        response = client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=[{
                "role": "user", 
                "content": f"Analyze this CSV data and provide insights:\n\n{csv_data}"
            }],
            stream=False,
        )
        
        print("✅ CSV Analysis Response:")
        print(response.choices[0].message.content)
        print("\n✅ CSV analysis working!")
        return True
        
    except Exception as e:
        print(f"❌ CSV Analysis Error: {e}")
        return False

if __name__ == "__main__":
    print("🦅 GPT4All.xyz Integration Test")
    print("=" * 40)
    
    # Test basic API
    basic_test = test_gpt4all_api()
    
    if basic_test:
        # Test CSV analysis
        test_csv_analysis()
    else:
        print("❌ Basic API test failed, skipping CSV analysis test")
    
    print("\n" + "=" * 40)
    print("🎯 Test Complete!")