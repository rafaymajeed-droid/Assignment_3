-- Enable pgvector extension for vector operations
CREATE EXTENSION IF NOT EXISTS vector;

-- Create indexes for better performance on vector operations
-- Note: These will be added after the tables are created by the main migration

-- Index for similarity search on embeddings
-- This will be created after the embeddings table exists
-- CREATE INDEX ON embeddings USING ivfflat (vector vector_cosine_ops) WITH (lists = 100);
