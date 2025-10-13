#!/usr/bin/env python3
"""
List available Gemini models
"""
import os
from dotenv import load_dotenv
load_dotenv()

def list_models():
    try:
        from google import genai
        
        # Set API key
        api_key = os.getenv('GEMINI_API_KEY')
        if not api_key:
            print("❌ No GEMINI_API_KEY found")
            return
            
        os.environ['GOOGLE_API_KEY'] = api_key
        client = genai.Client()
        
        print("🔍 Listing available Gemini models...")
        models = list(client.models.list())
        
        print(f"Found {len(models)} models:")
        for model in models:
            print(f"  - {model.name}")
            if hasattr(model, 'supported_generation_methods'):
                methods = getattr(model, 'supported_generation_methods', [])
                if methods:
                    print(f"    Methods: {methods}")
        
        # Test with a few different models
        test_models = [
            "gemini-1.5-flash-8b",
            "gemini-1.5-pro", 
            "gemini-1.5-flash-002",
            "gemini-1.5-pro-002",
        ]
        
        print("\n🧪 Testing different model names:")
        for test_model in test_models:
            try:
                response = client.models.generate_content(
                    model=test_model,
                    contents="Hi"
                )
                print(f"✅ {test_model}: Working - {response.text[:50]}...")
                break  # If one works, we're good
            except Exception as e:
                print(f"❌ {test_model}: {str(e)[:100]}...")
        
    except Exception as e:
        import traceback
        print(f"❌ Error: {e}")
        print(traceback.format_exc())

if __name__ == "__main__":
    list_models()