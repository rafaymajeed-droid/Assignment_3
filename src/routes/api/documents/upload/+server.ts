/**
 * Document Upload API Endpoint
 * Handles file uploads and document processing
 */

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { documentProcessor, type DocumentMetadata } from '$lib/documentProcessor';
import { requireAuth } from '$lib/auth-middleware';

export const POST: RequestHandler = async (event) => {
	try {
		// Require authentication
		const user = await requireAuth(event);

		// Parse multipart form data
		const formData = await event.request.formData();
		const file = formData.get('file') as File;
		
		if (!file) {
			throw error(400, 'No file provided');
		}

		// Strictly allow only .txt files
		const supportedTypes = ['text/plain'];
		const supportedExtensions = ['.txt'];
		const fileName = file.name.toLowerCase();
		
		if (!supportedTypes.includes(file.type) && !supportedExtensions.some(ext => fileName.endsWith(ext))) {
			throw error(400, 'Only .txt files are supported');
		}

		// Validate file size (max 10MB)
		const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
		if (file.size > MAX_FILE_SIZE) {
			throw error(400, 'File size too large. Maximum size is 10MB');
		}

		// Read file content based on file type
		let content: string;
		
		if (file.type === 'text/plain' || fileName.endsWith('.txt')) {
			content = await file.text();
		} else {
			throw error(400, 'Only .txt files are supported');
		}
		
		if (!content.trim()) {
			throw error(400, 'File is empty or contains no readable text');
		}

		// Prepare document metadata
		const metadata: DocumentMetadata = {
			fileName: file.name,
			fileSize: file.size,
			mimeType: 'text/plain',
			uploadedAt: new Date()
		};

		// Process the document
		const result = await documentProcessor.processDocument(
			content,
			metadata,
			user.id
		);

		return json({
			success: true,
			documentId: result.documentId,
			fileName: metadata.fileName,
			fileSize: metadata.fileSize,
			chunkCount: result.chunkCount,
			embeddingCount: result.embeddingCount,
			message: 'Document processed successfully'
		});

	} catch (err) {
		console.error('Document upload error:', err);
		
		if (err instanceof Error && err.message.includes('Authentication required')) {
			throw error(401, 'Authentication required');
		}
		
		if (err instanceof Error && err.message.includes('No file provided')) {
			throw error(400, 'No file provided');
		}
		
		if (err instanceof Error && err.message.includes('Only .txt files are supported')) {
			throw error(400, 'Only .txt files are supported');
		}
		
		if (err instanceof Error && err.message.includes('File size too large')) {
			throw error(400, 'File size too large. Maximum size is 10MB');
		}
		
		if (err instanceof Error && err.message.includes('File is empty')) {
			throw error(400, 'File is empty or contains no readable text');
		}

		throw error(500, 'Failed to process document');
	}
};
