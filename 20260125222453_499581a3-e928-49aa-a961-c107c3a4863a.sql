-- Create storage policies for kyc-documents bucket
-- Allow employees to upload files to their own folder (folder name = employee_id)
CREATE POLICY "Employees can upload their own KYC files"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM employees WHERE user_id = auth.uid()
  )
);

-- Allow employees to view their own KYC files
CREATE POLICY "Employees can view their own KYC files"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM employees WHERE user_id = auth.uid()
  )
);

-- Allow employees to update (replace) their own KYC files
CREATE POLICY "Employees can update their own KYC files"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM employees WHERE user_id = auth.uid()
  )
);

-- Allow employees to delete their own KYC files
CREATE POLICY "Employees can delete their own KYC files"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM employees WHERE user_id = auth.uid()
  )
);

-- Allow admins to view all KYC files
CREATE POLICY "Admins can view all KYC files"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'kyc-documents'
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow admins to delete any KYC files
CREATE POLICY "Admins can delete any KYC files"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'kyc-documents'
  AND has_role(auth.uid(), 'admin'::app_role)
);