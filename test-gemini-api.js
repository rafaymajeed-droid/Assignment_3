import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { config } from 'dotenv';

// Load environment variables
config();

async function testGeminiAPI() {
    try {
        console.log('🧪 Testing Google Gemini API...\n');
        
        // Check if API key is configured
        const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!apiKey) {
            console.log('❌ GOOGLE_GENERATIVE_AI_API_KEY not found in .env file');
            console.log('📝 Please add your API key to the .env file:');
            console.log('   GOOGLE_GENERATIVE_AI_API_KEY=your_actual_api_key_here');
            return;
        }
        
        if (apiKey === 'your_gemini_api_key_here') {
            console.log('❌ Please replace the placeholder API key with your actual key');
            console.log('📝 Get your API key from: https://makersuite.google.com/app/apikey');
            return;
        }
        
        console.log('✅ API key found in environment');
        console.log('🤖 Testing API connection...\n');
        
        // Configure Gemini
        const model = google('gemini-2.0-flash-exp');
        
        // Test with a simple message
        const result = await generateText({
            model,
            messages: [
                {
                    role: 'user',
                    content: 'Hello! Can you respond with "API test successful"?'
                }
            ],
        });
        
        console.log('✅ API Test Successful!');
        console.log('🤖 AI Response:', result.text);
        console.log('\n🎉 Your chat should now work properly!');
        
    } catch (error) {
        console.error('❌ API Test Failed:', error.message);
        
        if (error.message.includes('API key')) {
            console.log('\n💡 Solution: Check your API key in the .env file');
        } else if (error.message.includes('quota')) {
            console.log('\n💡 Solution: You may have exceeded your API quota');
        } else {
            console.log('\n💡 Solution: Check your internet connection and try again');
        }
    }
}

testGeminiAPI();
