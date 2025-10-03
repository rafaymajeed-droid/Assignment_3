import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, emailVerificationTokens } from '$lib/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { generateOTP, createExpirationDate } from '$lib/token-utils';
import { sendOtpEmail } from '$lib/emailService.js';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { email, password, name } = await request.json();

		if (!email || !password) {
			return json({ error: 'Email and password are required' }, { status: 400 });
		}

		// Check if user already exists
		const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
		if (existingUser.length > 0) {
			return json({ error: 'User already exists' }, { status: 400 });
		}

		// Hash password
		const hashedPassword = await bcrypt.hash(password, 12);

		// Create new user (unverified by default, role: 'user')
		const userId = nanoid();
		const newUser = await db.insert(users).values({
			id: userId,
			email,
			password: hashedPassword,
			name: name || null,
			role: 'user', // Default role for new users
			emailVerified: null, // User is not verified yet
		}).returning();

		// Generate 6-digit OTP
		const otp = generateOTP();
		const expires = createExpirationDate(1); // 1 hour for easier testing

		// Store OTP token
		await db.insert(emailVerificationTokens).values({
			id: nanoid(),
			userId: userId,
			token: otp,
			expires,
		});

		// Send OTP email using Resend
		let emailSent = false;
		let emailError = null;
		let messageId = null;
		
		try {
			const emailResult = await sendOtpEmail(email, otp);
			emailSent = emailResult.success;
			messageId = emailResult.messageId;
			
			if (emailSent) {
				console.log(`✅ OTP sent to ${email}: ${otp}`);
				console.log(`📧 Message ID: ${messageId}`);
			} else {
				console.error('❌ Failed to send OTP email:', emailResult.error);
				emailError = emailResult.error;
			}
		} catch (error) {
			console.error('❌ Email sending error:', error);
			emailError = error.message;
		}

		// For development: Always log the OTP prominently
		console.log('\n🔢 EMAIL VERIFICATION OTP:');
		console.log('=====================================');
		console.log(`📧 Email: ${email}`);
		console.log(`🔢 OTP Code: ${otp}`);
		console.log(`📬 Email Sent: ${emailSent ? 'YES' : 'NO'}`);
		if (messageId) {
			console.log(`📧 Message ID: ${messageId}`);
		}
		if (!emailSent && emailError) {
			console.log(`❌ Email Error: ${emailError}`);
		}
		console.log('=====================================');
		console.log('📝 Enter this 6-digit code in the verification page');
		console.log('⏰ This code expires in 1 hour');
		console.log('');

		return json({ 
			message: 'User created successfully. Please check your email for the verification code.',
			user: { 
				id: newUser[0].id, 
				email: newUser[0].email,
				name: newUser[0].name,
				role: newUser[0].role,
				emailVerified: newUser[0].emailVerified
			},
			emailSent,
			messageId: messageId, // Resend message ID
			requiresOTP: true,
			// For development only - remove in production
			developmentOTP: otp
		});
	} catch (error) {
		console.error('Registration error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};