import { json } from '@sveltejs/kit';
import { db } from '$lib/db';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async () => {
	try {
		console.log('🔵 Initializing database tables...');
		
		// Create conversations table
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS conversations (
				id TEXT PRIMARY KEY,
				"userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				title TEXT NOT NULL,
				"createdAt" TIMESTAMP DEFAULT NOW() NOT NULL,
				"updatedAt" TIMESTAMP DEFAULT NOW() NOT NULL
			)
		`);
		console.log('✅ Created conversations table');
		
		// Create messages table
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS messages (
				id TEXT PRIMARY KEY,
				"conversationId" TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
				role TEXT NOT NULL,
				content TEXT NOT NULL,
				"createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
			)
		`);
		console.log('✅ Created messages table');
		
		// Create indexes
		await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations("userId")`);
		await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations("updatedAt")`);
		await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages("conversationId")`);
		await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages("createdAt")`);
		console.log('✅ Created indexes');
		
		console.log('🎉 Database initialization complete!');
		
		return json({ 
			success: true, 
			message: 'Database tables created successfully' 
		});
	} catch (error) {
		console.error('❌ Database initialization error:', error);
		return json({ 
			success: false, 
			error: 'Failed to create database tables' 
		}, { status: 500 });
	}
};
