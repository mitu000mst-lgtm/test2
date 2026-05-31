-- Allow employees to view phone numbers assigned to their tasks
CREATE POLICY "Employees can view phone numbers assigned to their tasks"
ON public.phone_numbers
FOR SELECT
USING (
  id IN (
    SELECT assigned_phone_id 
    FROM tasks 
    WHERE employee_id IN (
      SELECT id FROM employees WHERE user_id = auth.uid()
    )
    AND assigned_phone_id IS NOT NULL
  )
);