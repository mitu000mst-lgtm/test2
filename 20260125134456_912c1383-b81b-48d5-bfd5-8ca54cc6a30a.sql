-- Add new columns to job_templates for extended form
ALTER TABLE public.job_templates
ADD COLUMN IF NOT EXISTS identification_method TEXT DEFAULT 'videoident' CHECK (identification_method IN ('videoident', 'postident')),
ADD COLUMN IF NOT EXISTS compensation NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS google_play_url TEXT,
ADD COLUMN IF NOT EXISTS apple_store_url TEXT,
ADD COLUMN IF NOT EXISTS is_starter_job BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS work_steps JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS required_attachments JSONB DEFAULT '[]'::jsonb;