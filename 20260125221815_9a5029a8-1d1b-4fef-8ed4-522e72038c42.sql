-- Allow authenticated users to insert their own employee record
CREATE POLICY "Users can insert their own employee record"
ON public.employees
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow employees to update their own data
CREATE POLICY "Employees can update own data"
ON public.employees
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);