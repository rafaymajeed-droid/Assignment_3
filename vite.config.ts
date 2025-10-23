import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	// Load environment variables
	const env = loadEnv(mode, process.cwd(), '');
	
	return {
		plugins: [sveltekit()],
		server: {
			port: parseInt(env.PORT || '5173'),
			strictPort: false
		},
		define: {
			global: 'globalThis',
			// Make environment variables available
			'process.env.SMTP_HOST': JSON.stringify(env.SMTP_HOST),
			'process.env.SMTP_PORT': JSON.stringify(env.SMTP_PORT),
			'process.env.SMTP_USER': JSON.stringify(env.SMTP_USER),
			'process.env.SMTP_PASS': JSON.stringify(env.SMTP_PASS),
			'process.env.POSTGRES_HOST': JSON.stringify(env.POSTGRES_HOST),
			'process.env.POSTGRES_PORT': JSON.stringify(env.POSTGRES_PORT),
			'process.env.POSTGRES_DB': JSON.stringify(env.POSTGRES_DB),
			'process.env.POSTGRES_USER': JSON.stringify(env.POSTGRES_USER),
			'process.env.POSTGRES_PASSWORD': JSON.stringify(env.POSTGRES_PASSWORD),
			'process.env.GOOGLE_GENERATIVE_AI_API_KEY': JSON.stringify(env.GOOGLE_GENERATIVE_AI_API_KEY),
		},
		ssr: {
			external: ['pg', 'pg-native'],
			noExternal: ['crypto']
		},
		optimizeDeps: {
			exclude: ['pg', 'pg-native']
		},
		// Note: Avoid aliasing Node builtins to browser polyfills in SvelteKit.
		// This can inject CJS bundles into the client/SSR runtime and cause errors like
		// "exports is not defined" during dev overlay. If crypto is required, use Web Crypto
		// (globalThis.crypto.subtle) or isolate Node-only code to server-side modules.
	};
});
