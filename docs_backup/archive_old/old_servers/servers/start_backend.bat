@echo off
title Complete AI Server
color 0A
echo.
echo ██████╗  █████╗  ██████╗██╗  ██╗███████╗███╗   ██╗██████╗ 
echo ██╔══██╗██╔══██╗██╔════╝██║ ██╔╝██╔════╝████╗  ██║██╔══██╗
echo ██████╔╝███████║██║     █████╔╝ █████╗  ██╔██╗ ██║██║  ██║
echo ██╔══██╗██╔══██║██║     ██╔═██╗ ██╔══╝  ██║╚██╗██║██║  ██║
echo ██████╔╝██║  ██║╚██████╗██║  ██╗███████╗██║ ╚████║██████╔╝
echo ╚═════╝ ╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═══╝╚═════╝ 
echo.
echo ======================================================================
echo 🤖 COMPLETE AI CHATBOT BACKEND SERVER
echo ======================================================================
echo ✅ Multi-model AI: Gemini, OpenRouter, GPT4All, DeepSeek
echo ✅ Advanced Image Generation with FLUX.1-dev
echo ✅ Real-time Web Search Integration
echo ✅ Secure API Backend for Frontend
echo ======================================================================
echo.
echo 🔧 Checking Python installation...

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python not found! Please install Python 3.8+ and try again.
    pause
    exit /b 1
)

echo ✅ Python detected
echo.
echo 🚀 Starting Complete AI Server...
echo 📍 Server URL: http://localhost:5000
echo 🌐 Health Check: http://localhost:5000/health
echo 🔗 Connect your frontend to localhost:5000
echo.
echo ⚠️  Press Ctrl+C to stop the server
echo ======================================================================

cd /d "%~dp0"
python simple_secure_server.py

if %errorlevel% neq 0 (
    echo.
    echo ❌ Server failed to start. Check the error above.
    echo 💡 Make sure all required packages are installed: pip install -r requirements.txt
    pause
)