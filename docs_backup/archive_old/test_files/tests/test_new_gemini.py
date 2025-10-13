#!/usr/bin/env python3
"""
Test script for the new Google Gemini Python SDK
"""

import os
from dotenv import load_dotenv
load_dotenv()

print("🧪 Testing New Google Gemini SDK Integration")
print("=" * 50)

try:
    from google import genai
    from google.genai import types
    print("✅ Google genai SDK imported successfully")
    
    # Initialize client
    client = genai.Client()
    print("✅ Gemini client initialized")
    
    # Test basic content generation
    response = client.models.generate_content(
        model="gemini-2.0-flash-exp",
        contents="Explain how AI works in a few words"
    )
    print(f"✅ Basic Response: {response.text}")
    
    # Test with configuration
    response_config = client.models.generate_content(
        model="gemini-2.0-flash-exp", 
        contents="What are the benefits of the new Google genai SDK?",
        config=types.GenerateContentConfig(
            max_output_tokens=200,
            temperature=0.7,
            thinking_config=types.ThinkingConfig(thinking_budget=0)  # Disable thinking
        )
    )
    print(f"✅ Configured Response: {response_config.text}")
    
    print("\n🎯 New Gemini SDK Test Complete! Ready for integration.")
    
except ImportError as e:
    print(f"❌ Import Error: {e}")
    print("\n📦 Need to install: pip install google-genai")
    
except Exception as e:
    print(f"❌ Error: {e}")
    print("\n🔍 Check your GOOGLE_API_KEY environment variable")