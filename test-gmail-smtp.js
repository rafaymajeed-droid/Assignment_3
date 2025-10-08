#!/usr/bin/env node

/**
 * Test script for Gmail SMTP integration
 * Run with: npm run test:gmail-smtp
 */

import { config } from 'dotenv';
import nodemailer from 'nodemailer';

// Load environment variables
config();

async function testGmailSMTPIntegration() {
    console.log('🧪 TESTING GMAIL SMTP INTEGRATION');
    console.log('=====================================\n');

    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log('❌ Gmail SMTP not configured!');
        console.log('📝 Please add your Gmail SMTP settings to .env file');
        console.log('📄 Example:');
        console.log('SMTP_HOST=smtp.gmail.com');
        console.log('SMTP_PORT=587');
        console.log('SMTP_USER=your-email@gmail.com');
        console.log('SMTP_PASS=your-app-password');
        console.log('SMTP_FROM=your-email@gmail.com');
        process.exit(1);
    }

    console.log('✅ Gmail SMTP settings found in environment');
    console.log(`🔑 SMTP Host: ${process.env.SMTP_HOST}`);
    console.log(`🔑 SMTP User: ${process.env.SMTP_USER}`);
    console.log(`🔑 SMTP From: ${process.env.SMTP_FROM || process.env.SMTP_USER}`);

    // Test email details
    const testEmail = process.argv[2] || 'test@example.com';
    const testOTP = '123456';

    console.log(`\n📧 Testing with email: ${testEmail}`);
    console.log(`🔢 Test OTP: ${testOTP}`);

    try {
        console.log('\n📤 Sending test OTP email via Gmail SMTP...');
        
        // Initialize Gmail SMTP transporter
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT),
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
        
        // Send test email
        const emailData = await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: testEmail,
            subject: 'Your OTP Code - Gmail SMTP Test',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #333; text-align: center;">🧪 Gmail SMTP Test</h2>
                    <p>Hello,</p>
                    <p>This is a test email to verify Gmail SMTP integration.</p>
                    <p>Your test OTP code is: <strong style="font-size: 24px; color: #4F46E5;">${testOTP}</strong></p>
                    <div style="background-color: #f8f9fa; border: 2px dashed #4F46E5; border-radius: 8px; padding: 30px; text-align: center; margin: 30px 0;">
                        <span style="font-size: 36px; font-weight: bold; color: #4F46E5; letter-spacing: 10px; font-family: 'Courier New', monospace;">
                            ${testOTP}
                        </span>
                    </div>
                    <p style="text-align: center; font-weight: bold; color: #333;">
                        If you receive this email, Gmail SMTP integration is working!
                    </p>
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                    <p style="color: #999; font-size: 12px; text-align: center;">
                        Test email from MyApp - Gmail SMTP Integration
                    </p>
                </div>
            `,
            text: `Hello, this is a test email. Your test OTP code is: ${testOTP}`
        });

        console.log('\n✅ TEST SUCCESSFUL!');
        console.log('=====================================');
        console.log(`📧 Message ID: ${emailData.messageId}`);
        console.log(`📧 Service: Gmail SMTP`);
        console.log(`📧 Sent to inbox: YES`);
        console.log('=====================================');
        console.log('🎉 Gmail SMTP integration is working correctly!');
        console.log('📱 Check your email inbox for the test email');

    } catch (error) {
        console.log('\n❌ TEST FAILED!');
        console.log('=====================================');
        console.log(`❌ Error: ${error.message}`);
        console.log('=====================================');
        console.log('🔧 Please check your Gmail SMTP settings');
        console.log('📝 Make sure you have:');
        console.log('1. Enabled 2-Factor Authentication on Gmail');
        console.log('2. Generated an App Password for SMTP');
        console.log('3. Used the App Password (not your regular password)');
        
        // Log more details for debugging
        if (error.response) {
            console.log('📝 SMTP Response:', error.response);
        }
    }
}

// Usage instructions
if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('🧪 Gmail SMTP Integration Test');
    console.log('==================================');
    console.log('');
    console.log('Usage:');
    console.log('  npm run test:gmail-smtp [email@example.com]');
    console.log('');
    console.log('Examples:');
    console.log('  npm run test:gmail-smtp');
    console.log('  npm run test:gmail-smtp your-email@gmail.com');
    console.log('');
    console.log('Requirements:');
    console.log('  - Gmail SMTP settings in .env file');
    console.log('  - Gmail account with 2FA enabled');
    console.log('  - App Password generated for SMTP');
    console.log('');
    console.log('Setup Gmail App Password:');
    console.log('1. Go to Google Account settings');
    console.log('2. Security > 2-Step Verification');
    console.log('3. App passwords > Generate');
    console.log('4. Use the generated password in SMTP_PASS');
    process.exit(0);
}

// Run the test
testGmailSMTPIntegration().catch(console.error);



