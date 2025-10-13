@echo off
echo 🔒 Starting Simple Secure API Backend Server...
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Navigate to project directory
cd /d "b:\My personal Project\chatbot hackathon"

REM Check if virtual environment exists, if not create it
if not exist ".venv" (
    echo 📦 Creating virtual environment...
    python -m venv .venv
)

REM Activate virtual environment
echo 🚀 Activating virtual environment...
call .venv\Scripts\activate.bat

REM Install/upgrade essential requirements
echo 📋 Installing essential requirements...
pip install flask flask-cors requests google-generativeai python-dotenv

REM Check if .env file exists
if not exist ".env" (
    echo ⚠️ .env file not found but server will use defaults
    echo You can create .env file later for custom configuration
)

REM Start the simple server
echo.
echo 🚀 Starting Simple Secure API Backend Server...
echo 📡 Server will be available at: http://localhost:5000
echo 🔒 All API keys are now secure!
echo.
echo Press Ctrl+C to stop the server
echo.

python simple_secure_server.py

echo.
echo Server stopped.
pause