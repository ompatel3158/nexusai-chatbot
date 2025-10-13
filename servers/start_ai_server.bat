@echo off
echo 🚀 Starting AI Chatbot Server...
echo.

REM Change to the project directory
cd /d "B:\My personal Project\chatbot hackathon"

REM Check if virtual environment exists
if exist ".venv\Scripts\python.exe" (
    echo ✅ Using virtual environment
    set PYTHON_EXE=".venv\Scripts\python.exe"
) else (
    echo ⚠️ Virtual environment not found, using system Python
    set PYTHON_EXE=python
)

REM Install dependencies if needed
echo 📦 Checking dependencies...
%PYTHON_EXE% -m pip install flask flask-cors requests >nul 2>&1

REM Start the server
echo 🌟 Starting Complete AI Server on port 8000...
echo 📍 Frontend should connect to: http://localhost:8000
echo 🔍 Health check: http://localhost:8000/health
echo.
echo Press Ctrl+C to stop the server
echo.

%PYTHON_EXE% complete_ai_server.py

echo.
echo 🛑 Server stopped
pause