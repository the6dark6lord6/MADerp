-- Apply media_asset schema changes manually
-- Run with: sqlite3 .data/local.db < scripts/apply-media-schema.sql

-- Disable foreign keys temporarily
PRAGMA foreign_keys = OFF;

-- Add new columns if they don't exist
ALTER TABLE media_asset ADD COLUMN deleted_at INTEGER;
ALTER TABLE media_asset ADD COLUMN phase TEXT;
ALTER TABLE media_asset ADD COLUMN label TEXT;
ALTER TABLE media_asset ADD COLUMN display_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE media_asset ADD COLUMN reviewed_by TEXT;
ALTER TABLE media_asset ADD COLUMN reviewed_at INTEGER;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_media_incident_phase ON media_asset(incident_id, phase, deleted_at);
CREATE INDEX IF NOT EXISTS idx_media_deleted ON media_asset(deleted_at);

-- Set default values for existing records
UPDATE media_asset 
SET 
  phase = 'arrival',
  label = filename,
  display_order = 0
WHERE phase IS NULL;

-- Re-enable foreign keys
PRAGMA foreign_keys = ON;

-- Verify
SELECT 'Schema updated successfully' as status;
PRAGMA table_info(media_asset);
