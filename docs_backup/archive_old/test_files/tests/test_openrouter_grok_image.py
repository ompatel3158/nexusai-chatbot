#!/usr/bin/env python3
"""
Test OpenRouter Grok-4-Fast with image analysis using exact OpenAI client code
"""
from openai import OpenAI
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

client = OpenAI(
  base_url="https://openrouter.ai/api/v1",
  api_key=os.getenv("OPENROUTER_API_KEY"),  # Replace with your actual API key
)

completion = client.chat.completions.create(
  extra_headers={
    "HTTP-Referer": "https://localhost:5000", # Your site URL for rankings on openrouter.ai.
    "X-Title": "Chatbot Hackathon", # Your site name for rankings on openrouter.ai.
  },
  extra_body={},
  model="x-ai/grok-4-fast:free",
  messages=[
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "What is in this image?"
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Gfp-wisconsin-madison-the-nature-boardwalk.jpg/2560px-Gfp-wisconsin-madison-the-nature-boardwalk.jpg"
          }
        }
      ]
    }
  ]
)
print(completion.choices[0].message.content)