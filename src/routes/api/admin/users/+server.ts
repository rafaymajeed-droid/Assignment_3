import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '$lib/auth-middleware';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	try {
		const currentUser = await requireAdmin(event);
		const { action, userId, newRole } = await event.request.json();

		if (!userId) {
			return json({ success: false, error: 'User ID required' }, { status: 400 });
		}

		// Get target user
		const targetUser = await db.select().from(users).where(eq(users.id, userId)).limit(1);
		
		if (targetUser.length === 0) {
			return json({ success: false, error: 'User not found' }, { status: 404 });
		}

		// Prevent admin from deleting/changing their own account
		if (userId === currentUser.id) {
			return json({ success: false, error: 'Cannot modify your own account' }, { status: 400 });
		}

		switch (action) {
			case 'delete':
				console.log(`🗑️ Admin ${currentUser.email} attempting to delete user ${targetUser[0].email} (${userId})`);
				
				// Delete the user (cascade will handle related records)
				const deleteResult = await db.delete(users).where(eq(users.id, userId));
				console.log('✅ User deletion completed:', deleteResult);
				
				return json({ success: true, message: `User ${targetUser[0].email} deleted successfully` });

			case 'changeRole':
				if (!newRole || !['admin', 'user'].includes(newRole)) {
					return json({ success: false, error: 'Invalid role' }, { status: 400 });
				}
				
				console.log(`👑 Admin ${currentUser.email} changing role for ${targetUser[0].email} from ${targetUser[0].role} to ${newRole}`);
				
				await db.update(users)
					.set({ 
						role: newRole,
						updatedAt: new Date()
					})
					.where(eq(users.id, userId));
				
				console.log(`✅ Role change completed for ${targetUser[0].email}`);
				return json({ success: true, message: `User role changed to ${newRole}` });

			default:
				return json({ success: false, error: 'Invalid action' }, { status: 400 });
		}

	} catch (error) {
		console.error('Admin action error:', error);
		return json({ success: false, error: 'Internal server error' }, { status: 500 });
	}
};