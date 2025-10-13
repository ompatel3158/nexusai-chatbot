@echo off
echo 🔒 Starting Secure API Backend Server...
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist "venv" (
    echo 📦 Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo 🚀 Activating virtual environment...
call venv\Scripts\activate.bat

REM Install/upgrade requirements
echo 📋 Installing/updating requirements...
pip install -r requirements_secure.txt

REM Check if .env file exists
if not exist ".env" (
    echo ⚠️ .env file not found
    echo 📄 Creating .env from template...
    copy .env.template .env
    echo.
    echo ✏️ Please edit .env file and add your actual API keys
    echo Press any key to continue after editing .env...
    pause
)

REM Start the server
echo.
echo 🚀 Starting Secure API Backend Server...
echo 📡 Server will be available at: http://localhost:5000
echo 🔒 All API keys are now secure!
echo.
echo Press Ctrl+C to stop the server
echo.

python secure_api_server.py

pause