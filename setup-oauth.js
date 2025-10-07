#!/usr/bin/env node

/**
 * OAuth Configuration Setup Script
 * This script helps you set up OAuth providers for Google and GitHub
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupOAuth() {
  console.log('\n🔐 OAUTH CONFIGURATION SETUP');
  console.log('=====================================');
  console.log('This will help you configure OAuth providers for Google and GitHub.\n');

  console.log('📋 OAUTH PROVIDER OPTIONS:');
  console.log('1. Google OAuth (Recommended)');
  console.log('2. GitHub OAuth');
  console.log('3. Both Google and GitHub');
  console.log('4. Skip OAuth setup\n');

  const choice = await question('Choose an option (1-4): ');

  let oauthConfig = '';

  if (choice === '1' || choice === '3') {
    console.log('\n🔵 GOOGLE OAUTH SETUP');
    console.log('=====================================');
    console.log('1. Go to https://console.developers.google.com/');
    console.log('2. Create a new project or select existing one');
    console.log('3. Enable Google+ API');
    console.log('4. Go to Credentials > Create Credentials > OAuth 2.0 Client IDs');
    console.log('5. Set Application type to "Web application"');
    console.log('6. Add authorized redirect URI: http://localhost:5173/api/auth/callback/google');
    console.log('7. Copy Client ID and Client Secret\n');

    const googleClientId = await question('Enter your Google Client ID: ');
    const googleClientSecret = await question('Enter your Google Client Secret: ');

    oauthConfig += `
# Google OAuth Provider
GOOGLE_CLIENT_ID=${googleClientId}
GOOGLE_CLIENT_SECRET=${googleClientSecret}`;
  }

  if (choice === '2' || choice === '3') {
    console.log('\n🟣 GITHUB OAUTH SETUP');
    console.log('=====================================');
    console.log('1. Go to https://github.com/settings/applications/new');
    console.log('2. Fill in Application name: "Your App Name"');
    console.log('3. Set Homepage URL: http://localhost:5173');
    console.log('4. Set Authorization callback URL: http://localhost:5173/api/auth/callback/github');
    console.log('5. Click "Register application"');
    console.log('6. Copy Client ID and Client Secret\n');

    const githubClientId = await question('Enter your GitHub Client ID: ');
    const githubClientSecret = await question('Enter your GitHub Client Secret: ');

    oauthConfig += `
# GitHub OAuth Provider
GITHUB_CLIENT_ID=${githubClientId}
GITHUB_CLIENT_SECRET=${githubClientSecret}`;
  }

  if (choice === '4') {
    console.log('\n⏭️  SKIPPING OAUTH SETUP');
    console.log('=====================================');
    console.log('OAuth providers will not be configured.');
    console.log('Users will only be able to sign in with email/password.\n');
    rl.close();
    return;
  }

  // Read current .env file
  const envPath = path.join(process.cwd(), '.env');
  let envContent = '';
  
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  }

  // Remove existing OAuth config if present
  envContent = envContent.replace(/# OAUTH CONFIGURATION[\s\S]*?(?=\n# |$)/g, '');

  // Add new OAuth config
  envContent += `
# =============================================
# OAUTH CONFIGURATION${oauthConfig}
`;

  // Write the updated .env file
  fs.writeFileSync(envPath, envContent);

  console.log('\n✅ OAUTH CONFIGURATION COMPLETE!');
  console.log('=====================================');
  console.log('📁 Updated .env file with OAuth settings');
  console.log('🔄 Restart your development server to apply changes');
  console.log('🔐 OAuth login buttons will appear on the auth page');
  console.log('🎉 Users can now sign in with Google and/or GitHub!\n');

  if (choice === '1' || choice === '3') {
    console.log('🔵 GOOGLE OAUTH:');
    console.log('- Users can sign in with their Google accounts');
    console.log('- Email verification is automatic for OAuth users');
    console.log('- Profile picture and name are imported from Google');
  }

  if (choice === '2' || choice === '3') {
    console.log('🟣 GITHUB OAUTH:');
    console.log('- Users can sign in with their GitHub accounts');
    console.log('- Email verification is automatic for OAuth users');
    console.log('- Profile picture and name are imported from GitHub');
  }

  console.log('\n📝 IMPORTANT NOTES:');
  console.log('- OAuth users are automatically assigned "user" role');
  console.log('- Admins can promote OAuth users to admin via the admin dashboard');
  console.log('- OAuth users do not need to verify their email separately');
  console.log('- Make sure your redirect URIs match exactly in the OAuth provider settings');

  rl.close();
}

setupOAuth().catch(console.error);
