-- Add permissive policy to allow public read access to app_settings
-- This is needed for public pages like Impressum, Datenschutz, Footer, Header, etc.
CREATE POLICY "Public can read app_settings"
ON public.app_settings FOR SELECT
TO public
USING (true);