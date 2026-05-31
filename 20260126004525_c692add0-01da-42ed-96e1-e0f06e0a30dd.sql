-- Add DENY policies for anonymous users to all sensitive tables
-- This prevents any anonymous access to sensitive data

-- employees table
CREATE POLICY "Deny anonymous access to employees"
ON public.employees FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to employees"
ON public.employees FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to employees"
ON public.employees FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to employees"
ON public.employees FOR DELETE
TO anon
USING (false);

-- applications table
CREATE POLICY "Deny anonymous read access to applications"
ON public.applications FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous update to applications"
ON public.applications FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to applications"
ON public.applications FOR DELETE
TO anon
USING (false);

-- contact_messages table
CREATE POLICY "Deny anonymous read access to contact_messages"
ON public.contact_messages FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous update to contact_messages"
ON public.contact_messages FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to contact_messages"
ON public.contact_messages FOR DELETE
TO anon
USING (false);

-- kyc_documents table
CREATE POLICY "Deny anonymous access to kyc_documents"
ON public.kyc_documents FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to kyc_documents"
ON public.kyc_documents FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to kyc_documents"
ON public.kyc_documents FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to kyc_documents"
ON public.kyc_documents FOR DELETE
TO anon
USING (false);

-- payout_requests table
CREATE POLICY "Deny anonymous access to payout_requests"
ON public.payout_requests FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to payout_requests"
ON public.payout_requests FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to payout_requests"
ON public.payout_requests FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to payout_requests"
ON public.payout_requests FOR DELETE
TO anon
USING (false);

-- employee_contracts table
CREATE POLICY "Deny anonymous access to employee_contracts"
ON public.employee_contracts FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to employee_contracts"
ON public.employee_contracts FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to employee_contracts"
ON public.employee_contracts FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to employee_contracts"
ON public.employee_contracts FOR DELETE
TO anon
USING (false);

-- tasks table
CREATE POLICY "Deny anonymous access to tasks"
ON public.tasks FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to tasks"
ON public.tasks FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to tasks"
ON public.tasks FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to tasks"
ON public.tasks FOR DELETE
TO anon
USING (false);

-- ai_chat_logs table
CREATE POLICY "Deny anonymous access to ai_chat_logs"
ON public.ai_chat_logs FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to ai_chat_logs"
ON public.ai_chat_logs FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to ai_chat_logs"
ON public.ai_chat_logs FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to ai_chat_logs"
ON public.ai_chat_logs FOR DELETE
TO anon
USING (false);

-- profiles table
CREATE POLICY "Deny anonymous access to profiles"
ON public.profiles FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to profiles"
ON public.profiles FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to profiles"
ON public.profiles FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to profiles"
ON public.profiles FOR DELETE
TO anon
USING (false);

-- phone_numbers table
CREATE POLICY "Deny anonymous access to phone_numbers"
ON public.phone_numbers FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to phone_numbers"
ON public.phone_numbers FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to phone_numbers"
ON public.phone_numbers FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to phone_numbers"
ON public.phone_numbers FOR DELETE
TO anon
USING (false);

-- user_roles table
CREATE POLICY "Deny anonymous access to user_roles"
ON public.user_roles FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to user_roles"
ON public.user_roles FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to user_roles"
ON public.user_roles FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to user_roles"
ON public.user_roles FOR DELETE
TO anon
USING (false);

-- contract_templates table
CREATE POLICY "Deny anonymous access to contract_templates"
ON public.contract_templates FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to contract_templates"
ON public.contract_templates FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to contract_templates"
ON public.contract_templates FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to contract_templates"
ON public.contract_templates FOR DELETE
TO anon
USING (false);

-- app_settings table
CREATE POLICY "Deny anonymous access to app_settings"
ON public.app_settings FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to app_settings"
ON public.app_settings FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to app_settings"
ON public.app_settings FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to app_settings"
ON public.app_settings FOR DELETE
TO anon
USING (false);

-- job_templates table
CREATE POLICY "Deny anonymous access to job_templates"
ON public.job_templates FOR SELECT
TO anon
USING (false);

CREATE POLICY "Deny anonymous insert to job_templates"
ON public.job_templates FOR INSERT
TO anon
WITH CHECK (false);

CREATE POLICY "Deny anonymous update to job_templates"
ON public.job_templates FOR UPDATE
TO anon
USING (false);

CREATE POLICY "Deny anonymous delete to job_templates"
ON public.job_templates FOR DELETE
TO anon
USING (false);