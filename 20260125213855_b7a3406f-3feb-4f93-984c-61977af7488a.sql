-- Add storage policies for branding uploads (logo/favicon)
-- Allow admins to upload files to the kyc-documents bucket
CREATE POLICY "Admins can upload branding files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow admins to update branding files
CREATE POLICY "Admins can update branding files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'kyc-documents' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow admins to delete branding files
CREATE POLICY "Admins can delete branding files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'kyc-documents' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Allow public read access for branding folder (logos/favicons need to be publicly visible)
CREATE POLICY "Public read access for branding"
ON storage.objects FOR SELECT
TO public
USING (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = 'branding'
);