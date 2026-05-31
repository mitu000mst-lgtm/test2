-- Allow admins to delete applications
CREATE POLICY "Admins can delete applications" 
ON public.applications 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));