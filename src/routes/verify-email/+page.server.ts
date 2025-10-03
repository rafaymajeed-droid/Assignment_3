import { db } from '$lib/db';
import { users, emailVerificationTokens } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { isTokenExpired } from '$lib/token-utils';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	console.log('🔍 Verification load function called');
	console.log('URL:', url.toString());
	
	// Extract token from URL query parameters
	const token = url.searchParams.get('token');
	console.log('Token extracted:', token);

	if (!token) {
		console.log('❌ No token provided');
		return {
			success: false,
			message: 'No verification token provided'
		};
	}

	try {
		console.log('🔍 Querying database for token...');
		
		// Query the VerificationTokens table to find the record matching the token
		const verificationRecord = await db
			.select()
			.from(emailVerificationTokens)
			.where(eq(emailVerificationTokens.token, token))
			.limit(1);

		console.log('Verification record found:', verificationRecord.length);

		if (verificationRecord.length === 0) {
			console.log('❌ No verification record found');
			return {
				success: false,
				message: 'Invalid verification token'
			};
		}

		const record = verificationRecord[0];
		console.log('Record details:', {
			id: record.id,
			userId: record.userId,
			token: record.token,
			expires: record.expires
		});

		// Check the expiration timestamp
		if (isTokenExpired(record.expires)) {
			console.log('❌ Token expired');
			// Delete expired token
			await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));
			
			return {
				success: false,
				message: 'Verification token has expired'
			};
		}

		console.log('✅ Token is valid, getting user...');

		// Get the associated user
		const user = await db.select().from(users).where(eq(users.id, record.userId)).limit(1);

		if (user.length === 0) {
			console.log('❌ User not found');
			return {
				success: false,
				message: 'User not found'
			};
		}

		console.log('User found:', {
			id: user[0].id,
			email: user[0].email,
			name: user[0].name,
			emailVerified: user[0].emailVerified
		});

		// Check if user is already verified
		if (user[0].emailVerified) {
			console.log('✅ User already verified');
			// Delete the token since it's already been used
			await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));
			
			return {
				success: true,
				message: 'Email is already verified'
			};
		}

		console.log('🔄 Updating user verification status...');

		// Perform two critical database updates:

		// 1. Update the associated user's record in the Users table
		// Set the emailVerified field to the current date/time
		await db
			.update(users)
			.set({ 
				emailVerified: new Date(),
				updatedAt: new Date()
			})
			.where(eq(users.id, record.userId));

		console.log('✅ User verification updated');

		// 2. Delete the token record from the VerificationTokens table
		// So it cannot be used again
		await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, record.id));

		console.log('✅ Token deleted');

		// Log successful verification
		console.log(`✅ Email verified successfully for user: ${user[0].email}`);

		return {
			success: true,
			message: 'Email verified successfully! You can now log in.',
			user: {
				email: user[0].email,
				name: user[0].name
			}
		};

	} catch (err) {
		console.error('❌ Actual error in verification:', err);
		console.error('Email verification error details:', {
			message: err.message,
			stack: err.stack,
			name: err.name
		});

		return {
			success: false,
			message: 'Internal server error during verification'
		};
	}
};
