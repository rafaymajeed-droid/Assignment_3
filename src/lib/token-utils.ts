import { randomBytes } from 'crypto';
import { nanoid } from 'nanoid';

// Generate a secure random token
export function generateSecureToken(): string {
	return randomBytes(32).toString('hex');
}

// Generate a shorter token for URLs
export function generateShortToken(): string {
	return nanoid(32);
}

// Generate a 6-digit OTP
export function generateOTP(): string {
	return Math.floor(100000 + Math.random() * 900000).toString();
}

// Create expiration date
export function createExpirationDate(hours: number = 24): Date {
	const now = new Date();
	now.setHours(now.getHours() + hours);
	return now;
}

// Check if token is expired
export function isTokenExpired(expires: Date): boolean {
	return new Date() > expires;
}

// Generate verification link
export function generateVerificationLink(token: string, baseUrl: string = 'http://localhost:5173'): string {
	return `${baseUrl}/verify-email?token=${token}`;
}

// Generate password reset link
export function generatePasswordResetLink(token: string, baseUrl: string = 'http://localhost:5173'): string {
	return `${baseUrl}/reset-password?token=${token}`;
}
