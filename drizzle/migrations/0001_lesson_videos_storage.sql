ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS storage_path text;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS duration_seconds numeric;

CREATE POLICY "own lesson videos read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'lesson-videos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own lesson videos insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'lesson-videos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own lesson videos update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'lesson-videos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own lesson videos delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'lesson-videos' AND (storage.foldername(name))[1] = auth.uid()::text);