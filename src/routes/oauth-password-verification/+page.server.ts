import { redirect } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { createDatabaseSession } from '$lib/session-utils';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	const oauthCookie = cookies.get('oauth-temp');
	
	if (!oauthCookie) {
		console.log('❌ No OAuth temp cookie found, redirecting to auth');
		throw redirect(302, '/auth');
	}
	
	try {
		const oauthData = JSON.parse(oauthCookie);
		console.log('🔵 OAuth data loaded:', { 
			email: oauthData.email, 
			isNewUser: oauthData.isNewUser,
			provider: oauthData.provider 
		});
		
		return {
			oauthData: {
				email: oauthData.email,
				name: oauthData.name,
				image: oauthData.image,
				isNewUser: oauthData.isNewUser,
				provider: oauthData.provider
			}
		};
	} catch (error) {
		console.error('❌ Error parsing OAuth cookie:', error);
		throw redirect(302, '/auth');
	}
};

export const actions: Actions = {
	verifyPassword: async ({ request, cookies }) => {
		const oauthCookie = cookies.get('oauth-temp');
		
		if (!oauthCookie) {
			console.log('❌ No OAuth temp cookie in verifyPassword action');
			return {
				success: false,
				error: 'OAuth session expired. Please try again.'
			};
		}
		
		try {
			const oauthData = JSON.parse(oauthCookie);
			const formData = await request.formData();
			const password = formData.get('password') as string;
			
			console.log('🔵 Password verification attempt:', { 
				email: oauthData.email, 
				isNewUser: oauthData.isNewUser,
				hasPassword: !!password 
			});
			
			if (!password) {
				return {
					success: false,
					error: 'Password is required'
				};
			}
			
			// Get user from database
			const user = await db.select().from(users).where(eq(users.id, oauthData.userId)).limit(1);
			
			if (user.length === 0) {
				return {
					success: false,
					error: 'User not found'
				};
			}
			
			const userRecord = user[0];
			
			if (oauthData.isNewUser) {
				// New user - set password
				const hashedPassword = await bcrypt.hash(password, 12);
				await db.update(users)
					.set({ password: hashedPassword })
					.where(eq(users.id, oauthData.userId));
				
				console.log(`✅ Password set for new OAuth user: ${oauthData.email}`);
			} else {
				// Existing user - verify password
				if (!userRecord.password) {
					return {
						success: false,
						error: 'No password set for this account. Please contact support.'
					};
				}
				
				const isValidPassword = await bcrypt.compare(password, userRecord.password);
				if (!isValidPassword) {
					return {
						success: false,
						error: 'Invalid password'
					};
				}
				
				console.log(`✅ Password verified for existing OAuth user: ${oauthData.email}`);
			}
			
			// Create database session
			const sessionId = await createDatabaseSession(oauthData.userId);
			
			// Set session cookie
			cookies.set('auth-session', JSON.stringify({ sessionId }), {
				path: '/',
				httpOnly: true,
				secure: false,
				sameSite: 'lax',
				maxAge: 7 * 24 * 60 * 60 // 7 days
			});
			
			console.log(`✅ OAuth user logged in: ${oauthData.email}`);
			
			// Clear OAuth temp cookie AFTER setting session
			cookies.delete('oauth-temp', { path: '/' });
			
			throw redirect(302, '/dashboard');
			
		} catch (error: any) {
			// Only catch actual errors, not redirects
			if (error.status === 302) {
				// This is a redirect, re-throw it
				throw error;
			}
			
			console.error('OAuth password verification error:', error);
			return {
				success: false,
				error: 'An error occurred. Please try again.'
			};
		}
	},
	
	cancel: async ({ cookies }) => {
		try {
			// Clear OAuth temp cookie
			cookies.delete('oauth-temp', { path: '/' });
			throw redirect(302, '/auth');
		} catch (error: any) {
			// Only catch actual errors, not redirects
			if (error.status === 302) {
				// This is a redirect, re-throw it
				throw error;
			}
			console.error('Cancel action error:', error);
			throw redirect(302, '/auth');
		}
	}
};
