import { json } from '@sveltejs/kit';
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { requireAuth } from '$lib/auth-middleware';
import { env } from '$lib/env';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	try {
		// Require authentication
		const user = await requireAuth(event);
		
		// Check if Gemini API key is configured
		if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
			return json({ 
				error: 'AI service not configured. Please contact administrator.' 
			}, { status: 503 });
		}

		const { messages: messageHistory, conversationId, newMessage, isResend } = await event.request.json();

		if (!messageHistory || !Array.isArray(messageHistory)) {
			return json({ 
				error: 'Invalid request format. Messages array is required.' 
			}, { status: 400 });
		}

		console.log(`🤖 Chat request from user ${user.email}:`, { 
			messageCount: messageHistory.length,
			conversationId: conversationId || 'new',
			lastMessage: messageHistory[messageHistory.length - 1]?.content?.substring(0, 100) + '...'
		});

		// Configure Gemini with API key
		const model = google('gemini-2.0-flash-exp');

		// Generate response (non-streaming for now)
		const result = await generateText({
			model,
			messages: messageHistory,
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

		// Save the user's message (only if it's not a resend)
		if (newMessage && !isResend) {
			await db.insert(messages).values({
				id: nanoid(),
				conversationId: currentConversationId,
				role: 'user',
				content: newMessage,
				createdAt: new Date()
			});
		}

		// Save the AI's response
		await db.insert(messages).values({
			id: nanoid(),
			conversationId: currentConversationId,
			role: 'assistant',
			content: result.text,
			createdAt: new Date()
		});

		// Update conversation's updatedAt timestamp
		await db.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, currentConversationId));

		console.log(`✅ Messages saved to conversation: ${currentConversationId}`);

		// Return the response as JSON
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
