/**
 * Document Management API Endpoints
 * Handles document listing, status checking, and management
 */

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { documentProcessor } from '$lib/documentProcessor';
import { db } from '$lib/db';
import { documents, chunks, embeddings } from '$lib/schema';
import { eq, sql, desc } from 'drizzle-orm';

export const GET: RequestHandler = async ({ url, locals }) => {
	try {
		// Check authentication
		const session = await locals.auth();
		if (!session?.user?.id) {
			throw error(401, 'Authentication required');
		}

		const documentId = url.searchParams.get('id');
		
		if (documentId) {
			// Get specific document status
			const status = await documentProcessor.getDocumentStatus(documentId);
			
			// Get document details
			const document = await db.select()
				.from(documents)
				.where(eq(documents.id, documentId))
				.limit(1);

			if (document.length === 0) {
				throw error(404, 'Document not found');
			}

			// Verify ownership
			if (document[0].userId !== session.user.id) {
				throw error(403, 'Access denied');
			}

			return json({
				success: true,
				document: {
					id: document[0].id,
					fileName: document[0].fileName,
					fileSize: document[0].fileSize,
					mimeType: document[0].mimeType,
					status: status.status,
					chunkCount: status.chunkCount,
					embeddingCount: status.embeddingCount,
					createdAt: document[0].createdAt,
					processedAt: status.processedAt
				}
			});
		} else {
			// List all documents for the user
			const userDocuments = await db.select({
				id: documents.id,
				fileName: documents.fileName,
				fileSize: documents.fileSize,
				mimeType: documents.mimeType,
				status: documents.status,
				createdAt: documents.createdAt,
				processedAt: documents.processedAt,
				chunkCount: sql<number>`COALESCE((
					SELECT COUNT(*) 
					FROM chunks 
					WHERE chunks."documentId" = documents.id
				), 0)`,
				embeddingCount: sql<number>`COALESCE((
					SELECT COUNT(*) 
					FROM embeddings 
					INNER JOIN chunks ON embeddings."chunkId" = chunks.id 
					WHERE chunks."documentId" = documents.id
				), 0)`
			})
			.from(documents)
			.where(eq(documents.userId, session.user.id))
			.orderBy(desc(documents.createdAt));

			return json({
				success: true,
				documents: userDocuments
			});
		}

	} catch (err) {
		console.error('Document retrieval error:', err);
		
		if (err instanceof Error && err.message.includes('Authentication required')) {
			throw error(401, 'Authentication required');
		}
		
		if (err instanceof Error && err.message.includes('Document not found')) {
			throw error(404, 'Document not found');
		}
		
		if (err instanceof Error && err.message.includes('Access denied')) {
			throw error(403, 'Access denied');
		}

		throw error(500, 'Failed to retrieve documents');
	}
};

export const DELETE: RequestHandler = async ({ url, locals }) => {
	try {
		// Check authentication
		const session = await locals.auth();
		if (!session?.user?.id) {
			throw error(401, 'Authentication required');
		}

		const documentId = url.searchParams.get('id');
		
		if (!documentId) {
			throw error(400, 'Document ID required');
		}

		// Verify document exists and user owns it
		const document = await db.select()
			.from(documents)
			.where(eq(documents.id, documentId))
			.limit(1);

		if (document.length === 0) {
			throw error(404, 'Document not found');
		}

		if (document[0].userId !== session.user.id) {
			throw error(403, 'Access denied');
		}

		// Delete document (cascades to chunks and embeddings)
		await db.delete(documents).where(eq(documents.id, documentId));

		return json({
			success: true,
			message: 'Document deleted successfully'
		});

	} catch (err) {
		console.error('Document deletion error:', err);
		
		if (err instanceof Error && err.message.includes('Authentication required')) {
			throw error(401, 'Authentication required');
		}
		
		if (err instanceof Error && err.message.includes('Document ID required')) {
			throw error(400, 'Document ID required');
		}
		
		if (err instanceof Error && err.message.includes('Document not found')) {
			throw error(404, 'Document not found');
		}
		
		if (err instanceof Error && err.message.includes('Access denied')) {
			throw error(403, 'Access denied');
		}

		throw error(500, 'Failed to delete document');
	}
};
