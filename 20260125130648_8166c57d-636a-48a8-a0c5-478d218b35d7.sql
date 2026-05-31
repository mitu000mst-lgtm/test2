-- Create job templates table for task templates
CREATE TABLE public.job_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  category TEXT NOT NULL DEFAULT 'other',
  work_hours NUMERIC(5,2) DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.job_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Only admins can manage templates
CREATE POLICY "Admins can view all job templates"
ON public.job_templates FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert job templates"
ON public.job_templates FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update job templates"
ON public.job_templates FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete job templates"
ON public.job_templates FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Employees can view active templates
CREATE POLICY "Employees can view active job templates"
ON public.job_templates FOR SELECT
USING (is_active = true AND auth.uid() IN (SELECT user_id FROM employees WHERE user_id IS NOT NULL));

-- Create trigger for updated_at
CREATE TRIGGER update_job_templates_updated_at
  BEFORE UPDATE ON public.job_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();