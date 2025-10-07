import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { createDatabaseSession } from '$lib/session-utils';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		const { email, password } = await request.json();

		if (!email || !password) {
			return json({ error: 'Email and password are required' }, { status: 400 });
		}

		// Check if user exists
		const user = await db.select().from(users).where(eq(users.email, email)).limit(1);
		
		if (user.length === 0) {
			return json({ error: 'Invalid email or password' }, { status: 401 });
		}

		// Check if email is verified
		if (!user[0].emailVerified) {
			return json({ 
				error: 'Please verify your email address before logging in. Check your email for a verification link.',
				needsVerification: true 
			}, { status: 401 });
		}

		// Verify password
		const isValidPassword = await bcrypt.compare(password, user[0].password || '');
		
		if (!isValidPassword) {
			return json({ error: 'Invalid email or password' }, { status: 401 });
		}

		// Create secure database session
		const sessionId = await createDatabaseSession(user[0].id);

		// Set secure session cookie
		const sessionData = {
			sessionId,
			userId: user[0].id,
			email: user[0].email,
			name: user[0].name,
			image: user[0].image,
			role: user[0].role,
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
			message: 'Login successful',
			success: true,
			user: {
				id: user[0].id,
				email: user[0].email,
				name: user[0].name,
				role: user[0].role,
				emailVerified: user[0].emailVerified
			},
			sessionId
		});
	} catch (error) {
		console.error('Login error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};