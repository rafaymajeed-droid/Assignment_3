#!/bin/bash
# Development startup script for the Embedding Service

echo "Starting Embedding Service in development mode..."

# Check if Python is available
if ! command -v python3 &> /dev/null; then
    echo "Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Set environment variables for development
export EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
export PORT=8000
export HOST=0.0.0.0

# Start the service
echo "Starting FastAPI service..."
echo "Service will be available at: http://localhost:8000"
echo "API documentation at: http://localhost:8000/docs"
echo "Press Ctrl+C to stop the service"

python main.py
