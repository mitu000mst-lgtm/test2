-- Add required_attachments column to tasks table to store attachment requirements
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS required_attachments jsonb DEFAULT '[]'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN public.tasks.required_attachments IS 'Array of required attachments copied from job template when task is created';