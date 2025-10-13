from openai import OpenAI
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

api_key = os.getenv('OPENROUTER_API_KEY')
if not api_key:
    print("❌ Error: OPENROUTER_API_KEY not found in environment variables")
    print("Please add your API key to the .env file or set as environment variable")
    exit(1)

client = OpenAI(
  base_url="https://openrouter.ai/api/v1",
  api_key=api_key,
)

print("🧪 Testing Venice: Uncensored (Free)...")
print("Model: cognitivecomputations/dolphin-mistral-24b-venice-edition:free")
print("-" * 50)

try:
    completion = client.chat.completions.create(
      extra_headers={
        "HTTP-Referer": "https://localhost:5000", # Site URL for rankings on openrouter.ai.
        "X-Title": "Chatbot Hackathon", # Site title for rankings on openrouter.ai.
      },
      extra_body={},
      model="cognitivecomputations/dolphin-mistral-24b-venice-edition:free",
      messages=[
        {
          "role": "user",
          "content": "What is the meaning of life?"
        }
      ]
    )
    
    print("✅ Venice: Uncensored Response:")
    print(completion.choices[0].message.content)
    
except Exception as e:
    print(f"❌ Error: {e}")
    print("\n🔧 Debug Info:")
    print(f"API Key present: {'Yes' if api_key else 'No'}")
    print(f"Base URL: https://openrouter.ai/api/v1")
    print(f"Model: cognitivecomputations/dolphin-mistral-24b-venice-edition:free")