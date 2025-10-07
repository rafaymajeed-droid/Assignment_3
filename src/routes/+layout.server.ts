import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ cookies }) => {
	// Check for our custom session cookie
	const sessionCookie = cookies.get('auth-session');
	let session = null;

	if (sessionCookie) {
		try {
			const sessionData = JSON.parse(sessionCookie);
			
			// Check if session is still valid (no expiration = session-only)
			if (!sessionData.expires || sessionData.expires > Date.now()) {
				session = {
					user: {
						id: sessionData.userId,
						email: sessionData.email,
						name: sessionData.name,
						image: sessionData.image,
						role: sessionData.role || 'user'
					}
				};
			}
		} catch (error) {
			// Invalid session cookie, ignore
			console.error('Invalid session cookie:', error);
		}
	}

	return {
		session
	};
};


