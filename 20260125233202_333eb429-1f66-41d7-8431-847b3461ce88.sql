-- Add compensation field to tasks table
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS compensation numeric DEFAULT 0;