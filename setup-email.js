#!/usr/bin/env node

/**
 * Email Configuration Setup Script
 * This script helps you set up email configuration for password reset functionality
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupEmailConfig() {
  console.log('\n🔧 EMAIL CONFIGURATION SETUP');
  console.log('=====================================');
  console.log('This will help you configure email settings for password reset functionality.\n');

  console.log('📧 EMAIL PROVIDER OPTIONS:');
  console.log('1. Gmail SMTP (Free, requires App Password)');
  console.log('2. Resend API (Recommended for production)');
  console.log('3. Skip email setup (password reset will show links in console)\n');

  const choice = await question('Choose an option (1-3): ');

  let envContent = `# =============================================
# AUTHENTICATION APPLICATION - ENVIRONMENT CONFIGURATION
# =============================================
# This file contains your actual environment variables
# NEVER commit this file to version control

# =============================================
# DATABASE CONFIGURATION (REQUIRED)
# =============================================
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=auth_app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=12345678

# =============================================
# AUTHENTICATION CONFIGURATION (REQUIRED)
# =============================================
SESSION_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2

# =============================================
# APPLICATION CONFIGURATION
# =============================================
NODE_ENV=development
APP_URL=http://localhost:5173

# =============================================
# EMAIL CONFIGURATION
# =============================================`;

  if (choice === '1') {
    console.log('\n📧 GMAIL SMTP SETUP');
    console.log('=====================================');
    console.log('To use Gmail SMTP, you need to:');
    console.log('1. Enable 2-Factor Authentication on your Gmail account');
    console.log('2. Go to Google Account settings > Security > App passwords');
    console.log('3. Generate an app password for "Mail"');
    console.log('4. Use that app password below (not your regular Gmail password)\n');

    const gmailEmail = await question('Enter your Gmail address: ');
    const gmailPassword = await question('Enter your Gmail App Password: ');
    const fromEmail = await question('Enter sender email (or press Enter to use Gmail address): ');

    envContent += `
# Gmail SMTP settings
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=${gmailEmail}
SMTP_PASS=${gmailPassword}
SMTP_FROM=${fromEmail || gmailEmail}`;

  } else if (choice === '2') {
    console.log('\n📧 RESEND API SETUP');
    console.log('=====================================');
    console.log('1. Go to https://resend.com/api-keys');
    console.log('2. Create an account and get your API key');
    console.log('3. Enter the API key below\n');

    const resendKey = await question('Enter your Resend API key: ');
    const fromDomain = await question('Enter your domain (or press Enter for resend.dev): ');

    envContent += `
# Resend API settings
RESEND_API_KEY=${resendKey}
RESEND_FROM_DOMAIN=${fromDomain || 'resend.dev'}`;

  } else {
    console.log('\n⏭️  SKIPPING EMAIL SETUP');
    console.log('=====================================');
    console.log('Password reset links will be displayed in the console/terminal instead of being sent via email.');
    console.log('This is fine for development but not recommended for production.\n');
  }

  envContent += `

# =============================================
# SECURITY CONFIGURATION
# =============================================
BCRYPT_ROUNDS=12
SESSION_MAX_AGE=604800000
TOKEN_EXPIRY_HOURS=24
RESET_TOKEN_EXPIRY_HOURS=1

# =============================================
# DEVELOPMENT CONFIGURATION
# =============================================
DEBUG=true
LOG_LEVEL=info`;

  // Write the .env file
  const envPath = path.join(process.cwd(), '.env');
  fs.writeFileSync(envPath, envContent);

  console.log('\n✅ CONFIGURATION COMPLETE!');
  console.log('=====================================');
  console.log('📁 Created .env file with your settings');
  console.log('🔄 Restart your development server to apply changes');
  console.log('📧 Password reset emails should now work!\n');

  if (choice === '1') {
    console.log('🔍 TESTING GMAIL SMTP:');
    console.log('If you encounter issues, check:');
    console.log('- Gmail 2FA is enabled');
    console.log('- App password is correct');
    console.log('- Less secure app access is not needed (use App passwords instead)');
  }

  rl.close();
}

setupEmailConfig().catch(console.error);
