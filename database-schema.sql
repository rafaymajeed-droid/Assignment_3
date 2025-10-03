-- Authentication Application Database Schema
-- PostgreSQL Database Schema for SvelteKit Authentication App
-- Generated from Drizzle ORM schema definitions

-- Enable UUID extension for better ID generation (optional)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- USERS TABLE
-- =============================================
-- Main user accounts table with authentication and profile data
CREATE TABLE IF NOT EXISTS "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL UNIQUE,
	"password" text,
	"emailVerified" timestamp,
	"name" text,
	"image" text,
	"role" text NOT NULL DEFAULT 'user',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- =============================================
-- ACCOUNTS TABLE
-- =============================================
-- OAuth provider accounts (for future OAuth integration)
CREATE TABLE IF NOT EXISTS "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"providerAccountId" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" timestamp,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	CONSTRAINT "accounts_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE cascade
);

-- =============================================
-- SESSIONS TABLE
-- =============================================
-- User session management for authentication
CREATE TABLE IF NOT EXISTS "sessions" (
	"sessionToken" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"expires" timestamp NOT NULL,
	CONSTRAINT "sessions_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE cascade
);

-- =============================================
-- VERIFICATION TOKENS TABLE
-- =============================================
-- General verification tokens (legacy table)
CREATE TABLE IF NOT EXISTS "verificationTokens" (
	"identifier" text NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expires" timestamp NOT NULL
);

-- =============================================
-- EMAIL VERIFICATION TOKENS TABLE
-- =============================================
-- Email verification workflow tokens
CREATE TABLE IF NOT EXISTS "emailVerificationTokens" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expires" timestamp NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	CONSTRAINT "emailVerificationTokens_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE cascade
);

-- =============================================
-- PASSWORD RESET TOKENS TABLE
-- =============================================
-- Password reset workflow tokens
CREATE TABLE IF NOT EXISTS "passwordResetTokens" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expires" timestamp NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	CONSTRAINT "passwordResetTokens_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE cascade
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Users table indexes
CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users" ("email");
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users" ("role");
CREATE INDEX IF NOT EXISTS "users_created_at_idx" ON "users" ("created_at");

-- Sessions table indexes
CREATE INDEX IF NOT EXISTS "sessions_userId_idx" ON "sessions" ("userId");
CREATE INDEX IF NOT EXISTS "sessions_expires_idx" ON "sessions" ("expires");

-- Accounts table indexes
CREATE INDEX IF NOT EXISTS "accounts_userId_idx" ON "accounts" ("userId");
CREATE INDEX IF NOT EXISTS "accounts_provider_idx" ON "accounts" ("provider");

-- Email verification tokens indexes
CREATE INDEX IF NOT EXISTS "emailVerificationTokens_userId_idx" ON "emailVerificationTokens" ("userId");
CREATE INDEX IF NOT EXISTS "emailVerificationTokens_token_idx" ON "emailVerificationTokens" ("token");
CREATE INDEX IF NOT EXISTS "emailVerificationTokens_expires_idx" ON "emailVerificationTokens" ("expires");

-- Password reset tokens indexes
CREATE INDEX IF NOT EXISTS "passwordResetTokens_userId_idx" ON "passwordResetTokens" ("userId");
CREATE INDEX IF NOT EXISTS "passwordResetTokens_token_idx" ON "passwordResetTokens" ("token");
CREATE INDEX IF NOT EXISTS "passwordResetTokens_expires_idx" ON "passwordResetTokens" ("expires");

-- Verification tokens indexes
CREATE INDEX IF NOT EXISTS "verificationTokens_token_idx" ON "verificationTokens" ("token");
CREATE INDEX IF NOT EXISTS "verificationTokens_expires_idx" ON "verificationTokens" ("expires");

-- =============================================
-- TRIGGERS FOR AUTOMATIC TIMESTAMP UPDATES
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for users table
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON "users" 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- SAMPLE DATA (OPTIONAL)
-- =============================================

-- Insert sample admin user (password: admin123)
-- Password hash generated with bcryptjs (salt rounds: 12)
INSERT INTO "users" (
    "id", 
    "email", 
    "password", 
    "name", 
    "role", 
    "emailVerified", 
    "created_at", 
    "updated_at"
) VALUES (
    'admin-user-id-12345',
    'admin@example.com',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J5K5Q5Q5O', -- admin123
    'Admin User',
    'admin',
    now(),
    now(),
    now()
) ON CONFLICT ("email") DO NOTHING;

-- =============================================
-- COMMENTS AND DOCUMENTATION
-- =============================================

COMMENT ON TABLE "users" IS 'Main user accounts table with authentication and profile data';
COMMENT ON COLUMN "users"."id" IS 'Unique user identifier (text-based)';
COMMENT ON COLUMN "users"."email" IS 'User email address (unique)';
COMMENT ON COLUMN "users"."password" IS 'Hashed password using bcryptjs';
COMMENT ON COLUMN "users"."emailVerified" IS 'Timestamp when email was verified';
COMMENT ON COLUMN "users"."name" IS 'User display name';
COMMENT ON COLUMN "users"."image" IS 'User profile image URL';
COMMENT ON COLUMN "users"."role" IS 'User role: user or admin';
COMMENT ON COLUMN "users"."created_at" IS 'Account creation timestamp';
COMMENT ON COLUMN "users"."updated_at" IS 'Last update timestamp';

COMMENT ON TABLE "sessions" IS 'User session management for authentication';
COMMENT ON COLUMN "sessions"."sessionToken" IS 'Unique session token';
COMMENT ON COLUMN "sessions"."userId" IS 'Reference to users table';
COMMENT ON COLUMN "sessions"."expires" IS 'Session expiration timestamp';

COMMENT ON TABLE "accounts" IS 'OAuth provider accounts for future integration';
COMMENT ON TABLE "emailVerificationTokens" IS 'Email verification workflow tokens';
COMMENT ON TABLE "passwordResetTokens" IS 'Password reset workflow tokens';
COMMENT ON TABLE "verificationTokens" IS 'General verification tokens (legacy)';

-- =============================================
-- SECURITY CONSIDERATIONS
-- =============================================

-- Ensure proper permissions are set
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO your_app_user;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_user;

-- =============================================
-- MAINTENANCE QUERIES
-- =============================================

-- Clean up expired sessions (run periodically)
-- DELETE FROM "sessions" WHERE "expires" < now();

-- Clean up expired email verification tokens (run periodically)
-- DELETE FROM "emailVerificationTokens" WHERE "expires" < now();

-- Clean up expired password reset tokens (run periodically)
-- DELETE FROM "passwordResetTokens" WHERE "expires" < now();

-- =============================================
-- SCHEMA VALIDATION QUERIES
-- =============================================

-- Check table existence
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Check foreign key constraints
-- SELECT 
--     tc.table_name, 
--     kcu.column_name, 
--     ccu.table_name AS foreign_table_name,
--     ccu.column_name AS foreign_column_name 
-- FROM 
--     information_schema.table_constraints AS tc 
--     JOIN information_schema.key_column_usage AS kcu
--       ON tc.constraint_name = kcu.constraint_name
--       AND tc.table_schema = kcu.table_schema
--     JOIN information_schema.constraint_column_usage AS ccu
--       ON ccu.constraint_name = tc.constraint_name
--       AND ccu.table_schema = tc.table_schema
-- WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema='public';

-- Check indexes
-- SELECT indexname, tablename, indexdef FROM pg_indexes WHERE schemaname = 'public';
