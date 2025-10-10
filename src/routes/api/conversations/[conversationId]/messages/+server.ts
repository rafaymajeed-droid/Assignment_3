import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { messages, conversations } from '$lib/schema';
import { eq, and, desc } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';

// Get messages for a specific conversation
export const GET: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const conversationId = event.params.conversationId;
		
		if (!conversationId) {
			return json({ error: 'Conversation ID is required' }, { status: 400 });
		}
		
		// Verify the conversation belongs to the user
		const conversation = await db.select()
			.from(conversations)
			.where(and(
				eq(conversations.id, conversationId),
				eq(conversations.userId, user.id)
			))
			.limit(1);
		
		if (conversation.length === 0) {
			return json({ error: 'Conversation not found' }, { status: 404 });
		}
		
		// Get messages for the conversation (only active messages)
		const conversationMessages = await db.select()
			.from(messages)
			.where(and(
				eq(messages.conversationId, conversationId),
				eq(messages.isActive, true)
			))
			.orderBy(messages.createdAt);
		
		return json({ 
			conversation: conversation[0],
			messages: conversationMessages 
		});
	} catch (error) {
		console.error('Error fetching messages:', error);
		return json({ error: 'Failed to fetch messages' }, { status: 500 });
	}
};

// Add a message to a conversation
export const POST: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const conversationId = event.params.conversationId;
		const { role, content } = await event.request.json();
		
		if (!conversationId) {
			return json({ error: 'Conversation ID is required' }, { status: 400 });
		}
		
		if (!role || !content) {
			return json({ error: 'Role and content are required' }, { status: 400 });
		}
		
		// Verify the conversation belongs to the user
		const conversation = await db.select()
			.from(conversations)
			.where(and(
				eq(conversations.id, conversationId),
				eq(conversations.userId, user.id)
			))
			.limit(1);
		
		if (conversation.length === 0) {
			return json({ error: 'Conversation not found' }, { status: 404 });
		}
		
		// Create the message
		const messageId = nanoid();
		await db.insert(messages).values({
			id: messageId,
			conversationId,
			role,
			content,
			createdAt: new Date()
		});
		
		// Update conversation's updatedAt timestamp
		await db.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, conversationId));
		
		return json({ 
			message: { 
				id: messageId,
				conversationId,
				role,
				content,
				createdAt: new Date()
			} 
		});
	} catch (error) {
		console.error('Error adding message:', error);
		return json({ error: 'Failed to add message' }, { status: 500 });
	}
};
