import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { conversations, messages } from './src/lib/schema.js';

// Database connection
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/auth_app';
const client = postgres(connectionString);
const db = drizzle(client);

async function deleteAllConversations() {
    try {
        console.log('🗑️ Deleting all conversations and messages...');
        
        // First, delete all messages
        const deletedMessages = await db.delete(messages);
        console.log(`💬 Deleted all messages`);
        
        // Then, delete all conversations
        const deletedConversations = await db.delete(conversations);
        console.log(`📋 Deleted all conversations`);
        
        console.log('✅ All conversations and messages have been deleted from the database');
        
    } catch (error) {
        console.error('❌ Error deleting conversations:', error);
    } finally {
        await client.end();
        process.exit(0);
    }
}

deleteAllConversations();
