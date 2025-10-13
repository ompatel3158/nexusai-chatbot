#!/usr/bin/env python3
"""
Simple test script for DeepSeek v3.1
Run this to verify the integration works
"""

try:
    from deepseek_v3_client import DeepSeekClient
    
    print("🧪 Testing DeepSeek v3.1 Integration")
    print("=" * 50)
    
    # Initialize client
    client = DeepSeekClient()
    
    # Test basic functionality
    print("📋 Model Information:")
    info = client.get_model_info()
    for key, value in info.items():
        if isinstance(value, list):
            print(f"  {key}: {', '.join(value)}")
        else:
            print(f"  {key}: {value}")
    
    print("\n" + "=" * 50)
    
    # Test a simple query
    print("🤖 Testing basic query...")
    response = client.chat("Hello! Can you tell me what year it is?", use_web_search=False)
    print(f"Response: {response[:200]}...")
    
    print("\n" + "=" * 50)
    
    # Test web search capability
    print("🔍 Testing web search capability...")
    response = client.chat("What's the current weather like?", use_web_search=True)
    print(f"Response: {response[:200]}...")
    
    print("\n✅ All tests completed successfully!")
    
except ImportError as e:
    print(f"❌ Import error: {e}")
    print("Make sure you have installed: pip install openai requests")
except Exception as e:
    print(f"❌ Test failed: {e}")
    print("Check your internet connection and API key")