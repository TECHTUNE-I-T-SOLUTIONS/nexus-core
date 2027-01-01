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

-- Add schedule_id column to jobs table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'jobs'
        AND column_name = 'schedule_id'
    ) THEN
        ALTER TABLE jobs ADD COLUMN schedule_id UUID REFERENCES schedules(id) ON DELETE SET NULL;
        RAISE NOTICE 'Successfully added schedule_id column to jobs table';
    ELSE
        RAISE NOTICE 'schedule_id column already exists in jobs table';
    END IF;
END $$;

-- Add unique constraint to prevent duplicate job generation for same schedule at same time
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uq_jobs_schedule_time'
    ) THEN
        CREATE UNIQUE INDEX uq_jobs_schedule_time ON jobs(schedule_id, scheduled_at) WHERE schedule_id IS NOT NULL;
        RAISE NOTICE 'Successfully added uq_jobs_schedule_time unique index';
    ELSE
        RAISE NOTICE 'uq_jobs_schedule_time index already exists';
    END IF;
END $$;

-- Add title column to jobs table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'jobs'
        AND column_name = 'title'
    ) THEN
        ALTER TABLE jobs ADD COLUMN title VARCHAR(255);
        RAISE NOTICE 'Successfully added title column to jobs table';
    ELSE
        RAISE NOTICE 'title column already exists in jobs table';
    END IF;
END $$;

-- Add email_notifications_enabled column to schedules table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'schedules'
        AND column_name = 'email_notifications_enabled'
    ) THEN
        ALTER TABLE schedules ADD COLUMN email_notifications_enabled BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Successfully added email_notifications_enabled column to schedules table';
    ELSE
        RAISE NOTICE 'email_notifications_enabled column already exists in schedules table';
    END IF;
END $$;
