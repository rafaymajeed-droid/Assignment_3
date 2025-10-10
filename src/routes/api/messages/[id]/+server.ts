import { json } from '@sveltejs/kit';
import { randomUUID } from 'crypto';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/auth-middleware';
import { db } from '$lib/db';
import { conversations, messages } from '$lib/schema';
import { and, asc, desc, eq, sql } from 'drizzle-orm';

// Edit a user message by creating a new version in the same version group (forking logic)
export const PATCH: RequestHandler = async (event) => {
    try {
        const user = await requireAuth(event);
        const messageId = event.params.id;
        const { content } = await event.request.json();

        if (!messageId) {
            return json({ error: 'Message ID is required' }, { status: 400 });
        }
        if (!content || typeof content !== 'string' || !content.trim()) {
            return json({ error: 'Content is required' }, { status: 400 });
        }

        // Load original message
        const originalMessage = await db
            .select()
            .from(messages)
            .where(eq(messages.id, messageId))
            .then((res) => res[0]);

        if (!originalMessage) {
            return json({ error: 'Message not found' }, { status: 404 });
        }

        // Only user messages are editable
        if (originalMessage.role !== 'user') {
            return json({ error: 'Only user messages can be edited' }, { status: 403 });
        }

        // Verify conversation ownership
        const conversation = await db
            .select()
            .from(conversations)
            .where(
                and(
                    eq(conversations.id, originalMessage.conversationId),
                    eq(conversations.userId, user.id)
                )
            )
            .then((res) => res[0]);

        if (!conversation) {
            return json({ error: 'Conversation not found' }, { status: 404 });
        }

        // Disallow editing the first message in the conversation (policy)
        const firstMessage = await db
            .select()
            .from(messages)
            .where(and(
                eq(messages.conversationId, originalMessage.conversationId),
                eq(messages.isActive, true)
            ))
            .orderBy(asc(messages.createdAt))
            .then((res) => res[0]);

        if (firstMessage && firstMessage.id === originalMessage.id) {
            return json({ error: 'Cannot edit the first message' }, { status: 400 });
        }

        // Ensure the message has a versionGroupId (backfill if missing)
        let groupId = originalMessage.versionGroupId as string | null;
        if (!groupId) {
            const newGroupId = randomUUID();
            const upd = await db
                .update(messages)
                .set({ versionGroupId: newGroupId })
                .where(eq(messages.id, messageId))
                .returning({ versionGroupId: messages.versionGroupId });
            groupId = upd?.[0]?.versionGroupId ?? newGroupId;
        }
        if (!groupId) {
            return json({ error: 'Failed to establish version group' }, { status: 500 });
        }

        // Determine the next version number within this group
        const maxVersionRes = await db
            .select({ v: sql`MAX("versionNumber")`.as('v') })
            .from(messages)
            .where(eq(messages.versionGroupId, groupId))
            .then((res: any) => (Array.isArray(res) ? res[0]?.v : res.rows?.[0]?.v) || 1);

        const nextVersionNumber = Number(maxVersionRes) + 1;

        // Deactivate all versions in this group first
        await db
            .update(messages)
            .set({ isActive: false })
            .where(eq(messages.versionGroupId, groupId));

        // Also deactivate descendants of any previous versions in the group
        await db.execute(sql`
            WITH RECURSIVE descendants AS (
                SELECT id FROM messages WHERE "versionGroupId" = ${groupId}
                UNION ALL
                SELECT m.id FROM messages m
                JOIN descendants d ON m."parentId" = d.id
            )
            UPDATE messages SET "isActive" = false WHERE id IN (SELECT id FROM descendants);
        `);

        // Insert the new edited user message as the active version in the same group
        const [editedMessage] = await db
            .insert(messages)
            .values({
                id: nanoid(),
                conversationId: originalMessage.conversationId,
                content: content.trim(),
                role: 'user',
                parentId: originalMessage.parentId ?? null,
                versionGroupId: groupId,
                versionNumber: nextVersionNumber,
                isEdited: true,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date()
            })
            .returning();

        // Touch conversation
        await db
            .update(conversations)
            .set({ updatedAt: new Date() })
            .where(eq(conversations.id, originalMessage.conversationId));

        return json({ success: true, editedMessage });
    } catch (error) {
        console.error('Edit message (forking) error:', error);
        return json({ error: 'Failed to edit message' }, { status: 500 });
    }
};


