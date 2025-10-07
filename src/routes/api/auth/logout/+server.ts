import { json } from '@sveltejs/kit';
import { revokeSession } from '$lib/session-utils';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ cookies }) => {
	try {
		console.log('🔵 Logout request received');
		
		// Get session cookie
		const sessionCookie = cookies.get('auth-session');
		
		if (sessionCookie) {
			try {
				const sessionData = JSON.parse(sessionCookie);
				console.log('🔵 Logging out user with session:', sessionData.sessionId);
				
				// Revoke database session
				if (sessionData.sessionId) {
					await revokeSession(sessionData.sessionId);
					console.log('✅ Database session revoked');
				}
			} catch (error) {
				console.log('Invalid session cookie during logout');
			}
		}

		// Clear session cookie aggressively with all possible variations
		cookies.delete('auth-session', { 
			path: '/',
			httpOnly: true,
			secure: false,
			sameSite: 'lax'
		});
		cookies.delete('auth-session', { path: '/' });
		cookies.delete('auth-session', { path: '/auth' });
		cookies.delete('auth-session', { path: '/dashboard' });
		cookies.delete('auth-session', { path: '/api' });
		
		console.log('✅ Session cookie cleared');
		return json({ message: 'Logged out successfully' });
	} catch (error) {
		console.error('Logout error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};