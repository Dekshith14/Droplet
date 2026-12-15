-- Profiles table (extra user info + preferences)
CREATE TABLE public.profiles (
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
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete own profile" ON public.profiles FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Custom behaviours
CREATE TABLE public.behaviours (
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
ALTER TABLE public.behaviours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view own behaviours" ON public.behaviours FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert own behaviours" ON public.behaviours FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own behaviours" ON public.behaviours FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete own behaviours" ON public.behaviours FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER update_behaviours_updated_at BEFORE UPDATE ON public.behaviours FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Teams
CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view own teams" ON public.teams FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "insert own teams" ON public.teams FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "update own teams" ON public.teams FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "delete own teams" ON public.teams FOR DELETE USING (auth.uid() = owner_id);
CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON public.teams FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Update target_type enum to add OKR / Rock / KPI
ALTER TYPE target_type ADD VALUE IF NOT EXISTS 'okr';
ALTER TYPE target_type ADD VALUE IF NOT EXISTS 'rock';
ALTER TYPE target_type ADD VALUE IF NOT EXISTS 'kpi';