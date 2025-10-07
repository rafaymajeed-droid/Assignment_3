import { redirect } from '@sveltejs/kit';
import { requireAuth } from '$lib/auth-middleware';
import { db } from '$lib/db';
import { conversations } from '$lib/schema';
import { eq, desc } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	try {
		const user = await requireAuth(event);
		
		// Load user's conversations
		const userConversations = await db.select()
			.from(conversations)
			.where(eq(conversations.userId, user.id))
			.orderBy(desc(conversations.updatedAt));
		
		return {
			session: {
				user: {
					id: user.id,
					email: user.email,
					name: user.name,
					role: user.role,
					emailVerified: user.emailVerified
				}
			},
			conversations: userConversations
		};
	} catch (error) {
		throw redirect(302, '/auth');
	}
};
