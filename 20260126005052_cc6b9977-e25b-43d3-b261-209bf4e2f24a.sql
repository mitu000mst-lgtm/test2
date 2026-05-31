-- Make the kyc-documents bucket public so logos and favicons are accessible
UPDATE storage.buckets 
SET public = true 
WHERE id = 'kyc-documents';

-- Create policy to allow public read access to branding files
CREATE POLICY "Public read access for branding files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = 'branding'
);

-- Keep authenticated users able to upload to branding folder
CREATE POLICY "Authenticated users can upload branding files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = 'branding'
);

-- Allow authenticated users to update branding files
CREATE POLICY "Authenticated users can update branding files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = 'branding'
);

-- Allow authenticated users to delete branding files
CREATE POLICY "Authenticated users can delete branding files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = 'branding'
);