-- Migration: Add updated_at column to analysis_reports table
-- Date: 2025-11-06
-- Purpose: Fix face shape merge functionality

-- Add updated_at column if it doesn't exist
ALTER TABLE analysis_reports 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create trigger to automatically update updated_at on row modification
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop trigger if it exists (idempotent)
DROP TRIGGER IF EXISTS update_analysis_reports_updated_at ON analysis_reports;

-- Create trigger
CREATE TRIGGER update_analysis_reports_updated_at
    BEFORE UPDATE ON analysis_reports
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Backfill existing rows (set updated_at = created_at for existing records)
UPDATE analysis_reports 
SET updated_at = created_at 
WHERE updated_at IS NULL;

-- Add comment for documentation
COMMENT ON COLUMN analysis_reports.updated_at IS 'Timestamp of last modification, automatically updated by trigger';

-- Verify the migration
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'analysis_reports' 
AND column_name = 'updated_at';
