#!/usr/bin/env python3
"""
Test working Gemini models
"""
import os
from dotenv import load_dotenv
load_dotenv()

def test_working_models():
    try:
        from google import genai
        
        # Set API key
        api_key = os.getenv('GEMINI_API_KEY')
        if not api_key:
            print("❌ No GEMINI_API_KEY found")
            return
            
        os.environ['GOOGLE_API_KEY'] = api_key
        client = genai.Client()
        
        # Test with available models from the list
        test_models = [
            "gemini-2.5-flash",
            "gemini-2.0-flash",
            "gemini-flash-latest",
            "gemini-2.5-pro",
            "gemini-pro-latest"
        ]
        
        print("🧪 Testing available models:")
        for test_model in test_models:
            try:
                response = client.models.generate_content(
                    model=test_model,
                    contents="Say hello in one word"
                )
                print(f"✅ {test_model}: Working - '{response.text.strip()}'")
            except Exception as e:
                print(f"❌ {test_model}: {str(e)[:100]}...")
        
    except Exception as e:
        import traceback
        print(f"❌ Error: {e}")
        print(traceback.format_exc())

if __name__ == "__main__":
    test_working_models()