-- Add is_starter_job column to tasks table to track if task came from a starter job template
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS is_starter_job BOOLEAN DEFAULT false;