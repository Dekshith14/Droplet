-- Create enum for target type
DO $$ BEGIN
  CREATE TYPE public.target_type AS ENUM ('annual_goal', 'quarterly_goal', 'project', 'skill', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS public.targets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type public.target_type NOT NULL DEFAULT 'annual_goal',
  title TEXT NOT NULL,
  description TEXT,
  timeframe TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own targets" ON public.targets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own targets" ON public.targets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own targets" ON public.targets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own targets" ON public.targets FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_targets_updated_at ON public.targets;
CREATE TRIGGER update_targets_updated_at
BEFORE UPDATE ON public.targets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();