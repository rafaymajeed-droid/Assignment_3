import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { conversations, messages } from './src/lib/schema.js';

// Database connection
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/auth_app';
const client = postgres(connectionString);
const db = drizzle(client);

async function checkConversations() {
    try {
        console.log('🔍 Checking conversations in database...');
        
        // Get all conversations
        const allConversations = await db.select().from(conversations);
        console.log(`📋 Total conversations in database: ${allConversations.length}`);
        
        if (allConversations.length > 0) {
            console.log('📝 Conversations found:');
            allConversations.forEach((conv, index) => {
                console.log(`${index + 1}. ID: ${conv.id}`);
                console.log(`   Title: ${conv.title}`);
                console.log(`   User ID: ${conv.userId}`);
                console.log(`   Created: ${conv.createdAt}`);
                console.log(`   Updated: ${conv.updatedAt}`);
                console.log('---');
            });
        } else {
            console.log('✅ No conversations found in database');
        }
        
        // Get all messages
        const allMessages = await db.select().from(messages);
        console.log(`💬 Total messages in database: ${allMessages.length}`);
        
        if (allMessages.length > 0) {
            console.log('📝 Messages found:');
            allMessages.forEach((msg, index) => {
                console.log(`${index + 1}. ID: ${msg.id}`);
                console.log(`   Conversation ID: ${msg.conversationId}`);
                console.log(`   Role: ${msg.role}`);
                console.log(`   Content: ${msg.content.substring(0, 50)}...`);
                console.log(`   Created: ${msg.createdAt}`);
                console.log('---');
            });
        } else {
            console.log('✅ No messages found in database');
        }
        
    } catch (error) {
        console.error('❌ Error checking database:', error);
    } finally {
        await client.end();
        process.exit(0);
    }
}

checkConversations();
