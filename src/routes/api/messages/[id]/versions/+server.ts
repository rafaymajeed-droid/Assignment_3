import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { messages } from '$lib/schema';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	try {
		// Require authentication
		const user = await requireAuth(event);
		
		const messageId = event.params.id;

		// Get the message to find its version group
		const message = await db
			.select()
			.from(messages)
			.where(eq(messages.id, messageId))
			.then(res => res[0]);

		if (!message) {
			return json({ error: 'Message not found' }, { status: 404 });
		}

		// Get all versions of this message
		const versions = await db
			.select()
			.from(messages)
			.where(eq(messages.versionGroupId, message.versionGroupId))
			.orderBy(asc(messages.versionNumber));

		return json({ versions });

	} catch (error) {
		console.error('Get versions error:', error);
		return json({ 
			error: 'Failed to get versions',
			details: error instanceof Error ? error.message : 'Unknown error'
		}, { status: 500 });
	}
};

export const POST: RequestHandler = async (event) => {
	try {
		// Require authentication
		const user = await requireAuth(event);
		
		const messageId = event.params.id;
		const { targetMessageId, direction } = await event.request.json();

		// Get the current message
		const currentMessage = await db
			.select()
			.from(messages)
			.where(eq(messages.id, messageId))
			.then(res => res[0]);

		if (!currentMessage) {
			return json({ error: 'Message not found' }, { status: 404 });
		}

		// Check if this is the first message in the conversation
		const firstMessage = await db.select()
			.from(messages)
			.where(and(
				eq(messages.conversationId, currentMessage.conversationId),
				eq(messages.isActive, true)
			))
			.orderBy(messages.createdAt)
			.limit(1)
			.then(res => res[0]);

		if (firstMessage && firstMessage.id === currentMessage.id) {
			return json({ error: 'Cannot switch versions of the first message' }, { status: 400 });
		}

		let targetMessage;

		if (targetMessageId) {
			// Switch to specific version
			targetMessage = await db
				.select()
				.from(messages)
				.where(eq(messages.id, targetMessageId))
				.then(res => res[0]);
		} else if (direction) {
			// Get all versions and find adjacent one
			const allVersions = await db
				.select()
				.from(messages)
				.where(eq(messages.versionGroupId, currentMessage.versionGroupId))
				.orderBy(asc(messages.versionNumber));

			const currentIndex = allVersions.findIndex(v => v.id === currentMessage.id);
			
			if (direction === 'next' && currentIndex < allVersions.length - 1) {
				targetMessage = allVersions[currentIndex + 1];
			} else if (direction === 'prev' && currentIndex > 0) {
				targetMessage = allVersions[currentIndex - 1];
			}
		} else {
			return json({ error: 'Either targetMessageId or direction is required' }, { status: 400 });
		}

        // If no adjacent version exists, treat as no-op and keep current active version
        if (!targetMessage) {
            return json({ 
                success: true,
                switchedTo: currentMessage,
                info: 'No adjacent version; staying on current message'
            });
        }

		// 1) Deactivate current subtree (current message and all descendants)
		await db.execute(sql`
			WITH RECURSIVE to_deactivate AS (
				SELECT id FROM messages WHERE id = ${currentMessage.id}
				UNION ALL
				SELECT m.id FROM messages m
				JOIN to_deactivate td ON m."parentId" = td.id
			)
			UPDATE messages SET "isActive" = false WHERE id IN (SELECT id FROM to_deactivate);
		`);

		// 2) Ensure only the target version is active within its version group
		await db.execute(sql`
			UPDATE messages 
			SET "isActive" = false 
			WHERE "versionGroupId" = ${targetMessage.versionGroupId} AND id <> ${targetMessage.id};
		`);

		// 3) Activate the target message and its newest-child chain downstream
		await db.execute(sql`
			WITH RECURSIVE chain AS (
				SELECT id FROM messages WHERE id = ${targetMessage.id}
				UNION ALL
				SELECT next_child.id
				FROM chain ch
				JOIN LATERAL (
					SELECT id 
					FROM messages 
					WHERE "parentId" = ch.id
					ORDER BY "createdAt" DESC, "versionNumber" DESC, id DESC
					LIMIT 1
				) next_child ON true
			)
			UPDATE messages SET "isActive" = true WHERE id IN (SELECT id FROM chain);
		`);

		return json({ 
			success: true,
			switchedTo: targetMessage
		});

	} catch (error) {
		console.error('Switch version error:', error);
		return json({ 
			error: 'Failed to switch version',
			details: error instanceof Error ? error.message : 'Unknown error'
		}, { status: 500 });
	}
};
