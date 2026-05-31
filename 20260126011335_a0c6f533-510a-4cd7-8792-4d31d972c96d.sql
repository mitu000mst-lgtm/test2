-- Create table for admin access tokens
CREATE TABLE public.admin_access_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token TEXT NOT NULL UNIQUE,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_access_tokens ENABLE ROW LEVEL SECURITY;

-- Only admins can manage tokens
CREATE POLICY "Admins can manage access tokens"
ON public.admin_access_tokens
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Deny anonymous access
CREATE POLICY "Deny anonymous access to admin_access_tokens"
ON public.admin_access_tokens
FOR SELECT
USING (false);

CREATE POLICY "Deny anonymous insert to admin_access_tokens"
ON public.admin_access_tokens
FOR INSERT
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to admin_access_tokens"
ON public.admin_access_tokens
FOR UPDATE
USING (false);

CREATE POLICY "Deny anonymous delete to admin_access_tokens"
ON public.admin_access_tokens
FOR DELETE
USING (false);