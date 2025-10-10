-- Add forking fields to messages table
ALTER TABLE messages 
ADD COLUMN "parentId" TEXT,
ADD COLUMN "versionGroupId" UUID DEFAULT gen_random_uuid(),
ADD COLUMN "versionNumber" INTEGER DEFAULT 1,
ADD COLUMN "isEdited" BOOLEAN DEFAULT false,
ADD COLUMN "isActive" BOOLEAN DEFAULT true,
ADD COLUMN "updatedAt" TIMESTAMP DEFAULT NOW();

-- Create index for better performance on version queries
CREATE INDEX idx_messages_version_group ON messages("versionGroupId");
CREATE INDEX idx_messages_parent_id ON messages("parentId");
CREATE INDEX idx_messages_active ON messages("isActive");

-- Update existing messages to have proper version groups
UPDATE messages SET "versionGroupId" = gen_random_uuid() WHERE "versionGroupId" IS NULL;
