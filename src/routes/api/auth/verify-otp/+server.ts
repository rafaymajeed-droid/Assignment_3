import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, emailVerificationTokens, sessions } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { isTokenExpired } from '$lib/token-utils';
import { createDatabaseSession } from '$lib/session-utils';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		const { otp } = await request.json();

		if (!otp || otp.length !== 6) {
			return json({ error: 'Please provide a valid 6-digit verification code' }, { status: 400 });
		}

		// Find the verification token
		const verificationRecord = await db
			.select()
			.from(emailVerificationTokens)
			.where(eq(emailVerificationTokens.token, otp.trim()))
			.limit(1);

		if (verificationRecord.length === 0) {
			return json({ error: 'Invalid verification code' }, { status: 400 });
		}

		const record = verificationRecord[0];

		// Check if token is expired
		if (isTokenExpired(record.expires)) {
			// Delete expired token
			await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));
			return json({ error: 'Verification code has expired. Please request a new one.' }, { status: 400 });
		}

		// Get user
		const user = await db.select().from(users).where(eq(users.id, record.userId)).limit(1);

		if (user.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		const userData = user[0];

		// Check if user is already verified
		if (userData.emailVerified) {
			// Delete the token since it's no longer needed
			await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));
			return json({ 
				message: 'Email is already verified. You can now sign in.',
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

		// Create a session for the user (auto-login after verification)
		const sessionId = await createDatabaseSession(userData.id);

		// Set secure session cookie
		const sessionData = {
			sessionId,
			userId: userData.id,
			email: userData.email,
			name: userData.name,
			image: userData.image,
			role: userData.role,
			expires: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
		};

		cookies.set('auth-session', JSON.stringify(sessionData), {
			path: '/',
			httpOnly: true,
			secure: false, // Set to true in production with HTTPS
			sameSite: 'lax',
			maxAge: 7 * 24 * 60 * 60 // 7 days
		});

		return json({ 
			message: 'Email verified successfully! You are now logged in.',
			success: true,
			user: {
				id: userData.id,
				email: userData.email,
				name: userData.name,
				role: userData.role,
				emailVerified: true
			}
		});
	} catch (error) {
		console.error('OTP verification error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};




