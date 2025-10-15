# Python Embedding Service - Setup Complete

## Overview

A containerized Python microservice has been successfully created for generating text embeddings using Hugging Face models. The service is fully integrated into your existing Docker Compose setup.

## What Was Created

### 1. Python FastAPI Service (`auth-app/embed-api/`)
- **`main.py`** - FastAPI application with `/embed` endpoint
- **`requirements.txt`** - Python dependencies including FastAPI, transformers, torch
- **`Dockerfile`** - Optimized container configuration
- **`README.md`** - Comprehensive documentation
- **`test_service.py`** - Test suite for verifying functionality
- **`example_usage.js`** - JavaScript integration examples
- **`start_dev.sh`** / **`start_dev.bat`** - Development startup scripts

### 2. Docker Integration
- **Updated `docker-compose.yml`** - Added `embed-api` service
- **Updated `env.example`** - Added `EMBEDDING_API_URL` configuration

## Service Features

✅ **FastAPI REST API** with automatic OpenAPI documentation  
✅ **Hugging Face Integration** using sentence-transformers models  
✅ **Batch Processing** support for multiple texts  
✅ **Docker Support** with optimized containerization  
✅ **Health Checks** for monitoring and orchestration  
✅ **GPU Support** (automatic detection and usage)  
✅ **Input Validation** and error handling  
✅ **Security** (runs as non-root user in Docker)  

## API Endpoints

### Health Check
- `GET /` - Basic health check
- `GET /health` - Detailed health information

### Embedding Generation
- `POST /embed` - Generate embeddings for text(s)

**Request Format:**
```json
{
  "text": "Hello world"  // Single string
}
```
or
```json
{
  "text": ["Hello world", "Another text"]  // List of strings
}
```

**Response Format:**
```json
{
  "embeddings": [
    [0.1, 0.2, 0.3, ...],  // Vector for first text
    [0.4, 0.5, 0.6, ...]   // Vector for second text
  ],
  "model_name": "sentence-transformers/all-MiniLM-L6-v2",
  "dimensions": 384
}
```

## How to Use

### 1. Start the Service

**Using Docker Compose (Recommended):**
```bash
cd auth-app
docker-compose up embed-api
```

**Local Development:**
```bash
cd auth-app/embed-api
# Linux/Mac:
./start_dev.sh
# Windows:
start_dev.bat
```

### 2. Test the Service

```bash
cd auth-app/embed-api
python test_service.py
```

### 3. Access the API

- **Service URL:** `http://localhost:8000`
- **API Documentation:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

### 4. Integration Example

```javascript
// From your main application
const EMBEDDING_API_URL = process.env.EMBEDDING_API_URL || 'http://localhost:8000';

async function generateEmbeddings(text) {
    const response = await fetch(`${EMBEDDING_API_URL}/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
    });
    return response.json();
}

// Usage
const result = await generateEmbeddings("Hello world");
console.log(result.embeddings[0]); // Vector array
```

## Configuration

### Environment Variables

Add to your `.env` file:
```bash
# Embedding Service URL
EMBEDDING_API_URL=http://localhost:8000  # Local development
# EMBEDDING_API_URL=http://embed-api:8000  # Docker Compose
```

### Model Configuration

The service uses `sentence-transformers/all-MiniLM-L6-v2` by default (384 dimensions, fast). You can change this by setting the `EMBEDDING_MODEL` environment variable in docker-compose.yml.

**Popular model options:**
- `sentence-transformers/all-MiniLM-L6-v2` (384 dim, fast)
- `sentence-transformers/all-mpnet-base-v2` (768 dim, high quality)
- `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (384 dim, multilingual)

## Performance Notes

- **Model Loading:** Takes 30-60 seconds on first startup
- **Memory Usage:** Requires 1-4GB RAM depending on model
- **Batch Processing:** Process multiple texts together for better performance
- **GPU Support:** Automatically uses GPU if available

## Next Steps

1. **Start the service:** `docker-compose up embed-api`
2. **Test functionality:** Run the test script
3. **Integrate with your app:** Use the JavaScript examples
4. **Monitor health:** Check `/health` endpoint
5. **Scale as needed:** Adjust resources in docker-compose.yml

## Troubleshooting

### Service won't start
- Check Docker is running
- Verify port 8000 is available
- Check logs: `docker-compose logs embed-api`

### Model loading fails
- Ensure sufficient RAM (at least 2GB)
- Check internet connection for model download
- Try a smaller model if memory is limited

### API calls fail
- Verify service is running: `curl http://localhost:8000/health`
- Check EMBEDDING_API_URL environment variable
- Ensure proper JSON format in requests

The embedding service is now ready for use! 🚀
