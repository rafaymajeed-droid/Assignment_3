import { json } from '@sveltejs/kit';
import { google } from '@ai-sdk/google';
import { generateText, streamText } from 'ai';
import { requireAuth } from '$lib/auth-middleware';
import { env } from '$lib/env';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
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

		console.log(`🤖 Chat request from user ${user.email}:`, { 
			messageCount: messageHistory.length,
			conversationId: conversationId || 'new',
			lastMessage: messageHistory[messageHistory.length - 1]?.content?.substring(0, 100) + '...',
			useStream
		});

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
			
			console.log(`✅ Created new conversation: ${currentConversationId}`);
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

		if (useStream) {
			// Stream the AI response as NDJSON chunks and save at the end
			const stream = new ReadableStream({
				async start(controller) {
					try {
			const result = await streamText({
							model,
				messages: [
					...(documentId ? [{ role: 'system', content: `Only use the user's uploaded document with id ${documentId} as the primary source. If the user asks about the file, operate strictly on its contents.` }] : []),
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
				...(documentId ? [{ role: 'system', content: `Only use the user's uploaded document with id ${documentId} as the primary source. If the user asks about the file, operate strictly on its contents.` }] : []),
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

		console.log('✅ AI response generated successfully');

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

		console.log(`✅ Messages saved to conversation: ${currentConversationId}`);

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
