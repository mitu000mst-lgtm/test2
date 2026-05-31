-- Add category and code columns to tasks table for bankdrops
ALTER TABLE public.tasks 
ADD COLUMN category text DEFAULT 'general',
ADD COLUMN code text;

-- Create index for faster category filtering
CREATE INDEX idx_tasks_category ON public.tasks(category);