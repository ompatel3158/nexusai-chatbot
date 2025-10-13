#!/bin/bash
echo "🔒 Starting Secure API Backend Server..."
echo

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed or not in PATH"
    echo "Please install Python 3.8+ from https://python.org"
    exit 1
fi

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🚀 Activating virtual environment..."
source venv/bin/activate

# Install/upgrade requirements
echo "📋 Installing/updating requirements..."
pip install -r requirements_secure.txt

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚠️ .env file not found"
    echo "📄 Creating .env from template..."
    cp .env.template .env
    echo
    echo "✏️ Please edit .env file and add your actual API keys"
    echo "Press Enter to continue after editing .env..."
    read -r
fi

# Start the server
echo
echo "🚀 Starting Secure API Backend Server..."
echo "📡 Server will be available at: http://localhost:5000"
echo "🔒 All API keys are now secure!"
echo
echo "Press Ctrl+C to stop the server"
echo

python3 secure_api_server.py