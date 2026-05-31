-- Create task_ratings table to store employee ratings
CREATE TABLE public.task_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  rating_type TEXT NOT NULL DEFAULT 'erste_bewertung', -- 'erste_bewertung' or 'video_chat_bewertung'
  design_rating TEXT,
  usability_rating TEXT,
  content_rating TEXT,
  overall_rating TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.task_ratings ENABLE ROW LEVEL SECURITY;

-- Employees can insert their own ratings
CREATE POLICY "Employees can insert their own ratings"
ON public.task_ratings
FOR INSERT
TO authenticated
WITH CHECK (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
);

-- Employees can view their own ratings
CREATE POLICY "Employees can view their own ratings"
ON public.task_ratings
FOR SELECT
TO authenticated
USING (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
);

-- Admins can view all ratings
CREATE POLICY "Admins can view all ratings"
ON public.task_ratings
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update ratings
CREATE POLICY "Admins can update ratings"
ON public.task_ratings
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete ratings
CREATE POLICY "Admins can delete ratings"
ON public.task_ratings
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Deny anonymous access
CREATE POLICY "Deny anonymous access to task_ratings"
ON public.task_ratings
FOR SELECT
USING (false);

CREATE POLICY "Deny anonymous insert to task_ratings"
ON public.task_ratings
FOR INSERT
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to task_ratings"
ON public.task_ratings
FOR UPDATE
USING (false);

CREATE POLICY "Deny anonymous delete to task_ratings"
ON public.task_ratings
FOR DELETE
USING (false);

-- Create trigger for updated_at
CREATE TRIGGER update_task_ratings_updated_at
BEFORE UPDATE ON public.task_ratings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();