-- Manual fix for Render PostgreSQL
-- Run this in the Render PostgreSQL dashboard → SQL interface

-- Fix the last_error_details column type
DO $$
BEGIN
    -- Check if column exists and needs fixing
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'jobs' 
        AND column_name = 'last_error_details' 
        AND data_type = 'character varying'
    ) THEN
        -- Alter column to jsonb
        ALTER TABLE jobs 
        ALTER COLUMN last_error_details TYPE jsonb 
        USING last_error_details::jsonb;
        
        RAISE NOTICE 'Successfully fixed last_error_details column type';
    ELSE
        RAISE NOTICE 'last_error_details column is already jsonb or does not exist';
    END IF;
END $$;
