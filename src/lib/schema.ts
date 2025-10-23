import { pgTable, serial, text, timestamp, boolean, integer, uuid, jsonb, real, customType } from 'drizzle-orm/pg-core';

// Define custom vector type for pgvector
const vector = customType<{ data: number[]; driverData: string }>({
	dataType() {
		return 'vector(384)';
	},
	fromDriver(value: string): number[] {
		return value.slice(1, -1).split(',').map(Number);
	},
	toDriver(value: number[]): string {
		return `[${value.join(',')}]`;
	},
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password'),
  emailVerified: timestamp('emailVerified'),
  name: text('name'),
  image: text('image'),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('providerAccountId').notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'), // Changed to integer to match NextAuth expectations
  token_type: text('token_type'),
  scope: text('scope'),
  id_token: text('id_token'),
  session_state: text('session_state'),
});

export const sessions = pgTable('sessions', {
  sessionToken: text('sessionToken').primaryKey(),
  userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires').notNull(),
});

export const verificationTokens = pgTable('verificationTokens', {
	identifier: text('identifier').notNull(),
	token: text('token').notNull().unique(),
	expires: timestamp('expires').notNull(),
});

// New table for email verification tokens
export const emailVerificationTokens = pgTable('emailVerificationTokens', {
	id: text('id').primaryKey(),
	userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
	token: text('token').notNull().unique(),
	expires: timestamp('expires').notNull(),
	createdAt: timestamp('createdAt').defaultNow(),
});

// New table for password reset tokens
export const passwordResetTokens = pgTable('passwordResetTokens', {
	id: text('id').primaryKey(),
	userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
	token: text('token').notNull().unique(),
	expires: timestamp('expires').notNull(),
	createdAt: timestamp('createdAt').defaultNow(),
});

// Chat conversations table
export const conversations = pgTable('conversations', {
	id: text('id').primaryKey(),
	userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	createdAt: timestamp('createdAt').defaultNow().notNull(),
	updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Chat messages table
export const messages = pgTable('messages', {
	id: text('id').primaryKey(),
	conversationId: text('conversationId').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
	role: text('role').notNull(), // 'user' or 'assistant'
	content: text('content').notNull(),
	parentId: text('parentId'), // nullable, points to previous message in conversation
	versionGroupId: uuid('versionGroupId').defaultRandom(), // groups versions of the same "slot" in conversation
	versionNumber: integer('versionNumber').default(1), // increments on each edit/regeneration
	isEdited: boolean('isEdited').default(false), // marks if this is an edited version
	isActive: boolean('isActive').default(true), // marks if this version is currently active in the conversation
	createdAt: timestamp('createdAt').defaultNow().notNull(),
	updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Documents table - stores file information and metadata
export const documents = pgTable('documents', {
    id: text('id').primaryKey(),
    userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('fileName').notNull(),
    content: text('content').notNull(),
    filePath: text('filePath').notNull(),
    fileSize: integer('fileSize'), // in bytes
    mimeType: text('mimeType'),
    metadata: jsonb('metadata'),
    uploadedAt: timestamp('uploadedAt').defaultNow().notNull(),
    processedAt: timestamp('processedAt'),
    status: text('status').notNull().default('uploaded'),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Chunks table - stores text content broken down from documents
export const chunks = pgTable('chunks', {
    id: text('id').primaryKey(),
    documentId: text('documentId').notNull().references(() => documents.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    chunkIndex: integer('chunkIndex').notNull(), // order within the document
    startPosition: integer('startPosition'),
    endPosition: integer('endPosition'),
    tokenCount: integer('tokenCount'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// Embeddings table - stores vector embeddings for chunks
export const embeddings = pgTable('embeddings', {
    id: text('id').primaryKey(),
    chunkId: text('chunkId').notNull().references(() => chunks.id, { onDelete: 'cascade' }),
    vector: vector('vector').notNull(), // pgvector column for embeddings (384 dimensions for all-MiniLM-L6-v2)
    modelName: text('modelName').notNull(),
    modelVersion: text('modelVersion'),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Account = typeof accounts.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type VerificationToken = typeof verificationTokens.$inferSelect;
export type EmailVerificationToken = typeof emailVerificationTokens.$inferSelect;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// New types for vector storage tables
export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type Chunk = typeof chunks.$inferSelect;
export type NewChunk = typeof chunks.$inferInsert;
export type Embedding = typeof embeddings.$inferSelect;
export type NewEmbedding = typeof embeddings.$inferInsert;
