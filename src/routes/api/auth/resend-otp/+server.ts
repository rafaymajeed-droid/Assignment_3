import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users, emailVerificationTokens } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { generateOTP, createExpirationDate } from '$lib/token-utils';
import { sendEmail, emailTemplates } from '$lib/email';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { email } = await request.json();

		if (!email) {
			return json({ error: 'Email address is required' }, { status: 400 });
		}

		// Find the user
		const user = await db.select().from(users).where(eq(users.email, email)).limit(1);

		if (user.length === 0) {
			return json({ error: 'User not found' }, { status: 404 });
		}

		const userData = user[0];

		// Check if user is already verified
		if (userData.emailVerified) {
			return json({ 
				error: 'Email is already verified. You can sign in now.',
				alreadyVerified: true 
			}, { status: 400 });
		}

		// Delete any existing verification tokens for this user
		await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, userData.id));

		// Generate new 6-digit OTP
		const otp = generateOTP();
		const expires = createExpirationDate(1); // 1 hour for easier testing

		// Store new OTP token
		await db.insert(emailVerificationTokens).values({
			id: nanoid(),
			userId: userData.id,
			token: otp,
			expires,
		});

		// Send OTP email
		const emailTemplate = emailTemplates.otpVerification(userData.name || 'there', otp);
		let emailSent = false;
		let emailError = null;
		
		try {
			const emailResult = await sendEmail(email, emailTemplate.subject, emailTemplate.html, emailTemplate.text);
			emailSent = emailResult.success;
			
			if (emailSent) {
				console.log(`✅ New OTP sent to ${email}: ${otp}`);
			} else {
				console.error('❌ Failed to send OTP email:', emailResult.error);
				emailError = emailResult.error;
			}
		} catch (error) {
			console.error('❌ Email sending error:', error);
			emailError = error.message;
		}

		// For development: Always log the OTP prominently
		console.log('\n🔢 RESENT EMAIL VERIFICATION OTP:');
		console.log('=====================================');
		console.log(`📧 Email: ${email}`);
		console.log(`🔢 New OTP Code: ${otp}`);
		console.log(`📬 Email Sent: ${emailSent ? 'YES' : 'NO'}`);
		if (!emailSent && emailError) {
			console.log(`❌ Email Error: ${emailError}`);
		}
		console.log('=====================================');
		console.log('📝 Enter this 6-digit code in the verification page');
		console.log('⏰ This code expires in 15 minutes');
		
		if (!emailSent) {
			console.log('\n⚠️  EMAIL NOT SENT - Check your email configuration');
		}
		console.log('');

		return json({ 
			message: 'New verification code sent to your email.',
			emailSent,
			// For development only - remove in production
			developmentOTP: otp
		});
	} catch (error) {
		console.error('Resend OTP error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
