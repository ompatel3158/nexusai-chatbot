@echo off
echo ========================================
echo 🚀 STARTING AI CHATBOT SYSTEM
echo ========================================
echo.

cd /d "b:\My personal Project\chatbot hackathon"

echo 📋 Starting AI Backend Server (Port 8000)...
start "AI Backend Server" cmd /k "python guaranteed_ai_server.py"

timeout /t 3 /nobreak >nul

echo 📁 Starting File Server (Port 3000)...
start "File Server" cmd /k "python file_server.py"

timeout /t 3 /nobreak >nul

echo ========================================
echo ✅ CHATBOT SYSTEM READY!
echo ========================================
echo 🤖 AI Backend: http://localhost:8000
echo 🌐 Chatbot UI: http://localhost:3000/index.html  
echo 🔧 Test Page: http://localhost:3000/connection_test.html
echo.
echo ⚡ Both servers are running!
echo 💡 Close this window to stop the system
echo ========================================

start http://localhost:3000/index.html

pause