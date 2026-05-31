-- Add columns for ident test data to tasks table
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS demo_email TEXT,
ADD COLUMN IF NOT EXISTS demo_password TEXT,
ADD COLUMN IF NOT EXISTS ident_code TEXT,
ADD COLUMN IF NOT EXISTS ident_url TEXT,
ADD COLUMN IF NOT EXISTS ident_info TEXT,
ADD COLUMN IF NOT EXISTS assigned_phone_id UUID REFERENCES public.phone_numbers(id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_tasks_category ON public.tasks(category);
CREATE INDEX IF NOT EXISTS idx_tasks_has_demo_data ON public.tasks(has_demo_data);