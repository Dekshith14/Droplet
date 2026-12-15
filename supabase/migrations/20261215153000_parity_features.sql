-- Parity features migration for Droplet (web + mobile)
-- Adds structured AI entry parsing, challenges, confirmation, target status,
-- behaviour archiving, and review types/titles.

-- Entries: rich AI parsing, challenges, source, and confirmation
ALTER TABLE public.entries
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS impact text,
  ADD COLUMN IF NOT EXISTS behaviours_detected jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS challenges jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS suggested_challenges jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS next_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS confirmed boolean NOT NULL DEFAULT false;

-- Targets: lifecycle status
ALTER TABLE public.targets
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- Behaviours: archive flag
ALTER TABLE public.behaviours
  ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;

-- Reviews: distinguish analysis vs weekly_recap vs multi_week vs draft formats
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS review_type text NOT NULL DEFAULT 'analysis',
  ADD COLUMN IF NOT EXISTS title text;
