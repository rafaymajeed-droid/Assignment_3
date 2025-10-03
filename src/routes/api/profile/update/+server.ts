import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '$lib/auth-middleware';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const { name } = await event.request.json();

		if (!name || name.trim().length === 0) {
			return json({ error: 'Name is required' }, { status: 400 });
		}

		// Update user profile
		const updatedUser = await db
			.update(users)
			.set({ 
				name: name.trim(),
				updatedAt: new Date()
			})
			.where(eq(users.id, user.id))
			.returning();

		if (updatedUser.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		return json({ 
			message: 'Profile updated successfully',
			user: {
				id: updatedUser[0].id,
				email: updatedUser[0].email,
				name: updatedUser[0].name
			}
		});
	} catch (error) {
		console.error('Profile update error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
