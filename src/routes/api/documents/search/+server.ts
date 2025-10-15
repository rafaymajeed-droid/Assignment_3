/**
 * Document Search API Endpoint
 * Handles vector similarity search across user documents
 */

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { documentProcessor } from '$lib/documentProcessor';

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		// Check authentication
		const session = await locals.auth();
		if (!session?.user?.id) {
			throw error(401, 'Authentication required');
		}

		// Parse request body
		const body = await request.json();
		const { query, limit = 10 } = body;

		if (!query || typeof query !== 'string' || query.trim().length === 0) {
			throw error(400, 'Search query is required');
		}

		if (typeof limit !== 'number' || limit < 1 || limit > 50) {
			throw error(400, 'Limit must be a number between 1 and 50');
		}

		// Perform similarity search
		const results = await documentProcessor.searchSimilarDocuments(
			query.trim(),
			session.user.id,
			limit
		);

		return json({
			success: true,
			query: query.trim(),
			results: results.map(result => ({
				documentId: result.documentId,
				fileName: result.fileName,
				chunkContent: result.chunkContent,
				chunkIndex: result.chunkIndex,
				similarity: Math.round(result.similarity * 100) / 100 // Round to 2 decimal places
			})),
			totalResults: results.length
		});

	} catch (err) {
		console.error('Document search error:', err);
		
		if (err instanceof Error && err.message.includes('Authentication required')) {
			throw error(401, 'Authentication required');
		}
		
		if (err instanceof Error && err.message.includes('Search query is required')) {
			throw error(400, 'Search query is required');
		}
		
		if (err instanceof Error && err.message.includes('Limit must be a number')) {
			throw error(400, 'Limit must be a number between 1 and 50');
		}

		throw error(500, 'Search failed');
	}
};
