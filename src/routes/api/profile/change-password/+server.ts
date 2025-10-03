import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { requireAuth } from '$lib/auth-middleware';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async (event) => {
	try {
		const user = await requireAuth(event);
		const { currentPassword, newPassword } = await event.request.json();

		if (!currentPassword || !newPassword) {
			return json({ error: 'Current password and new password are required' }, { status: 400 });
		}

		if (newPassword.length < 6) {
			return json({ error: 'New password must be at least 6 characters long' }, { status: 400 });
		}

		// Get current user data
		const userData = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
		
		if (userData.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		// Verify current password
		const isValidPassword = await bcrypt.compare(currentPassword, userData[0].password || '');
		
		if (!isValidPassword) {
			return json({ error: 'Current password is incorrect' }, { status: 401 });
		}

		// Hash new password
		const hashedNewPassword = await bcrypt.hash(newPassword, 12);

		// Update password
		const updatedUser = await db
			.update(users)
			.set({ 
				password: hashedNewPassword,
				updatedAt: new Date()
			})
			.where(eq(users.id, user.id))
			.returning();

		if (updatedUser.length === 0) {
			return json({ error: 'Failed to update password' }, { status: 500 });
		}

		return json({ 
			message: 'Password changed successfully'
		});
	} catch (error) {
		console.error('Password change error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
