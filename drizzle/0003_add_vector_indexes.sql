-- Add vector indexes for better performance
-- This migration should run after the embeddings table is created

-- Create index for cosine similarity search on embeddings
-- Using ivfflat index for approximate nearest neighbor search
CREATE INDEX IF NOT EXISTS embeddings_vector_cosine_idx 
ON embeddings USING ivfflat (vector vector_cosine_ops) 
WITH (lists = 100);

-- Alternative: Create index for L2 distance (Euclidean distance)
-- CREATE INDEX IF NOT EXISTS embeddings_vector_l2_idx 
-- ON embeddings USING ivfflat (vector vector_l2_ops) 
-- WITH (lists = 100);

-- Alternative: Create index for inner product
-- CREATE INDEX IF NOT EXISTS embeddings_vector_ip_idx 
-- ON embeddings USING ivfflat (vector vector_ip_ops) 
-- WITH (lists = 100);

-- Note: Choose the appropriate distance metric based on your use case:
-- - vector_cosine_ops: Cosine similarity (most common for text embeddings)
-- - vector_l2_ops: Euclidean distance
-- - vector_ip_ops: Inner product
