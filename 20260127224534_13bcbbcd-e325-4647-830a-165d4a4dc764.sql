-- Add store URLs to tasks table for employee access
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS google_play_url TEXT,
ADD COLUMN IF NOT EXISTS apple_store_url TEXT;

-- Create storage bucket for task documents (bankdrops)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('task-documents', 'task-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for task documents
CREATE POLICY "Employees can upload their own task documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'task-documents' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Employees can view their own task documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'task-documents' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Admins can view all task documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'task-documents' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can delete task documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'task-documents' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create table for task documents
CREATE TABLE IF NOT EXISTS public.task_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  attachment_id TEXT NOT NULL,
  attachment_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on task_documents
ALTER TABLE public.task_documents ENABLE ROW LEVEL SECURITY;

-- RLS policies for task_documents
CREATE POLICY "Employees can view their own task documents"
ON public.task_documents FOR SELECT
USING (employee_id IN (
  SELECT id FROM employees WHERE user_id = auth.uid()
));

CREATE POLICY "Employees can insert their own task documents"
ON public.task_documents FOR INSERT
WITH CHECK (employee_id IN (
  SELECT id FROM employees WHERE user_id = auth.uid()
));

CREATE POLICY "Admins can view all task documents"
ON public.task_documents FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
));

CREATE POLICY "Admins can delete task documents"
ON public.task_documents FOR DELETE
USING (EXISTS (
  SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
));

-- Deny anonymous access
CREATE POLICY "Deny anonymous access to task_documents"
ON public.task_documents FOR SELECT
USING (false);

CREATE POLICY "Deny anonymous insert to task_documents"
ON public.task_documents FOR INSERT
WITH CHECK (false);

CREATE POLICY "Deny anonymous delete to task_documents"
ON public.task_documents FOR DELETE
USING (false);