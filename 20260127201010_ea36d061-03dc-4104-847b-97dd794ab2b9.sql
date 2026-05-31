-- Enable realtime for tasks table so employees get updates when admin adds test data
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;