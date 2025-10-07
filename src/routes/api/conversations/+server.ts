import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { eq, desc } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';

// Get all conversations for the user
export const GET: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		
		const userConversations = await db.select()
			.from(conversations)
			.where(eq(conversations.userId, user.id))
			.orderBy(desc(conversations.updatedAt));
		
		return json({ conversations: userConversations });
	} catch (error) {
		console.error('Error fetching conversations:', error);
		return json({ error: 'Failed to fetch conversations' }, { status: 500 });
	}
};

// Create a new conversation
export const POST: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const { title } = await event.request.json();
		
		const conversationId = nanoid();
		
		await db.insert(conversations).values({
			id: conversationId,
			userId: user.id,
			title: title || 'New Chat',
			createdAt: new Date(),
			updatedAt: new Date()
		});
		
		return json({ 
			conversation: { 
				id: conversationId, 
				title: title || 'New Chat',
				userId: user.id,
				createdAt: new Date(),
				updatedAt: new Date()
			} 
		});
	} catch (error) {
		console.error('Error creating conversation:', error);
		return json({ error: 'Failed to create conversation' }, { status: 500 });
	}
};
