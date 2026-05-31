-- Employees table for full employee management
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Personal data
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  birth_date DATE,
  nationality TEXT,
  
  -- Address
  street TEXT,
  postal_code TEXT,
  city TEXT,
  country TEXT DEFAULT 'DE',
  
  -- Work data
  role TEXT NOT NULL DEFAULT 'Mitarbeiter',
  position TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  is_verified BOOLEAN DEFAULT false,
  registered_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Financial
  balance DECIMAL(10,2) DEFAULT 0.00,
  earned DECIMAL(10,2) DEFAULT 0.00,
  paid_out DECIMAL(10,2) DEFAULT 0.00,
  
  -- Bank details
  iban TEXT,
  bic TEXT,
  account_holder TEXT,
  
  -- Tax & Insurance
  tax_number TEXT,
  social_security_number TEXT,
  health_insurance TEXT,
  
  -- Tags (stored as array)
  tags TEXT[] DEFAULT '{}',
  
  -- Admin notes
  admin_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Admins can view all employees"
ON public.employees FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert employees"
ON public.employees FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update employees"
ON public.employees FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete employees"
ON public.employees FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Employees can view their own data
CREATE POLICY "Employees can view own data"
ON public.employees FOR SELECT
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_employees_updated_at
BEFORE UPDATE ON public.employees
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();