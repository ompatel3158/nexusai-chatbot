#!/usr/bin/env python3
"""
Simple Grok AI Integration Script
Quick test of Grok-4 Fast model via OpenRouter
"""

from openai import OpenAI

def create_grok_client():
    """Create and return a configured OpenAI client for Grok via OpenRouter"""
    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",
    )

def ask_grok(question, client=None):
    """Send a question to Grok and get a response"""
    if client is None:
        client = create_grok_client()
    
    try:
        completion = client.chat.completions.create(
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "AI Chatbot Hackathon",
            },
            model="x-ai/grok-4-fast:free",
            messages=[
                {
                    "role": "user",
                    "content": question
                }
            ],
            temperature=0.7,
            max_tokens=800
        )
        
        return completion.choices[0].message.content
        
    except Exception as e:
        return f"Error: {e}"

def test_grok():
    """Quick test of Grok functionality"""
    print("🤖 Testing Grok-4 Fast...")
    
    # Test questions
    questions = [
        "Hello Grok! Tell me a short joke about programming.",
        "What's 15 * 23?",
        "Explain artificial intelligence in one sentence."
    ]
    
    client = create_grok_client()
    
    for i, question in enumerate(questions, 1):
        print(f"\n{i}. Question: {question}")
        response = ask_grok(question, client)
        print(f"   Grok: {response}")

if __name__ == "__main__":
    test_grok()