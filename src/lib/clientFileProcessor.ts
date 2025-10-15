/**
 * Client-side File Processor
 * Handles file parsing and upload to server
 */

import { FileParser, type ParsedFile } from './fileParser';

export interface UploadResult {
	success: boolean;
	documentId?: string;
	chunkCount?: number;
	embeddingCount?: number;
	error?: string;
}

export class ClientFileProcessor {
	/**
	 * Process a file and upload it to the server
	 */
	async processFile(file: File, userId: string): Promise<UploadResult> {
		try {
			// 1. Parse the file to extract content
			const parsedFile = await FileParser.parseFile(file);
			
			// 2. Upload to server for processing
			const formData = new FormData();
			formData.append('file', file);
			formData.append('metadata', JSON.stringify(parsedFile.metadata));

			const response = await fetch('/api/documents/upload', {
				method: 'POST',
				body: formData,
				credentials: 'include' // Include authentication cookies
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Upload failed');
			}

			const result = await response.json();
			return {
				success: true,
				documentId: result.documentId,
				chunkCount: result.chunkCount,
				embeddingCount: result.embeddingCount
			};

		} catch (error) {
			console.error('File processing failed:', error);
			return {
				success: false,
				error: error instanceof Error ? error.message : 'Unknown error'
			};
		}
	}
}

export const clientFileProcessor = new ClientFileProcessor();
