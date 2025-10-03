// Environment variable loader for SvelteKit
import { dev } from '$app/environment';
import { 
	SMTP_HOST, 
	SMTP_PORT, 
	SMTP_USER, 
	SMTP_PASS, 
	SMTP_FROM,
	RESEND_API_KEY,
	RESEND_FROM_DOMAIN,
	POSTGRES_HOST, 
	POSTGRES_PORT, 
	POSTGRES_DB, 
	POSTGRES_USER, 
	POSTGRES_PASSWORD 
} from '$env/static/private';

// Load environment variables with fallbacks
export const env = {
	SMTP_HOST: SMTP_HOST || 'smtp.ethereal.email',
	SMTP_PORT: SMTP_PORT || '587',
	SMTP_USER: SMTP_USER || 'labamihxwbdd2zyq@ethereal.email',
	SMTP_PASS: SMTP_PASS || '2WrecKRXRjVSgP727Y',
	SMTP_FROM: SMTP_FROM || SMTP_USER || 'labamihxwbdd2zyq@ethereal.email',
	RESEND_API_KEY: RESEND_API_KEY || 're_your_api_key_here',
	RESEND_FROM_DOMAIN: RESEND_FROM_DOMAIN || 'resend.dev', // Your custom domain
	POSTGRES_HOST: POSTGRES_HOST || 'localhost',
	POSTGRES_PORT: POSTGRES_PORT || '5432',
	POSTGRES_DB: POSTGRES_DB || 'auth_app',
	POSTGRES_USER: POSTGRES_USER || 'postgres',
	POSTGRES_PASSWORD: POSTGRES_PASSWORD || '12345678',
};

// Debug environment variables in development
if (dev) {
	console.log('🔍 Environment variables loaded:');
	console.log('📧 SMTP_HOST:', env.SMTP_HOST);
	console.log('📧 SMTP_USER:', env.SMTP_USER);
	console.log('📧 SMTP_FROM:', env.SMTP_FROM);
	console.log('📧 SMTP_PASS:', env.SMTP_PASS ? '***SET***' : 'NOT SET');
	console.log('📧 RESEND_API_KEY:', env.RESEND_API_KEY ? '***SET***' : 'NOT SET');
	console.log('📧 RESEND_FROM_DOMAIN:', env.RESEND_FROM_DOMAIN);
	console.log('🗄️ POSTGRES_HOST:', env.POSTGRES_HOST);
}


