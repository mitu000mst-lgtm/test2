-- Create settings table for storing all application settings
CREATE TABLE public.app_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB,
  category TEXT NOT NULL DEFAULT 'general',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create AI chat logs table for monitoring
CREATE TABLE public.ai_chat_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  employee_name TEXT,
  session_id TEXT NOT NULL,
  message_role TEXT NOT NULL CHECK (message_role IN ('user', 'assistant', 'system')),
  message_content TEXT NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  model_used TEXT,
  response_time_ms INTEGER,
  flagged BOOLEAN DEFAULT false,
  flag_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_ai_chat_logs_session ON public.ai_chat_logs(session_id);
CREATE INDEX idx_ai_chat_logs_employee ON public.ai_chat_logs(employee_id);
CREATE INDEX idx_ai_chat_logs_flagged ON public.ai_chat_logs(flagged) WHERE flagged = true;
CREATE INDEX idx_ai_chat_logs_created ON public.ai_chat_logs(created_at DESC);
CREATE INDEX idx_app_settings_category ON public.app_settings(category);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for app_settings - only admins can access
CREATE POLICY "Admins can view all settings" 
ON public.app_settings 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert settings" 
ON public.app_settings 
FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update settings" 
ON public.app_settings 
FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete settings" 
ON public.app_settings 
FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- RLS policies for ai_chat_logs - only admins can access
CREATE POLICY "Admins can view all chat logs" 
ON public.ai_chat_logs 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can insert chat logs" 
ON public.ai_chat_logs 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can update chat logs" 
ON public.ai_chat_logs 
FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete chat logs" 
ON public.ai_chat_logs 
FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.app_settings (key, value, category) VALUES
-- Company settings
('company_name', '"Next Intelligence"', 'company'),
('website_name', '"Next Intelligence"', 'company'),
('website_url', '"https://job-intelligence.de"', 'company'),
('dashboard_url', '"https://mitarbeiter.job-intelligence.de"', 'company'),

-- Contact settings
('main_email', '"info@job-intelligence.de"', 'contact'),
('main_phone', '"+49 157 81322241"', 'contact'),
('support_email', '"support@job-intelligence.de"', 'contact'),
('support_phone', '"+49 157 81322241"', 'contact'),
('company_street', '"Otto-Suhr-Allee 26"', 'contact'),
('company_postal_code', '"10585"', 'contact'),
('company_city', '"Berlin"', 'contact'),
('company_country', '"Deutschland"', 'contact'),

-- Legal settings
('trade_register_number', '"HRB 281006"', 'legal'),
('register_court', '"Amtsgericht Berlin (Charlottenburg)"', 'legal'),
('vat_id', '"DE815867349"', 'legal'),
('managing_directors', '"Saba Khalvashi,Kevin Felix Männich"', 'legal'),
('responsible_content', '"Saba Khalvashi,Kevin Felix Männich"', 'legal'),
('legal_form', '"UG (haftungsbeschränkt)"', 'legal'),
('data_protection_officer', 'null', 'legal'),
('data_protection_email', '"datenschutz@job-intelligence.de"', 'legal'),

-- Branding settings
('primary_color', '"#3b82f6"', 'branding'),
('accent_color', '"#1d2025"', 'branding'),

-- KYC settings
('kyc_required', 'true', 'kyc'),
('kyc_trial_enabled', 'false', 'kyc'),
('kyc_custom_message', 'null', 'kyc'),

-- Payment settings
('payment_mode', '"task_based"', 'payment'),
('default_hourly_rate', '25', 'payment'),

-- AI Chat settings
('ai_chat_enabled', 'true', 'ai_chat'),
('ai_chat_model', '"google/gemini-3-flash-preview"', 'ai_chat'),
('ai_chat_monitoring_enabled', 'true', 'ai_chat'),
('ai_chat_log_messages', 'true', 'ai_chat'),
('ai_chat_flag_keywords', '["beschwerde", "problem", "fehler", "hilfe"]', 'ai_chat'),
('ai_chat_max_tokens', '4096', 'ai_chat'),
('ai_chat_temperature', '0.7', 'ai_chat'),
('ai_chat_system_prompt', '"Du bist ein hilfreicher Assistent für Mitarbeiter. Beantworte Fragen freundlich und professionell auf Deutsch."', 'ai_chat');