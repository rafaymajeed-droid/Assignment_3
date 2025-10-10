import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/auth-middleware';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { eq, and } from 'drizzle-orm';

// Update a message
export const PUT: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const conversationId = event.params.conversationId;
		const messageId = event.params.messageId;
		const { content } = await event.request.json();
		
		if (!conversationId || !messageId) {
			return json({ error: 'Conversation ID and Message ID are required' }, { status: 400 });
		}
		
		if (!content || typeof content !== 'string') {
			return json({ error: 'Content is required and must be a string' }, { status: 400 });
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
		
		// Verify the message exists and belongs to this conversation
		const message = await db.select()
			.from(messages)
			.where(and(
				eq(messages.id, messageId),
				eq(messages.conversationId, conversationId)
			))
			.limit(1);
		
		if (message.length === 0) {
			return json({ error: 'Message not found' }, { status: 404 });
		}
		
		// Only allow editing user messages
		if (message[0].role !== 'user') {
			return json({ error: 'Only user messages can be edited' }, { status: 403 });
		}
		
        // Update the message
        await db.update(messages)
            .set({ content, isEdited: true, updatedAt: new Date() })
            .where(eq(messages.id, messageId));
		
		// Update conversation's updatedAt timestamp
		await db.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, conversationId));
		
        return json({ 
            success: true,
            message: { 
                id: messageId,
                conversationId,
                role: message[0].role,
                content,
                createdAt: message[0].createdAt,
                updatedAt: new Date(),
                isEdited: true
            } 
        });
	} catch (error) {
		console.error('Error updating message:', error);
		return json({ error: 'Failed to update message' }, { status: 500 });
	}
};

// Delete a message and all subsequent messages
export const DELETE: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const conversationId = event.params.conversationId;
		const messageId = event.params.messageId;
		
		if (!conversationId || !messageId) {
			return json({ error: 'Conversation ID and Message ID are required' }, { status: 400 });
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
		
		// Verify the message exists and belongs to this conversation
		const message = await db.select()
			.from(messages)
			.where(and(
				eq(messages.id, messageId),
				eq(messages.conversationId, conversationId)
			))
			.limit(1);
		
		if (message.length === 0) {
			return json({ error: 'Message not found' }, { status: 404 });
		}
		
		// Get all messages after this one (including this one)
		const allMessages = await db.select()
			.from(messages)
			.where(eq(messages.conversationId, conversationId))
			.orderBy(messages.createdAt);
		
		const messageIndex = allMessages.findIndex(msg => msg.id === messageId);
		if (messageIndex === -1) {
			return json({ error: 'Message not found in conversation' }, { status: 404 });
		}
		
		// Delete all messages from this point onwards
		const messagesToDelete = allMessages.slice(messageIndex);
		for (const msg of messagesToDelete) {
			await db.delete(messages).where(eq(messages.id, msg.id));
		}
		
		// Update conversation's updatedAt timestamp
		await db.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, conversationId));
		
		return json({ 
			success: true,
			deletedCount: messagesToDelete.length
		});
	} catch (error) {
		console.error('Error deleting messages:', error);
		return json({ error: 'Failed to delete messages' }, { status: 500 });
	}
};
