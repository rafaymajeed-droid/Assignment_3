import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, passwordResetTokens } from '$lib/schema';
import bcrypt from 'bcryptjs';
import { eq, and } from 'drizzle-orm';
import { isTokenExpired } from '$lib/token-utils';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { token, newPassword } = await request.json();

		if (!token || !newPassword) {
			return json({ error: 'Token and new password are required' }, { status: 400 });
		}

		if (newPassword.length < 6) {
			return json({ error: 'Password must be at least 6 characters long' }, { status: 400 });
		}

		// Find the password reset token
		const resetRecord = await db
			.select()
			.from(passwordResetTokens)
			.where(eq(passwordResetTokens.token, token))
			.limit(1);

		if (resetRecord.length === 0) {
			return json({ error: 'Invalid or expired reset token' }, { status: 400 });
		}

		const record = resetRecord[0];

		// Check if token is expired
		if (isTokenExpired(record.expires)) {
			// Delete expired token
			await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, record.id));
			return json({ error: 'Reset token has expired' }, { status: 400 });
		}

		// Get user
		const user = await db.select().from(users).where(eq(users.id, record.userId)).limit(1);

		if (user.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		// Hash new password
		const hashedPassword = await bcrypt.hash(newPassword, 12);

		// Update user password
		await db
			.update(users)
			.set({ 
				password: hashedPassword,
				updatedAt: new Date()
			})
			.where(eq(users.id, record.userId));

		// Delete the reset token (one-time use)
		await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, record.id));

		return json({ 
			message: 'Password reset successfully! You can now log in with your new password.',
			success: true
		});
	} catch (error) {
		console.error('Password reset error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};




