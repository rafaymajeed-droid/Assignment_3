/**
 * Document Processing Service
 * Handles document ingestion, chunking, embedding generation, and storage
 */

import { db } from '$lib/db';
import { documents, chunks, embeddings, users } from '$lib/schema';
import { nanoid } from 'nanoid';
import { env } from '$lib/env';
import { eq, sql } from 'drizzle-orm';
import { FileParser, type ParsedFile } from './fileParser';

export interface DocumentMetadata {
	fileName: string;
	fileSize: number;
	mimeType: string;
	uploadedAt: Date;
}

export interface ChunkData {
	id: string;
	documentId: string;
	content: string;
	chunkIndex: number;
	startPosition?: number;
	endPosition?: number;
	tokenCount?: number;
}

export interface EmbeddingData {
	id: string;
	chunkId: string;
	vector: number[];
	model: string;
}

export class DocumentProcessingService {
	private embeddingApiUrl: string;

	constructor() {
		this.embeddingApiUrl = env.EMBEDDING_API_URL || 'http://localhost:8000';
	}

	/**
	 * Process a file through the complete ingestion pipeline
	 */
	async processFile(
		file: File,
		userId: string
	): Promise<{ documentId: string; chunkCount: number; embeddingCount: number }> {
		try {
			// 1. Parse the file to extract content
			const parsedFile = await FileParser.parseFile(file);
			
			// 2. Process the parsed content
			return await this.processDocument(
				parsedFile.content,
				parsedFile.metadata,
				userId
			);
		} catch (error) {
			console.error('File processing failed:', error);
			throw new Error(`File processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}

	/**
	 * Process a text document through the complete ingestion pipeline
	 */
	async processDocument(
		content: string,
		metadata: DocumentMetadata,
		userId: string
	): Promise<{ documentId: string; chunkCount: number; embeddingCount: number }> {
		// Generate the id early so it's available in catch blocks
		const documentId = nanoid();
		try {
			// 1. Create document record
            await db.insert(documents).values({
                id: documentId,
                userId,
                fileName: metadata.fileName,
                content: content,
                filePath: metadata.fileName, // storing name as path for .txt uploads
                fileSize: metadata.fileSize,
                mimeType: metadata.mimeType,
                uploadedAt: metadata.uploadedAt,
                status: 'processing',
                createdAt: metadata.uploadedAt,
                updatedAt: metadata.uploadedAt
            });

			// 2. Chunk the document
			const documentChunks = this.chunkDocument(content, documentId);
			
			// 3. Store chunks
			await db.insert(chunks).values(documentChunks);

			// 4. Generate embeddings for each chunk
			const embeddingData: EmbeddingData[] = [];
			for (const chunk of documentChunks) {
				try {
                    const vector = await this.generateEmbedding(chunk.content);
                    embeddingData.push({
                        id: nanoid(),
                        chunkId: chunk.id,
                        vector,
                        modelName: 'all-MiniLM-L6-v2',
                        modelVersion: '1'
                    } as any);
				} catch (error) {
					console.error(`Failed to generate embedding for chunk ${chunk.id}:`, error);
					// Continue with other chunks even if one fails
				}
			}

			// 5. Store embeddings
            if (embeddingData.length > 0) {
                // If pgvector is not available locally, store vector as string
                try {
                    await db.insert(embeddings).values(embeddingData as any);
                } catch (e) {
                    console.warn('Embedding insert failed with native vector type, falling back to text storage');
                    const fallback = embeddingData.map((e) => ({
                        ...e,
                        vector: JSON.stringify(e.vector)
                    })) as any;
                    await db.insert(embeddings).values(fallback);
                }
            }

			// 6. Update document status
			await db.update(documents)
                .set({ 
                    status: 'processed',
                    processedAt: new Date(),
                    updatedAt: new Date()
                })
				.where(eq(documents.id, documentId));

			return {
				documentId,
				chunkCount: documentChunks.length,
				embeddingCount: embeddingData.length
			};

		} catch (error) {
			console.error('Document processing failed:', error);
			
			// Update document status to error
			try {
                await db.update(documents)
                    .set({ 
                        status: 'error',
                        updatedAt: new Date()
                    })
                    .where(eq(documents.id, documentId));
			} catch (updateError) {
				console.error('Failed to update document status:', updateError);
			}
			
			throw new Error(`Document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}

	/**
	 * Chunk a document into smaller, contextually rich pieces
	 */
	private chunkDocument(content: string, documentId: string): ChunkData[] {
		const chunks: ChunkData[] = [];
		
		// Configuration for chunking
		const CHUNK_SIZE = 1000; // characters per chunk
		const OVERLAP_SIZE = 200; // characters to overlap between chunks
		
		let startPos = 0;
		let chunkIndex = 0;
		
		while (startPos < content.length) {
			let endPos = Math.min(startPos + CHUNK_SIZE, content.length);
			
			// Try to break at sentence boundaries
			if (endPos < content.length) {
				const lastSentenceEnd = content.lastIndexOf('.', endPos);
				const lastQuestionEnd = content.lastIndexOf('?', endPos);
				const lastExclamationEnd = content.lastIndexOf('!', endPos);
				
				const lastBreak = Math.max(lastSentenceEnd, lastQuestionEnd, lastExclamationEnd);
				
				// If we found a sentence boundary within reasonable distance, use it
				if (lastBreak > startPos + CHUNK_SIZE * 0.5) {
					endPos = lastBreak + 1;
				}
			}
			
			const chunkContent = content.slice(startPos, endPos).trim();
			
			if (chunkContent.length > 0) {
				chunks.push({
					id: nanoid(),
					documentId,
					content: chunkContent,
					chunkIndex,
					startPosition: startPos,
					endPosition: endPos,
					tokenCount: this.estimateTokenCount(chunkContent)
				});
				
				chunkIndex++;
			}
			
			// Move start position with overlap
			startPos = Math.max(endPos - OVERLAP_SIZE, startPos + 1);
		}
		
		return chunks;
	}

	/**
	 * Generate embedding for a text chunk using the embedding service
	 */
	private async generateEmbedding(text: string): Promise<number[]> {
		try {
			const response = await fetch(`${this.embeddingApiUrl}/embed`, {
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
			
			if (!data.embeddings || !Array.isArray(data.embeddings) || data.embeddings.length === 0) {
				throw new Error('Invalid embedding response format');
			}

			return data.embeddings[0];
		} catch (error) {
			console.error('Failed to generate embedding:', error);
			throw new Error(`Embedding generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}

	/**
	 * Estimate token count for a text (rough approximation)
	 */
	private estimateTokenCount(text: string): number {
		// Rough approximation: 1 token ≈ 4 characters for English text
		return Math.ceil(text.length / 4);
	}

	/**
	 * Get document processing status
	 */
	async getDocumentStatus(documentId: string): Promise<{
		status: string;
		chunkCount: number;
		embeddingCount: number;
		processedAt?: Date;
	}> {
		const document = await db.select()
			.from(documents)
			.where(eq(documents.id, documentId))
			.limit(1);

		if (document.length === 0) {
			throw new Error('Document not found');
		}

		const chunkCount = await db.select({ count: sql<number>`count(*)` })
			.from(chunks)
			.where(eq(chunks.documentId, documentId));

		const embeddingCount = await db.select({ count: sql<number>`count(*)` })
			.from(embeddings)
			.innerJoin(chunks, eq(embeddings.chunkId, chunks.id))
			.where(eq(chunks.documentId, documentId));

		return {
			status: document[0].status || 'unknown',
			chunkCount: chunkCount[0]?.count || 0,
			embeddingCount: embeddingCount[0]?.count || 0,
			processedAt: document[0].processedAt
		};
	}

	/**
	 * Search for similar documents using vector similarity
	 */
	async searchSimilarDocuments(
		queryText: string,
		userId: string,
		limit: number = 10
	): Promise<Array<{
		documentId: string;
		fileName: string;
		chunkContent: string;
		chunkIndex: number;
		similarity: number;
	}>> {
		try {
			// Generate embedding for query
			const queryEmbedding = await this.generateEmbedding(queryText);
			
			// Format the embedding array as a PostgreSQL vector string
			const vectorString = `[${queryEmbedding.join(',')}]`;

			// Check if user is admin - if so, allow access to all documents
			const user = await db.select({ role: users.role })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1);

			const isAdmin = user.length > 0 && user[0].role === 'admin';

			// Search for similar chunks using vector similarity
			const results = await db.select({
				documentId: chunks.documentId,
				fileName: documents.fileName,
				chunkContent: chunks.content,
				chunkIndex: chunks.chunkIndex,
				similarity: sql<number>`1 - (${embeddings.vector} <-> ${vectorString}::vector)`
			})
			.from(embeddings)
			.innerJoin(chunks, eq(embeddings.chunkId, chunks.id))
			.innerJoin(documents, eq(chunks.documentId, documents.id))
			.where(isAdmin ? sql`1=1` : eq(documents.userId, userId))
			.orderBy(sql`${embeddings.vector} <-> ${vectorString}::vector`)
			.limit(limit);

			return results;
		} catch (error) {
			console.error('Similarity search failed:', error);
			throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}
}

// Export singleton instance
export const documentProcessor = new DocumentProcessingService();
