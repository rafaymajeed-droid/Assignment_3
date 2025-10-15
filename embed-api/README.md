# Embedding Service

A FastAPI microservice for generating text embeddings using Hugging Face models.

## Features

- **FastAPI-based REST API** with automatic OpenAPI documentation
- **Hugging Face Integration** using sentence-transformers models
- **Batch Processing** support for multiple texts
- **Docker Support** with optimized containerization
- **Health Checks** for monitoring and orchestration
- **GPU Support** (automatic detection and usage)

## API Endpoints

### Health Check
- `GET /` - Basic health check
- `GET /health` - Detailed health information

### Embedding Generation
- `POST /embed` - Generate embeddings for text(s)

#### Request Format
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

#### Response Format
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

## Configuration

### Environment Variables

- `EMBEDDING_MODEL` - Hugging Face model name (default: `sentence-transformers/all-MiniLM-L6-v2`)
- `PORT` - Service port (default: `8000`)
- `HOST` - Service host (default: `0.0.0.0`)

### Supported Models

The service supports any Hugging Face sentence-transformers model. Popular options:

- `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions, fast)
- `sentence-transformers/all-mpnet-base-v2` (768 dimensions, high quality)
- `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (384 dimensions, multilingual)

## Usage

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the service:
```bash
python main.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t embed-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 embed-api
```

### Docker Compose

The service is integrated into the main application's docker-compose.yml:

```bash
docker-compose up embed-api
```

## Integration

### From Node.js/JavaScript

```javascript
const response = await fetch('http://embed-api:8000/embed', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    text: "Your text here"
  })
});

const data = await response.json();
console.log(data.embeddings[0]); // Vector array
```

### From Python

```python
import requests

response = requests.post('http://embed-api:8000/embed', json={
    'text': 'Your text here'
})

data = response.json()
embeddings = data['embeddings'][0]  # Vector list
```

## Performance Notes

- **Model Loading**: The model is loaded once at startup (may take 30-60 seconds)
- **Batch Processing**: Process multiple texts in a single request for better performance
- **Memory Usage**: Models require significant RAM (1-4GB depending on model)
- **GPU Acceleration**: Automatically uses GPU if available

## Monitoring

The service includes health checks accessible at:
- `GET /health` - Returns model status and device information

## Security

- Runs as non-root user in Docker
- Input validation and sanitization
- Rate limiting recommended for production use
