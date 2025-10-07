import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { eq, inArray } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import type { RequestHandler } from './$types';

// Check what's in the database
export const GET: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		
		// Get all conversations for this user
		const userConversations = await db.select()
			.from(conversations)
			.where(eq(conversations.userId, user.id));
		
		// Get all messages for this user's conversations
		const conversationIds = userConversations.map(c => c.id);
		let userMessages = [];
		if (conversationIds.length > 0) {
			userMessages = await db.select()
				.from(messages)
				.where(inArray(messages.conversationId, conversationIds));
		}
		
		return json({ 
			conversations: userConversations,
			messages: userMessages,
			conversationCount: userConversations.length,
			messageCount: userMessages.length
		});
	} catch (error) {
		console.error('Error checking conversations:', error);
		return json({ error: 'Failed to check conversations' }, { status: 500 });
	}
};

// Delete all conversations for this user
export const DELETE: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		
		// Get all conversations for this user
		const userConversations = await db.select()
			.from(conversations)
			.where(eq(conversations.userId, user.id));
		
		const conversationIds = userConversations.map(c => c.id);
		
		// Delete all messages first
		if (conversationIds.length > 0) {
			await db.delete(messages)
				.where(inArray(messages.conversationId, conversationIds));
		}
		
		// Delete all conversations
		await db.delete(conversations)
			.where(eq(conversations.userId, user.id));
		
		return json({ 
			message: 'All conversations deleted successfully',
			deletedConversations: userConversations.length,
			deletedMessages: conversationIds.length
		});
	} catch (error) {
		console.error('Error deleting conversations:', error);
		return json({ error: 'Failed to delete conversations' }, { status: 500 });
	}
};
