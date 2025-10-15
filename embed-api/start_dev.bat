@echo off
REM Development startup script for the Embedding Service (Windows)

echo Starting Embedding Service in development mode...

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo Python is not installed or not in PATH. Please install Python 3.8 or higher.
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install -r requirements.txt

REM Set environment variables for development
set EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
set PORT=8000
set HOST=0.0.0.0

REM Start the service
echo Starting FastAPI service...
echo Service will be available at: http://localhost:8000
echo API documentation at: http://localhost:8000/docs
echo Press Ctrl+C to stop the service

python main.py

pause
