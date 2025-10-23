import { json } from '@sveltejs/kit';
import { google } from '@ai-sdk/google';
import { generateText, streamText } from 'ai';
import { requireAuth } from '$lib/auth-middleware';
import { env } from '$lib/env';
import { db } from '$lib/db';
import { conversations, messages, chunks, documents } from '$lib/schema';
import { documentProcessor } from '$lib/documentProcessor';
import { eq, and, desc, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	try {
		// Require authentication
		const user = await requireAuth(event);
		
		// Check if Gemini API key is configured
		if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
			console.error('❌ No Gemini API key found in environment');
			return json({ 
				error: 'AI service not configured. Please contact administrator.' 
			}, { status: 503 });
		}

        const { messages: messageHistory, conversationId, newMessage, isResend, documentId } = await event.request.json();

		if (!messageHistory || !Array.isArray(messageHistory)) {
			return json({ 
				error: 'Invalid request format. Messages array is required.' 
			}, { status: 400 });
		}

		const url = new URL(event.request.url);
		const useStream = url.searchParams.get('stream') === '1';

		// Set the API key as a global environment variable for the Google AI SDK
		process.env.GOOGLE_GENERATIVE_AI_API_KEY = env.GOOGLE_GENERATIVE_AI_API_KEY;
		
		// Configure Gemini with API key
		const model = google('gemini-2.0-flash-exp');

		// Handle conversation and message storage
		let currentConversationId = conversationId;
		
		// If no conversation ID provided, create a new conversation
		if (!currentConversationId) {
			const title = newMessage ? newMessage.substring(0, 50) + (newMessage.length > 50 ? '...' : '') : 'New Chat';
			currentConversationId = nanoid();
			
			await db.insert(conversations).values({
				id: currentConversationId,
				userId: user.id,
				title,
				createdAt: new Date(),
				updatedAt: new Date()
			});
		}

		// Get the last active message to set as parent
		const lastMessage = await db
			.select()
			.from(messages)
			.where(
				and(
					eq(messages.conversationId, currentConversationId),
					eq(messages.isActive, true)
				)
			)
			.orderBy(desc(messages.createdAt))
			.limit(1)
			.then(res => res[0]);

		// Save the user's message (only if it's not a resend)
		let userMessageId: { id: string } | null = null;
		if (newMessage && !isResend) {
			[userMessageId] = await db.insert(messages).values({
				id: nanoid(),
				conversationId: currentConversationId,
				role: 'user',
				content: newMessage,
				parentId: lastMessage?.id || null,
				versionNumber: 1,
				isEdited: false,
				isActive: true,
				createdAt: new Date(),
				updatedAt: new Date()
			}).returning({ id: messages.id });
		}

        // If a documentId was provided, retrieve top similar chunks and prepend as context
        let contextSystemMessage: string | null = null;
        if (documentId && newMessage) {
            try {
                const results = await documentProcessor.searchSimilarDocuments(newMessage, user.id, 5);
                const topForDocument = results.filter(r => r.documentId === documentId);
                let contextLines = topForDocument.map((r) => r.chunkContent);

                // Limit to top 3 for concise internal context
                contextLines = contextLines.slice(0, 3);

                // Fallback when no relevant chunks are found (e.g., user says "read this file")
                if (contextLines.length === 0) {
                    const fallback = await db.select({
                        chunkContent: chunks.content,
                        chunkIndex: chunks.chunkIndex
                    })
                    .from(chunks)
                    .where(eq(chunks.documentId, documentId))
                    .orderBy(chunks.chunkIndex)
                    .limit(3);

                    contextLines = fallback.map((r) => r.chunkContent);
                }

                if (contextLines.length > 0) {
                    contextSystemMessage = `Use ONLY the following retrieved context from the user's document (id ${documentId}) when answering. If the answer is not in this context, say you don't have enough information. Do not include a Sources section or cite chunks in your answer.\n\n${contextLines.join('\n\n')}`;
                }
            } catch (e) {
                console.warn('RAG similarity search failed; proceeding without document context');
            }
        }

        if (useStream) {
			// Stream the AI response as NDJSON chunks and save at the end
			const stream = new ReadableStream({
				async start(controller) {
					try {
            const result = await streamText({
							model,
				messages: [
                    ...(contextSystemMessage ? [{ role: 'system', content: contextSystemMessage }] : []),
						...messageHistory
					],
							system: `You are a helpful AI assistant integrated into a user authentication system.
						Be friendly, helpful, and professional. Keep responses concise but informative.
						If asked about the system, you can mention it's a secure authentication platform with OAuth support.
						Use proper markdown formatting for lists, code, and tables.`
						});

						let fullResponse = '';
						for await (const delta of result.textStream) {
							if (!delta) continue;
							fullResponse += delta;
							// Emit character-wise chunks to mimic typing
							for (const ch of delta) {
								const data = JSON.stringify({ type: 'chunk', content: ch, timestamp: new Date().toISOString() }) + '\n';
								controller.enqueue(new TextEncoder().encode(data));
							}
						}

						// Save assistant message when complete
						if (fullResponse) {
							await db.insert(messages).values({
								id: nanoid(),
								conversationId: currentConversationId,
								role: 'assistant',
								content: fullResponse,
								parentId: userMessageId?.id || lastMessage?.id || null,
								versionNumber: 1,
								isEdited: false,
								isActive: true,
								createdAt: new Date(),
								updatedAt: new Date()
							});
						}

						// Touch conversation
						await db.update(conversations)
							.set({ updatedAt: new Date() })
							.where(eq(conversations.id, currentConversationId));

						const completion = JSON.stringify({ type: 'complete', conversationId: currentConversationId, timestamp: new Date().toISOString() }) + '\n';
						controller.enqueue(new TextEncoder().encode(completion));
						controller.close();
					} catch (err: any) {
						console.error('Streaming error:', err);
						const errorData = JSON.stringify({ type: 'error', error: 'Failed to generate response', details: err?.message }) + '\n';
						controller.enqueue(new TextEncoder().encode(errorData));
						controller.close();
					}
				}
			});

			return new Response(stream, {
				headers: {
					'Content-Type': 'text/plain; charset=utf-8',
					'Cache-Control': 'no-cache',
					'Connection': 'keep-alive',
					'Transfer-Encoding': 'chunked'
				}
			});
		}

        // Fallback: non-streaming JSON response (current behavior)
        const result = await generateText({
			model,
			messages: [
                ...(contextSystemMessage ? [{ role: 'system', content: contextSystemMessage }] : []),
				...messageHistory
			],
			system: `You are a helpful AI assistant integrated into a user authentication system. 
		Be friendly, helpful, and professional. Keep responses concise but informative.
		If asked about the system, you can mention it's a secure authentication platform with OAuth support.
		
		IMPORTANT FORMATTING RULES:
		- When creating tables, use proper markdown table format with | separators
		- Always make table headers bold using **text** syntax
		- Use **bold** for important headings, key terms, and emphasis
		- Use proper markdown formatting for lists, code, and other elements
		- Ensure tables are properly formatted and readable
		- When users ask for tables, create well-structured markdown tables with clear headers`,
		});

		// Save the AI's response (non-stream mode)
		await db.insert(messages).values({
			id: nanoid(),
			conversationId: currentConversationId,
			role: 'assistant',
			content: result.text,
			parentId: userMessageId?.id || lastMessage?.id || null,
			versionNumber: 1,
			isEdited: false,
			isActive: true,
			createdAt: new Date(),
			updatedAt: new Date()
		});

		// Update conversation's updatedAt timestamp
		await db.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, currentConversationId));

		return json({ 
			response: result.text,
			conversationId: currentConversationId,
			success: true
		});
		
	} catch (error) {
		console.error('Chat API error:', error);
		
		// Handle specific error types
		if (error instanceof Error) {
			if (error.message.includes('API key')) {
				return json({ 
					error: 'AI service configuration error. Please contact administrator.' 
				}, { status: 503 });
			}
			if (error.message.includes('quota') || error.message.includes('limit')) {
				return json({ 
					error: 'AI service temporarily unavailable. Please try again later.' 
				}, { status: 429 });
			}
		}
		
		return json({ 
			error: 'An error occurred while processing your request. Please try again.' 
		}, { status: 500 });
	}
};
