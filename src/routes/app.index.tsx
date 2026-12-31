import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Droplets,
  Flame,
  Moon,
  Sparkles,
  Sun,
  Target,
  Timer,
  FileText,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { usePersonalPlanner } from "@/hooks/usePersonalPlanner";
import {
  formatWater,
  getTodayPersonalSummary,
  todayISO,
} from "@/lib/personalPlanner";
import {
  calculateGoalStreak,
  getGoalCheckins,
  getGoalFreezes,
  hydrateGoalMetaFromUser,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";

export const Route = createFileRoute("/app/")({
  component: DropletHomepageChooser,
  head: () => ({ meta: [{ title: "Droplet — Choose your space" }] }),
});

function greetingByHour(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function DropletHomepageChooser() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const { state: personalState } = usePersonalPlanner();

  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>(() => getGoalCheckins());
  const [frozenDates, setFrozenDates] = useState<string[]>(() => getGoalFreezes());

  useEffect(() => {
    if (!user?.user_metadata) return;
    const hydrated = hydrateGoalMetaFromUser(user.user_metadata);
    setGoalCheckins(hydrated.checkins);
    setFrozenDates(hydrated.freezes);
  }, [user?.id, user?.user_metadata]);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: entries } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("id, entry_date")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .limit(120);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handle =
    profile?.display_name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";

  const today = todayISO();
  const personalSummary = useMemo(
    () => getTodayPersonalSummary(personalState, today),
    [personalState, today]
  );
  const personalStreak = useMemo(
    () => calculateGoalStreak(goalCheckins, frozenDates),
    [goalCheckins, frozenDates]
  );

  const proSummary = useMemo(() => {
    const rows = entries ?? [];
    const loggedToday = rows.some((e) => e.entry_date === today);
    return { total: rows.length, loggedToday };
  }, [entries, today]);

  return (
    <div className="relative flex min-h-[calc(100dvh-5rem)] flex-col justify-center">
      {/* Unified Droplet warm sunlit ambient light layers */}
      <div
        className="pointer-events-none fixed inset-0 -z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-32 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full blur-[120px] opacity-85"
          style={{
            background: isDark
              ? "radial-gradient(closest-side, rgba(249,115,22,0.20), rgba(255,196,0,0.09) 55%, transparent)"
              : "radial-gradient(closest-side, rgba(255,196,0,0.24), rgba(255,145,0,0.16) 55%, transparent)",
          }}
        />
        <div
          className="absolute bottom-[-120px] left-[-100px] h-[420px] w-[420px] rounded-full blur-[110px]"
          style={{
            background: isDark
              ? "radial-gradient(closest-side, rgba(255,196,0,0.12), transparent)"
              : "radial-gradient(closest-side, rgba(255,145,0,0.15), transparent)",
          }}
        />
        <div
          className="absolute right-[-100px] bottom-[-120px] h-[420px] w-[420px] rounded-full blur-[110px]"
          style={{
            background: isDark
              ? "radial-gradient(closest-side, rgba(234,88,12,0.16), transparent)"
              : "radial-gradient(closest-side, rgba(234,88,12,0.14), transparent)",
          }}
        />
      </div>

      {/* Top right theme toggle */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          className="glass-panel inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground tap"
        >
          {isDark ? <Sun className="h-4 w-4 text-primary" /> : <Moon className="h-4 w-4" />}
          <span>{isDark ? "Light" : "Dark"}</span>
        </button>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-3xl py-6">
        {/* Centered Droplet Brand Header */}
        <header className="mb-10 flex flex-col items-center text-center sm:mb-12">
          <div className="glass-elevated mb-5 flex h-20 w-20 items-center justify-center rounded-[26px]">
            <Logo className="h-12 w-12" />
          </div>
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Droplet
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {greetingByHour()},{" "}
            <span className="capitalize font-medium text-foreground">{handle}</span> ·{" "}
            {format(new Date(), "EEEE, MMMM d")}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Where would you like to focus?
          </p>
        </header>

        {/* Two Primary Option Cards */}
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
          {/* Option A: Personal (Daily Goal Consistency, Streaks, Habits, Reminders, Wellness) */}
          <Link
            to="/app/personal"
            className="group glass-elevated relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 tap"
          >
            <div
              className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-3xl opacity-60 transition-opacity duration-200 group-hover:opacity-90"
              style={{
                background: "radial-gradient(closest-side, rgba(255,145,0,0.26), transparent)",
              }}
              aria-hidden="true"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/14 text-primary">
                  <Sparkles className="h-6 w-6" strokeWidth={1.9} />
                </div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>

              <h2 className="mt-6 font-serif text-2xl font-semibold text-foreground sm:text-[26px]">
                Personal
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Daily goal streaks, habits, reminders, planner, water, workouts, focus, and journal.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { icon: Flame, label: "Streaks & Habits" },
                  { icon: Target, label: "Daily Goals" },
                  { icon: Droplets, label: "Wellness" },
                ].map((tag) => {
                  const Icon = tag.icon;
                  return (
                    <span
                      key={tag.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-1 text-[11px] font-medium text-primary"
                    >
                      <Icon className="h-3 w-3" />
                      {tag.label}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
              <span>
                {formatWater(personalSummary.waterMl, personalState.profile.unit)} water ·{" "}
                {personalSummary.activeGoals} {personalSummary.activeGoals === 1 ? "goal" : "goals"}
              </span>
              <span className="font-medium text-primary">{personalStreak}d streak</span>
            </div>
          </Link>

          {/* Option B: Professional (Work Wins, Summary, Recaps, Patterns, Reviews) */}
          <Link
            to="/app/professional"
            className="group glass-elevated relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 tap"
          >
            <div
              className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-3xl opacity-60 transition-opacity duration-200 group-hover:opacity-90"
              style={{
                background: "radial-gradient(closest-side, rgba(234,88,12,0.28), transparent)",
              }}
              aria-hidden="true"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/14 text-primary">
                  <Briefcase className="h-6 w-6" strokeWidth={1.9} />
                </div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>

              <h2 className="mt-6 font-serif text-2xl font-semibold text-foreground sm:text-[26px]">
                Professional
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Daily work wins, summary, weekly recaps, behaviour patterns, and review drafts.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { icon: FileText, label: "Summary" },
                  { icon: Timer, label: "Recaps" },
                  { icon: CheckCircle2, label: "Reviews" },
                ].map((tag) => {
                  const Icon = tag.icon;
                  return (
                    <span
                      key={tag.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-1 text-[11px] font-medium text-primary"
                    >
                      <Icon className="h-3 w-3" />
                      {tag.label}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
              <span>{proSummary.loggedToday ? "Logged today" : "Ready to log"}</span>
              <span className="font-medium text-primary">
                {proSummary.total} {proSummary.total === 1 ? "entry" : "entries"}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
