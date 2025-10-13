# DeepSeek v3.1 Integration

## Overview
This folder now includes DeepSeek v3.1 model integration with advanced web search capabilities.

## What's New

### ✅ Completed Features:

1. **DeepSeek v3.1 Python Script** (`deepseek_v3_client.py`)
   - Full Python client for DeepSeek v3.1 via OpenRouter API
   - Built-in web search using DuckDuckGo and Wikipedia APIs
   - Automatic search trigger detection
   - Conversation history management
   - Interactive CLI interface

2. **JavaScript Chatbot Integration**
   - Added DeepSeek v3.1 to model selection (🧠 DeepSeek v3.1)
   - Auto-selection for coding and programming tasks
   - Integrated with existing OpenRouter API infrastructure

3. **Enhanced Web Search**
   - **Automatic detection** - triggers for current/recent information queries
   - **Multiple sources** - DuckDuckGo API + Wikipedia API with fallbacks
   - **Universal support** - works with ALL models (Gemini, Grok, DeepSeek)
   - **Smart triggers** - detects time-based, status, and current information requests

4. **Automatic Web Search Features**
   - ✅ Enabled by default for all models
   - ✅ Triggers automatically when queries need current information
   - ✅ Works with text-only and image+text combinations
   - ✅ Enhanced trigger detection with 40+ keywords and patterns

## Installation

### For Python Script
```bash
pip install openai requests
```

### Test the Python Integration
```bash
python test_deepseek.py
```

### For JavaScript Chatbot
No additional installation required - everything is already integrated!

## How to Use

### Python Script
```bash
python deepseek_v3_client.py
```

### JavaScript Chatbot
1. Open `index.html` in your browser
2. Go to Settings ⚙️
3. Select "🧠 DeepSeek v3.1" or use "Auto-Select" mode
4. Start chatting!

## Web Search Features

### Automatic Triggers
Web search automatically activates when you ask about:
- Current events, news, updates
- Today's information, recent happenings
- Stock prices, weather, live data
- "What is happening", "Who won", etc.
- Any query with time-sensitive keywords

### Example Queries That Trigger Web Search:
- "What's the current weather?"
- "Latest news about AI"
- "What happened today?"
- "Current stock price of Tesla"
- "Who won the recent election?"
- "What are the latest updates?"

## API Configuration

The system uses your provided OpenRouter API key:
- **API Key**: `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`
- **Model**: `deepseek/deepseek-chat-v3.1:free`
- **Context**: 64K tokens

## Model Selection Logic

**Auto-Select Mode** now intelligently chooses:
- **DeepSeek v3.1** → Coding, programming, technical tasks
- **Gemini 2.0 Flash** → Latest information, general conversation
- **Gemini 1.5 Pro** → Complex analysis, detailed reasoning
- **Grok-4 Fast** → Creative content, humor, vision tasks

## Web Search Sources
1. **DuckDuckGo API** (Primary)
2. **Wikipedia API** (Fallback)
3. **Smart fallback responses** for common queries

## Features Fixed:
- ✅ Web search now actually works with multiple reliable APIs
- ✅ Automatic search detection for all models
- ✅ Better search result integration
- ✅ Enhanced trigger keyword detection
- ✅ Internet connectivity for all models
- ✅ DeepSeek v3.1 added with 64K context window

## Notes:
- Web search is now **enabled by default** and works automatically
- All models can access current information when needed
- DeepSeek v3.1 specializes in coding and technical tasks
- The system intelligently routes queries to the best model