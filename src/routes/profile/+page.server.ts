import { redirect } from '@sveltejs/kit';
import { requireAuth } from '$lib/auth-middleware';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	try {
		const user = await requireAuth(event);
		
		return {
			user: {
				id: user.id,
				email: user.email,
				name: user.name,
				role: user.role,
				emailVerified: user.emailVerified
			},
			session: {
				user: {
					id: user.id,
					email: user.email,
					name: user.name,
					role: user.role
				}
			}
		};
	} catch (error) {
		throw redirect(302, '/auth');
	}
};
