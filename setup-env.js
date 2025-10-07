#!/usr/bin/env node

import fs from 'fs';
import crypto from 'crypto';

console.log('🔧 Setting up Authentication App Environment...\n');

// Read the .env file
const envPath = '.env';
let envContent = fs.readFileSync(envPath, 'utf8');

// Generate a random session secret
const sessionSecret = crypto.randomBytes(32).toString('hex');

// Update the session secret
envContent = envContent.replace(
  /SESSION_SECRET=.*/,
  `SESSION_SECRET=${sessionSecret}`
);

// Set basic database configuration
envContent = envContent.replace(
  /POSTGRES_PASSWORD=.*/,
  'POSTGRES_PASSWORD=password'
);

// Write the updated .env file
fs.writeFileSync(envPath, envContent);

console.log('✅ Environment file configured!');
console.log('📝 Next steps:');
console.log('   1. Get Google Gemini API key from: https://makersuite.google.com/app/apikey');
console.log('   2. Add it to .env file: GOOGLE_GENERATIVE_AI_API_KEY=your_key_here');
console.log('   3. Start your database: npm run db:start');
console.log('   4. Run migrations: npm run db:push');
console.log('   5. Start the app: npm run dev');
console.log('\n🚀 Your app should work after these steps!');
