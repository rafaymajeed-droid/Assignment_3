import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, passwordResetTokens } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { sendPasswordResetEmail } from '$lib/emailService';
import { generateShortToken, createExpirationDate, generatePasswordResetLink } from '$lib/token-utils';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { email } = await request.json();

		if (!email) {
			return json({ error: 'Email is required' }, { status: 400 });
		}

		// Check if user exists
		const user = await db.select().from(users).where(eq(users.email, email)).limit(1);

		if (user.length === 0) {
			// Don't reveal if user exists or not for security
			return json({ 
				message: 'If an account with that email exists, a password reset link has been sent.',
				success: true 
			});
		}

		const userRecord = user[0];

		// Delete any existing password reset tokens for this user
		await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userRecord.id));

		// Generate new password reset token
		const resetToken = generateShortToken();
		const expires = createExpirationDate(1); // 1 hour

		// Store password reset token
		await db.insert(passwordResetTokens).values({
			id: nanoid(),
			userId: userRecord.id,
			token: resetToken,
			expires,
		});

		// Send password reset email
		const resetLink = generatePasswordResetLink(resetToken);
		
		// Send the password reset email
		const emailResult = await sendPasswordResetEmail(email, resetLink, userRecord.name || 'there');
		
		if (!emailResult.success) {
			console.error('Failed to send password reset email:', emailResult.error);
			// Still return success to user for security (don't reveal if email failed)
			return json({ 
				message: 'If an account with that email exists, a password reset link has been sent.',
				success: true 
			});
		}

		console.log('✅ Password reset email sent successfully to:', email);

		return json({ 
			message: 'If an account with that email exists, a password reset link has been sent.',
			success: true
		});
	} catch (error) {
		console.error('Password reset request error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
