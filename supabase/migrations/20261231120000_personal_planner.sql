-- Personal planner state for Droplet (Personal workspace: Ark Planner features)
-- Stores each authenticated user's Personal planner snapshot (tasks, goals,
-- habits, water logs, workouts, focus sessions, journal) with strict RLS.

CREATE TABLE IF NOT EXISTS public.personal_planner_state (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index is automatically created on PRIMARY KEY (user_id).

-- Row-Level Security: strictly authenticated owner only
ALTER TABLE public.personal_planner_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.personal_planner_state FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_planner_state TO authenticated;

DROP POLICY IF EXISTS "Users view own personal planner state" ON public.personal_planner_state;
DROP POLICY IF EXISTS "Users insert own personal planner state" ON public.personal_planner_state;
DROP POLICY IF EXISTS "Users update own personal planner state" ON public.personal_planner_state;
DROP POLICY IF EXISTS "Users delete own personal planner state" ON public.personal_planner_state;

CREATE POLICY "Users view own personal planner state"
  ON public.personal_planner_state
  FOR SELECT
  TO authenticated
  USING ( (SELECT auth.uid()) = user_id );

CREATE POLICY "Users insert own personal planner state"
  ON public.personal_planner_state
  FOR INSERT
  TO authenticated
  WITH CHECK ( (SELECT auth.uid()) = user_id );

CREATE POLICY "Users update own personal planner state"
  ON public.personal_planner_state
  FOR UPDATE
  TO authenticated
  USING ( (SELECT auth.uid()) = user_id )
  WITH CHECK ( (SELECT auth.uid()) = user_id );

CREATE POLICY "Users delete own personal planner state"
  ON public.personal_planner_state
  FOR DELETE
  TO authenticated
  USING ( (SELECT auth.uid()) = user_id );

-- Keep updated_at current using the existing helper function
DROP TRIGGER IF EXISTS update_personal_planner_state_updated_at ON public.personal_planner_state;
CREATE TRIGGER update_personal_planner_state_updated_at
  BEFORE UPDATE ON public.personal_planner_state
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
