import { json } from '@sveltejs/kit';
import { revokeSession } from '$lib/session-utils';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ cookies }) => {
	try {
		// Get session cookie
		const sessionCookie = cookies.get('auth-session');
		
		if (sessionCookie) {
			try {
				const sessionData = JSON.parse(sessionCookie);
				if (sessionData.sessionId) {
					// Revoke session from database
					await revokeSession(sessionData.sessionId);
				}
			} catch (error) {
				console.log('Invalid session cookie during logout');
			}
		}

		// Clear session cookie
		cookies.delete('auth-session', { path: '/' });
		
		return json({ message: 'Logged out successfully' });
	} catch (error) {
		console.error('Logout error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};