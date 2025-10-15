/**
 * Example usage of the Embedding Service from Node.js/JavaScript
 * This shows how to integrate the embedding service with your main application
 */

const EMBEDDING_API_URL = process.env.EMBEDDING_API_URL || 'http://localhost:8000';

/**
 * Generate embeddings for a single text or array of texts
 * @param {string|string[]} text - Text or array of texts to embed
 * @returns {Promise<Object>} Response with embeddings and metadata
 */
async function generateEmbeddings(text) {
    try {
        const response = await fetch(`${EMBEDDING_API_URL}/embed`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text })
        });

        if (!response.ok) {
            throw new Error(`Embedding API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error generating embeddings:', error);
        throw error;
    }
}

/**
 * Calculate cosine similarity between two embedding vectors
 * @param {number[]} a - First embedding vector
 * @param {number[]} b - Second embedding vector
 * @returns {number} Cosine similarity score (-1 to 1)
 */
function cosineSimilarity(a, b) {
    if (a.length !== b.length) {
        throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Find the most similar text from a list of candidates
 * @param {string} query - Query text
 * @param {string[]} candidates - Array of candidate texts
 * @returns {Promise<Object>} Most similar candidate with similarity score
 */
async function findMostSimilar(query, candidates) {
    try {
        // Generate embeddings for query and all candidates
        const allTexts = [query, ...candidates];
        const response = await generateEmbeddings(allTexts);
        
        const queryEmbedding = response.embeddings[0];
        const candidateEmbeddings = response.embeddings.slice(1);
        
        let bestMatch = null;
        let bestScore = -1;
        
        // Calculate similarities
        for (let i = 0; i < candidates.length; i++) {
            const similarity = cosineSimilarity(queryEmbedding, candidateEmbeddings[i]);
            
            if (similarity > bestScore) {
                bestScore = similarity;
                bestMatch = {
                    text: candidates[i],
                    similarity: similarity,
                    index: i
                };
            }
        }
        
        return bestMatch;
    } catch (error) {
        console.error('Error finding most similar text:', error);
        throw error;
    }
}

/**
 * Check if the embedding service is healthy
 * @returns {Promise<boolean>} True if service is healthy
 */
async function checkEmbeddingServiceHealth() {
    try {
        const response = await fetch(`${EMBEDDING_API_URL}/health`);
        return response.ok;
    } catch (error) {
        console.error('Embedding service health check failed:', error);
        return false;
    }
}

// Example usage
async function example() {
    try {
        console.log('Testing Embedding Service Integration...');
        
        // Check service health
        const isHealthy = await checkEmbeddingServiceHealth();
        console.log('Service healthy:', isHealthy);
        
        if (!isHealthy) {
            console.log('Embedding service is not available');
            return;
        }
        
        // Example 1: Single text embedding
        console.log('\n1. Single text embedding:');
        const singleResult = await generateEmbeddings("Hello, this is a test sentence.");
        console.log(`Dimensions: ${singleResult.dimensions}`);
        console.log(`Model: ${singleResult.model_name}`);
        console.log(`First 5 values: [${singleResult.embeddings[0].slice(0, 5).join(', ')}...]`);
        
        // Example 2: Batch embedding
        console.log('\n2. Batch text embedding:');
        const texts = [
            "The weather is nice today.",
            "I love programming in JavaScript.",
            "Machine learning is fascinating."
        ];
        const batchResult = await generateEmbeddings(texts);
        console.log(`Processed ${batchResult.embeddings.length} texts`);
        
        // Example 3: Similarity search
        console.log('\n3. Similarity search:');
        const query = "I enjoy coding in JavaScript";
        const candidates = [
            "Programming in Python is fun",
            "I love writing JavaScript code",
            "The weather is beautiful today",
            "Machine learning algorithms are complex"
        ];
        
        const similar = await findMostSimilar(query, candidates);
        console.log(`Query: "${query}"`);
        console.log(`Most similar: "${similar.text}"`);
        console.log(`Similarity score: ${similar.similarity.toFixed(4)}`);
        
    } catch (error) {
        console.error('Example failed:', error);
    }
}

// Export functions for use in other modules
module.exports = {
    generateEmbeddings,
    cosineSimilarity,
    findMostSimilar,
    checkEmbeddingServiceHealth
};

// Run example if this file is executed directly
if (require.main === module) {
    example();
}
