-- Add document tracking columns to tasks table
ALTER TABLE public.tasks 
ADD COLUMN required_documents_count integer DEFAULT 0,
ADD COLUMN uploaded_documents_count integer DEFAULT 0;