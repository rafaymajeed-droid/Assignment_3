import { redirect } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { requireAdmin } from '$lib/auth-middleware';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	try {
		const user = await requireAdmin(event);
		
		// ADMINISTRATIVE DATA RETRIEVAL: Fetch all users with non-sensitive fields
		const allUsers = await db.select({
			id: users.id,
			email: users.email,
			name: users.name,
			role: users.role,
			emailVerified: users.emailVerified,
			createdAt: users.createdAt,
			updatedAt: users.updatedAt
		}).from(users);

		// Calculate user statistics
		const totalUsers = allUsers.length;
		const adminUsers = allUsers.filter(u => u.role === 'admin').length;
		const regularUsers = allUsers.filter(u => u.role === 'user').length;
		const verifiedUsers = allUsers.filter(u => u.emailVerified).length;
		const unverifiedUsers = allUsers.filter(u => !u.emailVerified).length;

		return {
			session: {
				user: {
					id: user.id,
					email: user.email,
					name: user.name,
					role: user.role
				}
			},
			adminAccess: true,
			// Administrative data for frontend display
			users: allUsers.map(user => ({
				id: user.id,
				email: user.email,
				name: user.name || 'No name provided',
				role: user.role,
				emailVerified: user.emailVerified,
				createdAt: user.createdAt,
				updatedAt: user.updatedAt
			})),
			statistics: {
				totalUsers,
				adminUsers,
				regularUsers,
				verifiedUsers,
				unverifiedUsers
			}
		};
	} catch (error) {
		// If it's a redirect, re-throw it
		if (error instanceof Response) {
			throw error;
		}
		
		// For any other error, redirect to dashboard
		console.error('Admin page load error:', error);
		throw redirect(303, '/dashboard');
	}
};