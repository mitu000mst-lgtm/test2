-- Drop the existing check constraint
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check;

-- Create new check constraint that includes pending_ident
ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check 
CHECK (status IN ('assigned', 'pending_ident', 'in_progress', 'submitted', 'approved', 'rejected'));