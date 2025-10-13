#!/usr/bin/env python3
"""
DeepSeek v3.1 Chatbot Client
Enhanced version with web search capabilities and internet connectivity
"""

from openai import OpenAI
import requests
import json
import re
from typing import Optional, Dict, Any, List
import sys

class DeepSeekClient:
    def __init__(self, api_key: str = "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"):
        """Initialize the DeepSeek client with OpenRouter API"""
        self.client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=api_key,
        )
        self.model = "deepseek/deepseek-chat-v3.1:free"
        self.conversation_history = []
        
    def search_web(self, query: str) -> Optional[str]:
        """
        Perform web search using multiple sources for current information
        """
        try:
            # Try DuckDuckGo API first
            ddg_url = f"https://api.duckduckgo.com/?q={query}&format=json&no_html=1&skip_disambig=1"
            response = requests.get(ddg_url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('AbstractText'):
                    return f"Web Search Result: {data['AbstractText']} (Source: DuckDuckGo)"
                elif data.get('RelatedTopics') and len(data['RelatedTopics']) > 0:
                    first_topic = data['RelatedTopics'][0]
                    if 'Text' in first_topic:
                        return f"Web Search Result: {first_topic['Text']} (Source: DuckDuckGo)"
            
            # Fallback to Wikipedia
            wiki_url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{query}"
            wiki_response = requests.get(wiki_url, timeout=10)
            
            if wiki_response.status_code == 200:
                wiki_data = wiki_response.json()
                if wiki_data.get('extract'):
                    return f"Web Search Result: {wiki_data['extract']} (Source: Wikipedia)"
                    
        except requests.RequestException as e:
            print(f"⚠️ Web search failed: {e}")
            
        return None
        
    def should_search_web(self, message: str) -> bool:
        """
        Determine if the message requires web search for current information
        """
        search_indicators = [
            'current', 'recent', 'latest', 'today', 'now', 'this year', '2024', '2025',
            'news', 'update', 'happening', 'what is', 'who is', 'where is', 'when is',
            'price of', 'stock', 'weather', 'forecast', 'events', 'schedule', 'trending',
            'breaking', 'live', 'real-time', 'up to date', 'as of'
        ]
        
        message_lower = message.lower()
        return any(indicator in message_lower for indicator in search_indicators)
        
    def chat(self, message: str, use_web_search: bool = True, include_history: bool = True) -> str:
        """
        Send a message to DeepSeek v3.1 with optional web search and conversation history
        """
        try:
            # Check if web search is needed
            search_context = ""
            if use_web_search and self.should_search_web(message):
                print("🔍 Searching web for current information...")
                search_result = self.search_web(message)
                if search_result:
                    search_context = f"\n\nCurrent Information: {search_result}\n"
                    print("✅ Web search completed")
                else:
                    print("⚠️ Web search returned no results")
            
            # Prepare messages for the API
            messages = []
            
            # Add conversation history if requested
            if include_history:
                messages.extend(self.conversation_history)
            
            # Add the current message with search context
            enhanced_message = message + search_context
            messages.append({
                "role": "user", 
                "content": enhanced_message
            })
            
            # Make API call to DeepSeek v3.1
            print("🤖 Sending request to DeepSeek v3.1...")
            completion = self.client.chat.completions.create(
                extra_headers={
                    "HTTP-Referer": "https://chatbot-hackathon.com",  # Your site URL
                    "X-Title": "DeepSeek v3.1 Chatbot",  # Your site title
                },
                extra_body={},
                model=self.model,
                messages=messages,
                max_tokens=4000,
                temperature=0.7
            )
            
            response_content = completion.choices[0].message.content
            
            # Update conversation history
            if include_history:
                self.conversation_history.append({"role": "user", "content": message})
                self.conversation_history.append({"role": "assistant", "content": response_content})
                
                # Keep only last 10 exchanges to prevent context overflow
                if len(self.conversation_history) > 20:
                    self.conversation_history = self.conversation_history[-20:]
            
            return response_content
            
        except Exception as e:
            return f"❌ Error communicating with DeepSeek v3.1: {str(e)}"
    
    def clear_history(self):
        """Clear conversation history"""
        self.conversation_history = []
        print("🗑️ Conversation history cleared")
    
    def get_model_info(self) -> Dict[str, Any]:
        """Get information about the current model"""
        return {
            "model": self.model,
            "provider": "DeepSeek (via OpenRouter)",
            "version": "v3.1",
            "capabilities": [
                "Advanced reasoning",
                "Code generation", 
                "Mathematical problem solving",
                "Creative writing",
                "Web search integration",
                "Conversation memory"
            ],
            "context_length": "64K tokens",
            "web_search": "Enabled"
        }

def main():
    """Interactive CLI for DeepSeek v3.1"""
    print("🚀 DeepSeek v3.1 Chatbot Client")
    print("=" * 40)
    
    client = DeepSeekClient()
    
    # Show model info
    model_info = client.get_model_info()
    print(f"Model: {model_info['model']}")
    print(f"Provider: {model_info['provider']}")
    print(f"Capabilities: {', '.join(model_info['capabilities'])}")
    print("=" * 40)
    print("Commands: /clear (clear history), /info (model info), /quit (exit)")
    print("Web search is automatically enabled for current information queries.")
    print("=" * 40)
    
    while True:
        try:
            user_input = input("\n💬 You: ").strip()
            
            if not user_input:
                continue
                
            # Handle commands
            if user_input.lower() == '/quit':
                print("👋 Goodbye!")
                break
            elif user_input.lower() == '/clear':
                client.clear_history()
                continue
            elif user_input.lower() == '/info':
                info = client.get_model_info()
                print(json.dumps(info, indent=2))
                continue
            
            # Get response from DeepSeek
            print("🤔 DeepSeek v3.1 is thinking...")
            response = client.chat(user_input)
            print(f"\n🤖 DeepSeek v3.1: {response}")
            
        except KeyboardInterrupt:
            print("\n👋 Goodbye!")
            break
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    # Check if OpenAI library is installed
    try:
        import openai
        print("✅ OpenAI library found")
    except ImportError:
        print("❌ OpenAI library not found. Install with: pip install openai")
        sys.exit(1)
    
    # Check if requests library is installed
    try:
        import requests
        print("✅ Requests library found")
    except ImportError:
        print("❌ Requests library not found. Install with: pip install requests")
        sys.exit(1)
    
    main()