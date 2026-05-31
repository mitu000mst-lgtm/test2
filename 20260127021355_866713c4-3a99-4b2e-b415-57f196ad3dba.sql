-- Add RLS policy to allow employees to insert their own tasks
CREATE POLICY "Employees can insert their own tasks" 
ON public.tasks 
FOR INSERT 
TO authenticated
WITH CHECK (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
);