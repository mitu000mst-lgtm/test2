-- Create phone_numbers table for SMS service management
CREATE TABLE public.phone_numbers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'germany',
  service TEXT NOT NULL DEFAULT 'manual',
  provider TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
  expires_at TIMESTAMP WITH TIME ZONE,
  assigned_to UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.phone_numbers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can view all phone numbers"
ON public.phone_numbers FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert phone numbers"
ON public.phone_numbers FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update phone numbers"
ON public.phone_numbers FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete phone numbers"
ON public.phone_numbers FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Employees can view their assigned phone numbers
CREATE POLICY "Employees can view assigned phone numbers"
ON public.phone_numbers FOR SELECT
USING (assigned_to IN (SELECT id FROM employees WHERE user_id = auth.uid()));

-- Create trigger for updated_at
CREATE TRIGGER update_phone_numbers_updated_at
  BEFORE UPDATE ON public.phone_numbers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();