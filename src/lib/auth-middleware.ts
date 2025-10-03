import { getSession } from './session-utils';
import type { RequestEvent } from '@sveltejs/kit';

export interface AuthenticatedUser {
	id: string;
	email: string;
	name: string | null;
	role: string;
	emailVerified: Date | null;
	sessionId: string;
}

export interface AuthResult {
	user: AuthenticatedUser | null;
	error?: string;
}

/**
 * Authenticate user from database session
 */
export async function authenticateUser(event: RequestEvent): Promise<AuthResult> {
	try {
		// Get session cookie
		const sessionCookie = event.cookies.get('auth-session');
		
		if (!sessionCookie) {
			return { user: null, error: 'No session found' };
		}

		let sessionData;
		try {
			sessionData = JSON.parse(sessionCookie);
		} catch (error) {
			return { user: null, error: 'Invalid session cookie' };
		}

		if (!sessionData.sessionId) {
			return { user: null, error: 'No session ID in cookie' };
		}
		
		// Validate session from database
		const sessionResult = await getSession(sessionData.sessionId);
		
		if (!sessionResult) {
			return { user: null, error: 'Session not found or expired' };
		}

		return {
			user: {
				id: sessionResult.user.id,
				email: sessionResult.user.email,
				name: sessionResult.user.name,
				role: sessionResult.user.role,
				emailVerified: sessionResult.user.emailVerified,
				sessionId: sessionData.sessionId
			}
		};
	} catch (error) {
		console.error('Authentication error:', error);
		return { user: null, error: 'Authentication failed' };
	}
}

/**
 * Check if user has admin role
 */
export function isAdmin(user: AuthenticatedUser | null): boolean {
	return user?.role === 'admin';
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(user: AuthenticatedUser | null): boolean {
	return user !== null;
}

/**
 * Require authentication - throws error if not authenticated
 */
export async function requireAuth(event: RequestEvent): Promise<AuthenticatedUser> {
	const { user, error } = await authenticateUser(event);
	
	if (!user) {
		throw new Error(error || 'Authentication required');
	}
	
	return user;
}

/**
 * Require admin role - throws error if not admin
 */
export async function requireAdmin(event: RequestEvent): Promise<AuthenticatedUser> {
	const user = await requireAuth(event);
	
	if (!isAdmin(user)) {
		throw new Error('Admin access required');
	}
	
	return user;
}

/**
 * Optional authentication - returns user if authenticated, null otherwise
 */
export async function optionalAuth(event: RequestEvent): Promise<AuthenticatedUser | null> {
	const { user } = await authenticateUser(event);
	return user;
}