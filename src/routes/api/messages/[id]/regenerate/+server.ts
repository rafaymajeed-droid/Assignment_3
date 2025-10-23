import { json } from '@sveltejs/kit';
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import { env } from '$lib/env';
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

		const messageId = event.params.id;
		const userId = user.id;

		// Find the user message to regenerate response for
		const userMessage = await db
			.select()
			.from(messages)
			.where(
				and(
					eq(messages.id, messageId),
					eq(messages.role, 'user')
				)
			)
			.then(res => res[0]);

		if (!userMessage) {
			return json({ error: 'User message not found' }, { status: 404 });
		}

		// Verify the conversation belongs to the user
		const conversation = await db
			.select()
			.from(conversations)
			.where(
				and(
					eq(conversations.id, userMessage.conversationId),
					eq(conversations.userId, userId)
				)
			)
			.then(res => res[0]);

		if (!conversation) {
			return json({ error: 'Conversation not found' }, { status: 404 });
		}

        // Allow regenerating even for the first message to improve UX

		// Find existing assistant response to this user message (active)
        const existingAssistantMessage = await db
			.select()
			.from(messages)
			.where(
				and(
					eq(messages.parentId, userMessage.id),
					eq(messages.role, 'assistant'),
					eq(messages.isActive, true)
				)
			)
			.orderBy(desc(messages.createdAt))
			.then(res => res[0]);

		// Update conversation's updatedAt timestamp
		await db
			.update(conversations)
			.set({ updatedAt: new Date() })
			.where(eq(conversations.id, userMessage.conversationId));

		// Get active conversation context for AI
		const activeMessages = await db
			.select()
			.from(messages)
			.where(
				and(
					eq(messages.conversationId, userMessage.conversationId),
					eq(messages.isActive, true)
				)
			)
			.orderBy(asc(messages.createdAt));

		// Build history up to (but excluding) the target user message to ensure correct context
		const targetIndex = activeMessages.findIndex((m: any) => m.id === userMessage.id);
		const priorHistory = (targetIndex > 0 ? activeMessages.slice(0, targetIndex) : [])
			.map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

		// Use the same AI SDK and model as the main chat endpoint for consistency
		process.env.GOOGLE_GENERATIVE_AI_API_KEY = env.GOOGLE_GENERATIVE_AI_API_KEY;
		const model = google('gemini-2.0-flash-exp');

		let resultText = '';
		try {
			const result = await generateText({
				model,
				messages: [
					...priorHistory,
					{ role: 'user', content: userMessage.content }
				],
				system: `You are a helpful AI assistant integrated into a user authentication system.
			Be friendly, helpful, and professional. Keep responses concise but informative.`
			});
			resultText = result.text;
			console.log('✅ AI response generated successfully');
		} catch (aiErr) {
			console.warn('Primary AI generation failed, trying fallback:', aiErr);
			// Fallback: simple echo to avoid total failure
			resultText = 'Sorry, I could not regenerate a response right now. Please try again.';
		}

		// Save new assistant response as a branch/version
		let regeneratedAssistantReply = null;
		let deactivatedIds = [];
		
        if (existingAssistantMessage) {
			// Determine the version group and next version number
			const groupId = existingAssistantMessage.versionGroupId;
			const maxVersion = await db
				.select({ v: sql`MAX("versionNumber")`.as('v') })
				.from(messages)
				.where(eq(messages.versionGroupId, groupId))
				.then(res => (Array.isArray(res) ? res[0]?.v : res.rows?.[0]?.v) || 1);

			const nextVersionNumber = Number(maxVersion) + 1;

            // Deactivate all versions in this group and their descendants (robust CTE)
            const descendantsResult = await db.execute(sql`
                WITH RECURSIVE descendants AS (
                    SELECT id FROM messages WHERE "versionGroupId" = ${groupId}
                    UNION ALL
                    SELECT m.id FROM messages m
                    JOIN descendants d ON m."parentId" = d.id
                )
                UPDATE messages SET "isActive" = false WHERE id IN (SELECT id FROM descendants)
                RETURNING id;
            `);
            const descRows = Array.isArray(descendantsResult) ? descendantsResult : (descendantsResult as any).rows;
            deactivatedIds = descRows?.map((r: any) => r.id) || [];

            // Insert the new assistant reply into the same version group
			[regeneratedAssistantReply] = await db
				.insert(messages)
				.values({
					id: nanoid(),
					conversationId: userMessage.conversationId,
                    content: resultText,
					role: 'assistant',
					parentId: userMessage.id,
					versionGroupId: groupId,
					versionNumber: nextVersionNumber,
					isEdited: false,
					isActive: true,
					createdAt: new Date(),
					updatedAt: new Date()
				})
				.returning();
        } else {
            // No existing assistant version: create the first one with a new group
            [regeneratedAssistantReply] = await db
                .insert(messages)
                .values({
                    id: nanoid(),
                    conversationId: userMessage.conversationId,
                    content: resultText,
                    role: 'assistant',
                    parentId: userMessage.id,
                    versionNumber: 1,
                    isEdited: false,
                    isActive: true,
                    createdAt: new Date(),
                    updatedAt: new Date()
                })
                .returning();
        }

		return json({ 
			success: true,
			regeneratedAssistantReply,
			deactivatedMessages: deactivatedIds
		});

	} catch (error) {
		console.error('Regenerate response error:', error);
		return json({ 
			error: 'Failed to regenerate response',
			details: error instanceof Error ? error.message : 'Unknown error'
		}, { status: 500 });
	}
};
