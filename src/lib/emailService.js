import nodemailer from 'nodemailer';
import { env } from './env.ts';

// Initialize Gmail SMTP transporter
const transporter = nodemailer.createTransport({
	host: env.SMTP_HOST,
	port: parseInt(env.SMTP_PORT),
	secure: false, // true for 465, false for other ports
	auth: {
		user: env.SMTP_USER,
		pass: env.SMTP_PASS,
	},
});

/**
 * Send OTP email using Gmail SMTP
 * @param {string} toEmail - Recipient email address
 * @param {string} otpCode - 6-digit OTP code
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendOtpEmail(toEmail, otpCode) {
	try {
		console.log('\n📧 SENDING OTP EMAIL VIA GMAIL SMTP...');
		console.log('=====================================');
		console.log(`📧 To: ${toEmail}`);
		console.log(`🔢 OTP: ${otpCode}`);
		console.log('=====================================\n');

		// Check if SMTP is configured
		if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
			console.log('❌ Gmail SMTP not configured in environment variables');
			console.log('🔧 Please add your Gmail SMTP settings to .env file');
			
			return {
				success: false,
				error: 'Gmail SMTP not configured'
			};
		}

		// Send email using Gmail SMTP
		const emailData = await transporter.sendMail({
			from: env.SMTP_FROM || env.SMTP_USER,
			to: toEmail,
			subject: 'Your OTP Code',
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
					<h2 style="color: #333; text-align: center;">🔐 Email Verification</h2>
					<p>Hello,</p>
					<p>Your OTP code is: <strong style="font-size: 24px; color: #4F46E5;">${otpCode}</strong></p>
					<div style="background-color: #f8f9fa; border: 2px dashed #4F46E5; border-radius: 8px; padding: 30px; text-align: center; margin: 30px 0;">
						<span style="font-size: 36px; font-weight: bold; color: #4F46E5; letter-spacing: 10px; font-family: 'Courier New', monospace;">
							${otpCode}
						</span>
					</div>
					<p style="text-align: center; font-weight: bold; color: #333;">
						Enter this 6-digit code in the application to verify your email address.
					</p>
					<p style="color: #666; font-size: 14px;">
						This verification code will expire in 5 minutes for security reasons.
					</p>
					<p style="color: #666; font-size: 14px;">
						If you didn't create an account, please ignore this email.
					</p>
					<hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
					<p style="color: #999; font-size: 12px; text-align: center;">
						This is an automated message from MyApp.
					</p>
				</div>
			`,
			text: `Hello, your OTP code is: ${otpCode}. It will expire in 5 minutes.`
		});

		console.log('✅ OTP EMAIL SENT SUCCESSFULLY VIA GMAIL SMTP!');
		console.log('📧 Message ID:', emailData.messageId);
		console.log('📧 Delivered to:', toEmail);
		console.log('📱 CHECK YOUR EMAIL INBOX NOW!');
		console.log('📬 The OTP should arrive within seconds');

		return {
			success: true,
			messageId: emailData.messageId
		};

	} catch (error) {
		console.error('❌ Gmail SMTP email service failed:', error);
		
		// Log specific error details
		if (error instanceof Error) {
			console.error('📝 Error message:', error.message);
		}
		if (error && typeof error === 'object' && 'response' in error) {
			console.error('📝 SMTP response:', error.response);
		}

		return {
			success: false,
			error: error instanceof Error ? error.message : 'Unknown error occurred'
		};
	}
}

/**
 * Send verification email using Gmail SMTP
 * @param {string} toEmail - Recipient email address
 * @param {string} verificationLink - Email verification link
 * @param {string} name - User's name (optional)
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendVerificationEmail(toEmail, verificationLink, name = 'there') {
	try {
		console.log('\n📧 SENDING VERIFICATION EMAIL VIA GMAIL SMTP...');
		console.log('=====================================');
		console.log(`📧 To: ${toEmail}`);
		console.log(`🔗 Verification Link: ${verificationLink}`);
		console.log('=====================================\n');

		// Check if SMTP is configured
		if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
			console.log('❌ Gmail SMTP not configured in environment variables');
			return {
				success: false,
				error: 'Gmail SMTP not configured'
			};
		}

		// Send email using Gmail SMTP
		const emailData = await transporter.sendMail({
			from: env.SMTP_FROM || env.SMTP_USER,
			to: toEmail,
			subject: 'Verify Your Email Address',
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
					<h2 style="color: #333;">Welcome to MyApp!</h2>
					<p>Hi ${name},</p>
					<p>Thank you for registering with us. Please verify your email address by clicking the button below:</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${verificationLink}" 
						   style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
							Verify Email Address
						</a>
					</div>
					<p>If the button doesn't work, you can copy and paste this link into your browser:</p>
					<p style="word-break: break-all; color: #666;">${verificationLink}</p>
					<p>This link will expire in 24 hours.</p>
					<p>If you didn't create an account, please ignore this email.</p>
					<hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
					<p style="color: #666; font-size: 12px;">This is an automated message, please do not reply.</p>
				</div>
			`,
			text: `
				Welcome to MyApp!
				
				Hi ${name},
				
				Thank you for registering with us. Please verify your email address by visiting this link:
				${verificationLink}
				
				This link will expire in 24 hours.
				
				If you didn't create an account, please ignore this email.
			`
		});

		console.log('✅ VERIFICATION EMAIL SENT SUCCESSFULLY VIA GMAIL SMTP!');
		console.log('📧 Message ID:', emailData.messageId);
		console.log('📧 Delivered to:', toEmail);

		return {
			success: true,
			messageId: emailData.messageId
		};

	} catch (error) {
		console.error('❌ Gmail SMTP verification email failed:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Unknown error occurred'
		};
	}
}

/**
 * Send password reset email using Gmail SMTP
 * @param {string} toEmail - Recipient email address
 * @param {string} resetLink - Password reset link
 * @param {string} name - User's name (optional)
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendPasswordResetEmail(toEmail, resetLink, name = 'there') {
	try {
		console.log('\n📧 SENDING PASSWORD RESET EMAIL VIA GMAIL SMTP...');
		console.log('=====================================');
		console.log(`📧 To: ${toEmail}`);
		console.log(`🔗 Reset Link: ${resetLink}`);
		console.log('=====================================\n');

		// Check if SMTP is configured
		if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
			console.log('❌ Gmail SMTP not configured in environment variables');
			return {
				success: false,
				error: 'Gmail SMTP not configured'
			};
		}

		// Send email using Gmail SMTP
		const emailData = await transporter.sendMail({
			from: env.SMTP_FROM || env.SMTP_USER,
			to: toEmail,
			subject: 'Reset Your Password',
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
					<h2 style="color: #333;">Password Reset Request</h2>
					<p>Hi ${name},</p>
					<p>We received a request to reset your password. Click the button below to set a new password:</p>
					<div style="text-align: center; margin: 30px 0;">
						<a href="${resetLink}" 
						   style="background-color: #DC2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
							Reset Password
						</a>
					</div>
					<p>If the button doesn't work, you can copy and paste this link into your browser:</p>
					<p style="word-break: break-all; color: #666;">${resetLink}</p>
					<p>This link will expire in 1 hour for security reasons.</p>
					<p>If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
					<hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
					<p style="color: #666; font-size: 12px;">This is an automated message, please do not reply.</p>
				</div>
			`,
			text: `
				Password Reset Request
				
				Hi ${name},
				
				We received a request to reset your password. Visit this link to set a new password:
				${resetLink}
				
				This link will expire in 1 hour for security reasons.
				
				If you didn't request a password reset, please ignore this email.
			`
		});

		console.log('✅ PASSWORD RESET EMAIL SENT SUCCESSFULLY VIA GMAIL SMTP!');
		console.log('📧 Message ID:', emailData.messageId);
		console.log('📧 Delivered to:', toEmail);

		return {
			success: true,
			messageId: emailData.messageId
		};

	} catch (error) {
		console.error('❌ Gmail SMTP password reset email failed:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Unknown error occurred'
		};
	}
}

// Export default for backward compatibility
export default {
	sendOtpEmail,
	sendVerificationEmail,
	sendPasswordResetEmail
};
