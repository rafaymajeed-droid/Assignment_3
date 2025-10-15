#!/usr/bin/env python3
"""
Test script for the Embedding Service
Tests the /embed endpoint with various inputs
"""

import requests
import json
import time
import sys

def test_embedding_service(base_url="http://localhost:8000"):
    """Test the embedding service endpoints"""
    
    print(f"Testing Embedding Service at {base_url}")
    print("=" * 50)
    
    # Test health check
    print("1. Testing health check...")
    try:
        response = requests.get(f"{base_url}/health", timeout=10)
        if response.status_code == 200:
            health_data = response.json()
            print(f"   ✓ Health check passed")
            print(f"   Model: {health_data.get('model_name', 'unknown')}")
            print(f"   Device: {health_data.get('device', 'unknown')}")
        else:
            print(f"   ✗ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"   ✗ Health check failed: {e}")
        return False
    
    # Test single text embedding
    print("\n2. Testing single text embedding...")
    try:
        payload = {"text": "Hello, this is a test sentence for embedding generation."}
        response = requests.post(f"{base_url}/embed", json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            embeddings = data.get('embeddings', [])
            if embeddings and len(embeddings) == 1:
                print(f"   ✓ Single text embedding successful")
                print(f"   Dimensions: {len(embeddings[0])}")
                print(f"   Model: {data.get('model_name', 'unknown')}")
            else:
                print(f"   ✗ Invalid response format")
                return False
        else:
            print(f"   ✗ Single text embedding failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"   ✗ Single text embedding failed: {e}")
        return False
    
    # Test batch text embedding
    print("\n3. Testing batch text embedding...")
    try:
        texts = [
            "This is the first test sentence.",
            "Here is another sentence for testing.",
            "And a third sentence to verify batch processing."
        ]
        payload = {"text": texts}
        response = requests.post(f"{base_url}/embed", json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            embeddings = data.get('embeddings', [])
            if embeddings and len(embeddings) == len(texts):
                print(f"   ✓ Batch text embedding successful")
                print(f"   Processed {len(embeddings)} texts")
                print(f"   All embeddings have {len(embeddings[0])} dimensions")
            else:
                print(f"   ✗ Invalid batch response format")
                return False
        else:
            print(f"   ✗ Batch text embedding failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"   ✗ Batch text embedding failed: {e}")
        return False
    
    # Test similarity calculation
    print("\n4. Testing similarity calculation...")
    try:
        similar_texts = [
            "The weather is nice today.",
            "Today the weather is pleasant."
        ]
        different_texts = [
            "The weather is nice today.",
            "I love programming in Python."
        ]
        
        # Get embeddings for similar texts
        payload = {"text": similar_texts}
        response = requests.post(f"{base_url}/embed", json=payload, timeout=30)
        similar_embeddings = response.json()['embeddings']
        
        # Get embeddings for different texts
        payload = {"text": different_texts}
        response = requests.post(f"{base_url}/embed", json=payload, timeout=30)
        different_embeddings = response.json()['embeddings']
        
        # Calculate cosine similarity
        import numpy as np
        
        def cosine_similarity(a, b):
            return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))
        
        similar_score = cosine_similarity(similar_embeddings[0], similar_embeddings[1])
        different_score = cosine_similarity(different_embeddings[0], different_embeddings[1])
        
        print(f"   ✓ Similarity calculation successful")
        print(f"   Similar texts similarity: {similar_score:.4f}")
        print(f"   Different texts similarity: {different_score:.4f}")
        
        if similar_score > different_score:
            print(f"   ✓ Similarity ordering is correct")
        else:
            print(f"   ⚠ Similarity ordering might be incorrect")
            
    except Exception as e:
        print(f"   ✗ Similarity calculation failed: {e}")
        return False
    
    print("\n" + "=" * 50)
    print("✓ All tests passed! Embedding service is working correctly.")
    return True

def wait_for_service(base_url="http://localhost:8000", max_wait=120):
    """Wait for the service to be ready"""
    print(f"Waiting for service to be ready at {base_url}...")
    
    for i in range(max_wait):
        try:
            response = requests.get(f"{base_url}/health", timeout=5)
            if response.status_code == 200:
                print("Service is ready!")
                return True
        except requests.exceptions.RequestException:
            pass
        
        if i % 10 == 0 and i > 0:
            print(f"Still waiting... ({i}s elapsed)")
        
        time.sleep(1)
    
    print(f"Service did not become ready within {max_wait} seconds")
    return False

if __name__ == "__main__":
    base_url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
    
    print("Embedding Service Test Suite")
    print("=" * 50)
    
    # Wait for service to be ready
    if not wait_for_service(base_url):
        print("Failed to connect to service. Make sure it's running.")
        sys.exit(1)
    
    # Run tests
    success = test_embedding_service(base_url)
    
    if success:
        print("\n🎉 All tests completed successfully!")
        sys.exit(0)
    else:
        print("\n❌ Some tests failed.")
        sys.exit(1)
