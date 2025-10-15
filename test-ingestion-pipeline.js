#!/usr/bin/env node
/**
 * Document Ingestion Pipeline Test Script
 * Tests the complete document processing workflow
 */

import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:5173/api';
const TEST_FILE_PATH = path.join(process.cwd(), 'test-document.txt');

// Create a test document
const testContent = `
Artificial Intelligence and Machine Learning

Artificial Intelligence (AI) is a broad field of computer science focused on creating systems that can perform tasks that typically require human intelligence. These tasks include learning, reasoning, problem-solving, perception, and language understanding.

Machine Learning (ML) is a subset of AI that enables computers to learn and improve from experience without being explicitly programmed. It involves algorithms that can identify patterns in data and make predictions or decisions based on that data.

There are three main types of machine learning:

1. Supervised Learning: The algorithm learns from labeled training data to make predictions on new, unseen data. Examples include image classification, spam detection, and price prediction.

2. Unsupervised Learning: The algorithm finds hidden patterns in data without labeled examples. Common applications include clustering, dimensionality reduction, and anomaly detection.

3. Reinforcement Learning: The algorithm learns through interaction with an environment, receiving rewards or penalties for actions. This approach is used in game playing, robotics, and autonomous systems.

Deep Learning is a subset of machine learning that uses neural networks with multiple layers to model and understand complex patterns in data. It has been particularly successful in areas like computer vision, natural language processing, and speech recognition.

The applications of AI and ML are vast and growing rapidly. They are being used in healthcare for medical diagnosis, in finance for fraud detection, in transportation for autonomous vehicles, and in many other industries to improve efficiency and decision-making.

However, AI and ML also present challenges and ethical considerations. Issues such as bias in algorithms, privacy concerns, job displacement, and the need for transparency and accountability are important topics that need to be addressed as these technologies continue to advance.

The future of AI and ML looks promising, with ongoing research in areas like explainable AI, quantum machine learning, and artificial general intelligence. As these technologies become more sophisticated and accessible, they will likely play an increasingly important role in shaping our world.
`.trim();

async function createTestFile() {
    console.log('📄 Creating test document...');
    fs.writeFileSync(TEST_FILE_PATH, testContent);
    console.log(`✅ Test document created: ${TEST_FILE_PATH}`);
}

async function testDocumentUpload() {
    console.log('\n📤 Testing document upload...');
    
    try {
        const formData = new FormData();
        const file = new File([testContent], 'test-document.txt', { type: 'text/plain' });
        formData.append('file', file);

        const response = await fetch(`${API_BASE}/documents/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            console.log('✅ Document upload successful!');
            console.log(`   Document ID: ${result.documentId}`);
            console.log(`   File Name: ${result.fileName}`);
            console.log(`   File Size: ${result.fileSize} bytes`);
            console.log(`   Chunks Created: ${result.chunkCount}`);
            console.log(`   Embeddings Generated: ${result.embeddingCount}`);
            return result.documentId;
        } else {
            console.log('❌ Document upload failed:', result.message);
            return null;
        }
    } catch (error) {
        console.log('❌ Upload error:', error.message);
        return null;
    }
}

async function testDocumentStatus(documentId) {
    console.log('\n📊 Testing document status...');
    
    try {
        const response = await fetch(`${API_BASE}/documents?id=${documentId}`);
        const result = await response.json();

        if (result.success) {
            console.log('✅ Document status retrieved successfully!');
            console.log(`   Status: ${result.document.status}`);
            console.log(`   Chunks: ${result.document.chunkCount}`);
            console.log(`   Embeddings: ${result.document.embeddingCount}`);
            console.log(`   Created: ${result.document.createdAt}`);
            if (result.document.processedAt) {
                console.log(`   Processed: ${result.document.processedAt}`);
            }
            return true;
        } else {
            console.log('❌ Failed to get document status');
            return false;
        }
    } catch (error) {
        console.log('❌ Status check error:', error.message);
        return false;
    }
}

async function testDocumentSearch() {
    console.log('\n🔍 Testing document search...');
    
    const searchQueries = [
        'machine learning algorithms',
        'artificial intelligence applications',
        'deep learning neural networks',
        'supervised learning examples'
    ];

    for (const query of searchQueries) {
        try {
            console.log(`   Searching for: "${query}"`);
            
            const response = await fetch(`${API_BASE}/documents/search`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    query: query,
                    limit: 5
                })
            });

            const result = await response.json();

            if (result.success && result.results.length > 0) {
                console.log(`   ✅ Found ${result.results.length} results`);
                result.results.forEach((result, index) => {
                    console.log(`      ${index + 1}. ${result.fileName} (similarity: ${(result.similarity * 100).toFixed(1)}%)`);
                    console.log(`         Chunk ${result.chunkIndex + 1}: ${result.chunkContent.substring(0, 100)}...`);
                });
            } else {
                console.log(`   ⚠️  No results found for "${query}"`);
            }
        } catch (error) {
            console.log(`   ❌ Search error for "${query}":`, error.message);
        }
    }
}

async function testDocumentList() {
    console.log('\n📋 Testing document list...');
    
    try {
        const response = await fetch(`${API_BASE}/documents`);
        const result = await response.json();

        if (result.success) {
            console.log('✅ Document list retrieved successfully!');
            console.log(`   Total documents: ${result.documents.length}`);
            
            result.documents.forEach((doc, index) => {
                console.log(`   ${index + 1}. ${doc.fileName} (${doc.status}) - ${doc.chunkCount} chunks, ${doc.embeddingCount} embeddings`);
            });
            
            return result.documents;
        } else {
            console.log('❌ Failed to get document list');
            return [];
        }
    } catch (error) {
        console.log('❌ List error:', error.message);
        return [];
    }
}

async function cleanupTestData(documents) {
    console.log('\n🧹 Cleaning up test data...');
    
    for (const doc of documents) {
        try {
            const response = await fetch(`${API_BASE}/documents?id=${doc.id}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (result.success) {
                console.log(`   ✅ Deleted document: ${doc.fileName}`);
            } else {
                console.log(`   ❌ Failed to delete: ${doc.fileName}`);
            }
        } catch (error) {
            console.log(`   ❌ Delete error for ${doc.fileName}:`, error.message);
        }
    }
}

async function cleanupTestFile() {
    try {
        if (fs.existsSync(TEST_FILE_PATH)) {
            fs.unlinkSync(TEST_FILE_PATH);
            console.log('✅ Test file cleaned up');
        }
    } catch (error) {
        console.log('❌ Failed to clean up test file:', error.message);
    }
}

async function runTests() {
    console.log('🚀 Starting Document Ingestion Pipeline Tests\n');
    
    try {
        // Create test file
        await createTestFile();
        
        // Test document upload
        const documentId = await testDocumentUpload();
        
        if (!documentId) {
            console.log('\n❌ Upload test failed, stopping tests');
            return;
        }
        
        // Wait a moment for processing
        console.log('\n⏳ Waiting for document processing...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Test document status
        await testDocumentStatus(documentId);
        
        // Test document search
        await testDocumentSearch();
        
        // Test document list
        const documents = await testDocumentList();
        
        // Cleanup
        await cleanupTestData(documents);
        await cleanupTestFile();
        
        console.log('\n🎉 All tests completed!');
        
    } catch (error) {
        console.log('\n❌ Test suite failed:', error.message);
    }
}

// Check if running in Node.js environment
if (typeof window === 'undefined') {
    runTests();
} else {
    console.log('This script should be run in Node.js environment');
}
