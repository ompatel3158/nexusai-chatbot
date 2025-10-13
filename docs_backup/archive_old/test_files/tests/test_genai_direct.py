#!/usr/bin/env python3
"""
Test Google Genai library directly
"""
import os
from dotenv import load_dotenv
load_dotenv()

def test_genai():
    try:
        from google import genai
        
        # Set API key
        api_key = os.getenv('GEMINI_API_KEY')
        if not api_key:
            print("❌ No GEMINI_API_KEY found")
            return
            
        os.environ['GOOGLE_API_KEY'] = api_key
        client = genai.Client()
        
        print("✅ Client initialized successfully")
        
        # Test the exact format from your example
        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents="Say hello in one word",
        )
        
        print(f"✅ Response: {response.text}")
        
    except Exception as e:
        import traceback
        print(f"❌ Error: {e}")
        print("Full traceback:")
        print(traceback.format_exc())

if __name__ == "__main__":
    test_genai()