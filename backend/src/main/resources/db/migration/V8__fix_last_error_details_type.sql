-- Fix last_error_details column type from varchar to jsonb
-- This migration addresses a schema mismatch where the column was created as varchar
-- but the application expects it to be jsonb

DO $$
BEGIN
    -- Check if the column exists and is varchar
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'jobs' 
        AND column_name = 'last_error_details' 
        AND data_type = 'character varying'
    ) THEN
        -- Alter the column to jsonb
        ALTER TABLE jobs 
        ALTER COLUMN last_error_details TYPE jsonb 
        USING last_error_details::jsonb;
    END IF;
END $$;
