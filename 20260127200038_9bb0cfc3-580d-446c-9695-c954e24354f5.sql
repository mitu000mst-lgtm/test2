-- Add work_steps column to tasks table
ALTER TABLE public.tasks
ADD COLUMN work_steps jsonb DEFAULT '[]'::jsonb;