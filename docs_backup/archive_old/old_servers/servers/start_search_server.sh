#!/bin/bash
echo "Installing Python dependencies for web search server..."
pip install -r requirements.txt

echo ""
echo "Starting Python web search server..."
echo "Server will run on http://localhost:5001"
echo "Keep this terminal open while using the chatbot"
echo ""
python3 search_server.py