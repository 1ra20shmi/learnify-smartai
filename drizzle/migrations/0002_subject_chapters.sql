ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.topics(id) ON DELETE CASCADE;
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0;
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS objectives text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS subtopics text[] NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS topics_parent_idx ON public.topics(parent_id);