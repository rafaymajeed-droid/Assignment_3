import fs from 'fs';
import readline from 'readline';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '.env');

const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout
});

function askQuestion(query) {
	return new Promise(resolve => rl.question(query, resolve));
}

async function setupGeminiAPI() {
	console.log('\n🤖 GEMINI AI API SETUP');
	console.log('=====================================');
	console.log('This will help you configure the Gemini API for AI Chat functionality.\n');

	console.log('📋 GEMINI API SETUP STEPS:');
	console.log('1. Go to https://makersuite.google.com/app/apikey');
	console.log('2. Sign in with your Google account');
	console.log('3. Click "Create API Key"');
	console.log('4. Copy the generated API key');
	console.log('5. Paste it below\n');

	const geminiApiKey = await askQuestion('Enter your Gemini API Key: ');

	if (!geminiApiKey.trim()) {
		console.log('\n❌ No API key provided. Setup cancelled.');
		rl.close();
		return;
	}

	// Read existing .env file
	let envContent = '';
	if (fs.existsSync(envPath)) {
		envContent = fs.readFileSync(envPath, 'utf8');
	}

	// Update or add GEMINI_API_KEY
	const updateEnv = (key, value) => {
		const regex = new RegExp(`^${key}=.*`, 'm');
		if (envContent.match(regex)) {
			envContent = envContent.replace(regex, `${key}=${value}`);
		} else {
			envContent += `\n${key}=${value}`;
		}
	};

	updateEnv('GEMINI_API_KEY', geminiApiKey);

	// Write updated .env file
	fs.writeFileSync(envPath, envContent.trim() + '\n');
	console.log('\n✅ Gemini API key saved to .env file\n');

	console.log('🔵 NEXT STEPS:');
	console.log('1. Restart your development server: npm run dev');
	console.log('2. Test AI Chat at: http://localhost:5173/chat');
	console.log('3. Make sure you are logged in to access the chat feature\n');

	console.log('📝 NOTES:');
	console.log('- The AI Chat feature requires authentication');
	console.log('- Only logged-in users can access /chat');
	console.log('- API usage may have rate limits and costs');
	console.log('- Keep your API key secure and never commit it to version control\n');

	rl.close();
}

setupGeminiAPI().catch(console.error);
