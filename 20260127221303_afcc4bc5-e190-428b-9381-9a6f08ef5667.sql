-- Add columns to track task execution progress
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS current_step integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS flow_phase text DEFAULT 'steps';

-- Add comment for documentation
COMMENT ON COLUMN public.tasks.current_step IS 'Current work step index (0-indexed) the employee is on';
COMMENT ON COLUMN public.tasks.flow_phase IS 'Current phase of the task flow: steps, rating, video_consent, waiting_data';