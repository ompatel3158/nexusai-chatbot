"""
Grok Integration Module for Chatbot
This module provides functions to integrate Grok-4 Fast into your chatbot
"""

from openai import OpenAI
import json

class GrokChatbot:
    def __init__(self, api_key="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"):
        """Initialize the Grok chatbot client"""
        self.client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=api_key,
        )
        self.conversation_history = []
    
    def send_message(self, message, include_history=True, temperature=0.7, max_tokens=800):
        """
        Send a message to Grok and get a response
        
        Args:
            message (str): The user's message
            include_history (bool): Whether to include conversation history
            temperature (float): Response creativity (0.0 to 1.0)
            max_tokens (int): Maximum response length
        
        Returns:
            str: Grok's response
        """
        try:
            # Prepare messages
            messages = []
            
            if include_history and self.conversation_history:
                messages = self.conversation_history.copy()
            
            messages.append({"role": "user", "content": message})
            
            # Send to Grok
            completion = self.client.chat.completions.create(
                extra_headers={
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "AI Chatbot Hackathon",
                },
                model="x-ai/grok-4-fast:free",
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens
            )
            
            response = completion.choices[0].message.content
            
            # Update conversation history
            if include_history:
                self.conversation_history.append({"role": "user", "content": message})
                self.conversation_history.append({"role": "assistant", "content": response})
                
                # Keep only last 10 messages to avoid token limits
                if len(self.conversation_history) > 20:
                    self.conversation_history = self.conversation_history[-20:]
            
            return response
            
        except Exception as e:
            return f"Error communicating with Grok: {str(e)}"
    
    def clear_history(self):
        """Clear the conversation history"""
        self.conversation_history = []
    
    def get_history_summary(self):
        """Get a summary of the conversation history"""
        return {
            "message_count": len(self.conversation_history),
            "history": self.conversation_history[-10:] if self.conversation_history else []
        }

def quick_grok_response(message):
    """
    Quick function to get a single response from Grok without history
    Useful for one-off questions
    """
    bot = GrokChatbot()
    return bot.send_message(message, include_history=False)

def test_grok_integration():
    """Test the Grok integration"""
    print("🚀 Testing Grok Integration")
    print("=" * 40)
    
    # Test 1: Quick response
    print("\n1. Quick Response Test:")
    response = quick_grok_response("Tell me a fun fact about space!")
    print(f"Grok: {response}")
    
    # Test 2: Conversation with history
    print("\n2. Conversation Test:")
    bot = GrokChatbot()
    
    messages = [
        "Hi Grok! What's your favorite programming language?",
        "Why do you like that language?",
        "Can you write a simple 'Hello World' in that language?"
    ]
    
    for msg in messages:
        print(f"User: {msg}")
        response = bot.send_message(msg)
        print(f"Grok: {response}\n")
    
    # Show conversation summary
    print("Conversation Summary:")
    summary = bot.get_history_summary()
    print(f"Total messages: {summary['message_count']}")

if __name__ == "__main__":
    test_grok_integration()