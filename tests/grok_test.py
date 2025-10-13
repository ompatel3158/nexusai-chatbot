#!/usr/bin/env python3
"""
Grok AI Test Script using OpenRouter
This script demonstrates how to use Grok-4 Fast model through OpenRouter API
"""

from openai import OpenAI
import os
from typing import Optional

def test_grok_text_completion():
    """Test Grok with a simple text prompt"""
    
    # Initialize OpenAI client with OpenRouter
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",  # Your existing API key
    )

    try:
        print("🤖 Testing Grok-4 Fast with text completion...")
        
        completion = client.chat.completions.create(
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",  # Your local site
                "X-Title": "AI Chatbot Hackathon",  # Your site name
            },
            extra_body={},
            model="x-ai/grok-4-fast:free",
            messages=[
                {
                    "role": "user",
                    "content": "Hello Grok! Tell me a joke about AI and make it witty and creative."
                }
            ],
            temperature=0.7,
            max_tokens=500
        )
        
        response = completion.choices[0].message.content
        print(f"✅ Grok Response:\n{response}\n")
        
        return response
        
    except Exception as e:
        print(f"❌ Error with text completion: {e}")
        return None

def test_grok_image_analysis():
    """Test Grok with image analysis"""
    
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",
    )

    try:
        print("🔍 Testing Grok-4 Fast with image analysis...")
        
        completion = client.chat.completions.create(
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "AI Chatbot Hackathon",
            },
            extra_body={},
            model="x-ai/grok-4-fast:free",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": "What is in this image? Please describe it in detail and with some humor if possible."
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Gfp-wisconsin-madison-the-nature-boardwalk.jpg/2560px-Gfp-wisconsin-madison-the-nature-boardwalk.jpg"
                            }
                        }
                    ]
                }
            ],
            temperature=0.7,
            max_tokens=800
        )
        
        response = completion.choices[0].message.content
        print(f"✅ Grok Image Analysis:\n{response}\n")
        
        return response
        
    except Exception as e:
        print(f"❌ Error with image analysis: {e}")
        return None

def test_grok_reasoning():
    """Test Grok with complex reasoning"""
    
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",
    )

    try:
        print("🧠 Testing Grok-4 Fast with complex reasoning...")
        
        completion = client.chat.completions.create(
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "AI Chatbot Hackathon",
            },
            extra_body={},
            model="x-ai/grok-4-fast:free",
            messages=[
                {
                    "role": "user",
                    "content": "If I have 3 apples and I give away 2, then I buy 5 more, but I eat 1, how many apples do I have? Also, make this explanation entertaining and show your reasoning step by step."
                }
            ],
            temperature=0.3,  # Lower temperature for reasoning tasks
            max_tokens=600
        )
        
        response = completion.choices[0].message.content
        print(f"✅ Grok Reasoning:\n{response}\n")
        
        return response
        
    except Exception as e:
        print(f"❌ Error with reasoning test: {e}")
        return None

def interactive_grok_chat():
    """Interactive chat with Grok"""
    
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",
    )

    print("💬 Interactive Grok Chat (type 'quit' to exit)")
    print("=" * 50)
    
    conversation = []
    
    while True:
        try:
            user_input = input("\n🧑 You: ").strip()
            
            if user_input.lower() in ['quit', 'exit', 'bye']:
                print("👋 Goodbye!")
                break
                
            if not user_input:
                continue
                
            # Add user message to conversation
            conversation.append({"role": "user", "content": user_input})
            
            print("🤖 Grok is thinking...")
            
            completion = client.chat.completions.create(
                extra_headers={
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "AI Chatbot Hackathon",
                },
                extra_body={},
                model="x-ai/grok-4-fast:free",
                messages=conversation,
                temperature=0.7,
                max_tokens=800
            )
            
            response = completion.choices[0].message.content
            print(f"🤖 Grok: {response}")
            
            # Add assistant response to conversation
            conversation.append({"role": "assistant", "content": response})
            
        except KeyboardInterrupt:
            print("\n👋 Chat interrupted. Goodbye!")
            break
        except Exception as e:
            print(f"❌ Error: {e}")
            print("Let's try again...")

def main():
    """Main function to run all tests"""
    print("🚀 Grok-4 Fast API Testing Script")
    print("=" * 40)
    
    # Test 1: Text completion
    test_grok_text_completion()
    
    # Test 2: Image analysis
    test_grok_image_analysis()
    
    # Test 3: Complex reasoning
    test_grok_reasoning()
    
    # Interactive chat option
    while True:
        choice = input("\n🎯 Would you like to start an interactive chat with Grok? (y/n): ").strip().lower()
        if choice in ['y', 'yes']:
            interactive_grok_chat()
            break
        elif choice in ['n', 'no']:
            print("✅ All tests completed!")
            break
        else:
            print("Please enter 'y' or 'n'")

if __name__ == "__main__":
    # Check if OpenAI library is installed
    try:
        import openai
        print(f"✅ OpenAI library version: {openai.__version__}")
    except ImportError:
        print("❌ OpenAI library not found. Install it with: pip install openai")
        exit(1)
    
    main()