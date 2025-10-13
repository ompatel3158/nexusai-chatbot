# Grok AI Test Script

This Python script demonstrates how to use the Grok-4 Fast model through OpenRouter API.

## Installation

1. Install the required Python packages:
```bash
pip install openai requests
```

Or use the requirements file:
```bash
pip install -r requirements.txt
```

## Usage

Run the script:
```bash
python grok_test.py
```

## Features

The script includes:

1. **Text Completion Test**: Basic conversation with Grok
2. **Image Analysis Test**: Analyze images using Grok's vision capabilities
3. **Reasoning Test**: Test Grok's logical reasoning abilities
4. **Interactive Chat**: Have a real-time conversation with Grok

## API Key

The script uses your existing OpenRouter API key:
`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`

## Model Used

- **Model**: `x-ai/grok-4-fast:free`
- **Provider**: OpenRouter
- **Base URL**: `https://openrouter.ai/api/v1`

## Example Output

```
🚀 Grok-4 Fast API Testing Script
========================================
🤖 Testing Grok-4 Fast with text completion...
✅ Grok Response:
[Grok's witty response here]

🔍 Testing Grok-4 Fast with image analysis...
✅ Grok Image Analysis:
[Detailed image description]

🧠 Testing Grok-4 Fast with complex reasoning...
✅ Grok Reasoning:
[Step-by-step reasoning]
```

## Integration with Your Chatbot

You can use the functions from this script in your main chatbot application:

```python
from grok_test import test_grok_text_completion

# Use in your chatbot
response = test_grok_text_completion()
```