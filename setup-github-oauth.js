#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔵 GITHUB OAUTH SETUP =====================================');
console.log('');
console.log('1. Go to https://github.com/settings/applications/new');
console.log('2. Fill in the application details:');
console.log('   - Application name: "Your Auth App"');
console.log('   - Homepage URL: http://localhost:5173');
console.log('   - Authorization callback URL: http://localhost:5173/api/auth/callback/github');
console.log('3. Click "Register application"');
console.log('4. Copy the Client ID and Client Secret');
console.log('');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Enter your GitHub Client ID: ', (clientId) => {
  rl.question('Enter your GitHub Client Secret: ', (clientSecret) => {
    
    // Read existing .env file or create new one
    const envPath = path.join(__dirname, '.env');
    let envContent = '';
    
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    } else {
      // Create from env.example
      const examplePath = path.join(__dirname, 'env.example');
      if (fs.existsSync(examplePath)) {
        envContent = fs.readFileSync(examplePath, 'utf8');
      }
    }
    
    // Update or add GitHub OAuth credentials
    const lines = envContent.split('\n');
    let updated = false;
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('GITHUB_CLIENT_ID=')) {
        lines[i] = `GITHUB_CLIENT_ID=${clientId}`;
        updated = true;
      } else if (lines[i].startsWith('GITHUB_CLIENT_SECRET=')) {
        lines[i] = `GITHUB_CLIENT_SECRET=${clientSecret}`;
        updated = true;
      }
    }
    
    // If not found, add them
    if (!updated) {
      lines.push('');
      lines.push('# GitHub OAuth Provider');
      lines.push(`GITHUB_CLIENT_ID=${clientId}`);
      lines.push(`GITHUB_CLIENT_SECRET=${clientSecret}`);
    }
    
    // Write updated .env file
    fs.writeFileSync(envPath, lines.join('\n'));
    
    console.log('');
    console.log('✅ GitHub OAuth credentials saved to .env file');
    console.log('');
    console.log('🔵 NEXT STEPS:');
    console.log('1. Restart your development server: npm run dev');
    console.log('2. Test GitHub OAuth login at: http://localhost:5173/auth');
    console.log('');
    
    rl.close();
  });
});