-- Self-contained, idempotent schema + security hardening script for Droplet.
-- Ensures all tables/columns from migrations exist, enables Row-Level Security (RLS)
-- with explicit WITH CHECK predicates, and revokes anonymous table access.

-- 1. Helper trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- 2. Enums (idempotent)
DO $$ BEGIN
  CREATE TYPE public.entry_category AS ENUM ('leadership', 'delivery', 'collaboration', 'learning', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.target_type AS ENUM ('annual_goal', 'quarterly_goal', 'project', 'skill', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'okr';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'rock';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'kpi';

-- 3. Ensure all tables exist
CREATE TABLE IF NOT EXISTS public.entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  category public.entry_category NOT NULL DEFAULT 'other',
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  generated_text TEXT NOT NULL,
  date_range_start DATE NOT NULL,
  date_range_end DATE NOT NULL,
  categories_filter TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.targets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type public.target_type NOT NULL DEFAULT 'annual_goal',
  title TEXT NOT NULL,
  description TEXT,
  timeframe TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  job_title TEXT,
  company TEXT,
  input_language TEXT NOT NULL DEFAULT 'en',
  output_language TEXT NOT NULL DEFAULT 'en',
  recap_reminder_enabled BOOLEAN NOT NULL DEFAULT true,
  recap_reminder_day TEXT NOT NULL DEFAULT 'friday',
  recap_reminder_time TEXT NOT NULL DEFAULT '18:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.behaviours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  good_description TEXT,
  expected_description TEXT,
  leading_description TEXT,
  excelling_description TEXT,
  bad_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Parity columns (safe if already applied)
ALTER TABLE public.entries
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS impact text,
  ADD COLUMN IF NOT EXISTS behaviours_detected jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS challenges jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS suggested_challenges jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS next_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS confirmed boolean NOT NULL DEFAULT false;

ALTER TABLE public.targets
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

ALTER TABLE public.behaviours
  ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS review_type text NOT NULL DEFAULT 'analysis',
  ADD COLUMN IF NOT EXISTS title text;

-- 5. Enable RLS & restrict anonymous access across all tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['entries', 'reviews', 'targets', 'profiles', 'behaviours', 'teams']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
  END LOOP;
END $$;

-- 6. Strict RLS policies (USING + WITH CHECK)

-- Entries
DROP POLICY IF EXISTS "Users view own entries" ON public.entries;
DROP POLICY IF EXISTS "Users insert own entries" ON public.entries;
DROP POLICY IF EXISTS "Users update own entries" ON public.entries;
DROP POLICY IF EXISTS "Users delete own entries" ON public.entries;
CREATE POLICY "Users view own entries" ON public.entries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own entries" ON public.entries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own entries" ON public.entries FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own entries" ON public.entries FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Reviews
DROP POLICY IF EXISTS "Users view own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users insert own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users update own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users delete own reviews" ON public.reviews;
CREATE POLICY "Users view own reviews" ON public.reviews FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own reviews" ON public.reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own reviews" ON public.reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own reviews" ON public.reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Targets
DROP POLICY IF EXISTS "Users view own targets" ON public.targets;
DROP POLICY IF EXISTS "Users insert own targets" ON public.targets;
DROP POLICY IF EXISTS "Users update own targets" ON public.targets;
DROP POLICY IF EXISTS "Users delete own targets" ON public.targets;
CREATE POLICY "Users view own targets" ON public.targets FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own targets" ON public.targets FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own targets" ON public.targets FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own targets" ON public.targets FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Profiles
DROP POLICY IF EXISTS "view own profile" ON public.profiles;
DROP POLICY IF EXISTS "insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "update own profile" ON public.profiles;
DROP POLICY IF EXISTS "delete own profile" ON public.profiles;
CREATE POLICY "view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Behaviours
DROP POLICY IF EXISTS "view own behaviours" ON public.behaviours;
DROP POLICY IF EXISTS "insert own behaviours" ON public.behaviours;
DROP POLICY IF EXISTS "update own behaviours" ON public.behaviours;
DROP POLICY IF EXISTS "delete own behaviours" ON public.behaviours;
CREATE POLICY "view own behaviours" ON public.behaviours FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert own behaviours" ON public.behaviours FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own behaviours" ON public.behaviours FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own behaviours" ON public.behaviours FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Teams
DROP POLICY IF EXISTS "view own teams" ON public.teams;
DROP POLICY IF EXISTS "insert own teams" ON public.teams;
DROP POLICY IF EXISTS "update own teams" ON public.teams;
DROP POLICY IF EXISTS "delete own teams" ON public.teams;
CREATE POLICY "view own teams" ON public.teams FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "insert own teams" ON public.teams FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "update own teams" ON public.teams FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "delete own teams" ON public.teams FOR DELETE TO authenticated USING (auth.uid() = owner_id);
