import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, emailVerificationTokens } from '$lib/schema';
import { eq, and } from 'drizzle-orm';
import { isTokenExpired } from '$lib/token-utils';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { token } = await request.json();

		if (!token) {
			return json({ error: 'Verification token is required' }, { status: 400 });
		}

		// Find the verification token
		const verificationRecord = await db
			.select()
			.from(emailVerificationTokens)
			.where(eq(emailVerificationTokens.token, token))
			.limit(1);

		if (verificationRecord.length === 0) {
			return json({ error: 'Invalid verification token' }, { status: 400 });
		}

		const record = verificationRecord[0];

		// Check if token is expired
		if (isTokenExpired(record.expires)) {
			// Delete expired token
			await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));
			return json({ error: 'Verification token has expired' }, { status: 400 });
		}

		// Get user
		const user = await db.select().from(users).where(eq(users.id, record.userId)).limit(1);

		if (user.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		// Check if user is already verified
		if (user[0].emailVerified) {
			return json({ 
				message: 'Email is already verified',
				alreadyVerified: true 
			});
		}

		// Mark email as verified
		await db
			.update(users)
			.set({ 
				emailVerified: new Date(),
				updatedAt: new Date()
			})
			.where(eq(users.id, record.userId));

		// Delete the verification token (one-time use)
		await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));

		return json({ 
			message: 'Email verified successfully! You can now log in.',
			success: true,
			user: {
				id: user[0].id,
				email: user[0].email,
				name: user[0].name
			}
		});
	} catch (error) {
		console.error('Email verification error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};




