import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";
import {
  Mic,
  Plus,
  Lightbulb,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ListChecks,
  Check,
} from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import QuickLogForm from "@/features/dashboard/QuickLogForm";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { buildFallbackDailyActions, saveEntryMeta, buildFallbackEntryMeta, getGoalCheckins, toggleGoalCheckin, getGoalFreezes, toggleGoalFreeze, type GoalCheckinsMap } from "@/lib/dropletMeta";
import { ContributionGraph } from "@/components/ContributionGraph";

export const Route = createFileRoute("/app/")({
  component: HomePage,
  head: () => ({ meta: [{ title: "Today — Droplet" }] }),
});

const QUOTES = [
  "Progress isn't always visible — but it's always happening.",
  "Small wins compound into big stories.",
  "Today's notes become tomorrow's evidence.",
  "Every entry is a step forward.",
  "Capture the moment — your future self will thank you.",
];

interface DailyAction {
  title: string;
  reason: string;
}

function HomePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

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

  const todayStr = format(new Date(), "yyyy-MM-dd");

  const { data: recentEntries } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const todayEntry = recentEntries?.find((e) => e.entry_date === todayStr) ?? null;

  const [recordOpen, setRecordOpen] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [actions, setActions] = useState<DailyAction[]>([]);
  const [selectedActions, setSelectedActions] = useState<Record<number, boolean>>({});
  const [loadingActions, setLoadingActions] = useState(false);
  const [loggingActions, setLoggingActions] = useState(false);
  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>(() => getGoalCheckins());
  const [frozenDates, setFrozenDates] = useState<string[]>(() => getGoalFreezes());

  function handleToggleTodayGoal() {
    const updated = toggleGoalCheckin(todayStr);
    setGoalCheckins(updated);
    const done = (updated[todayStr]?.length ?? 0) > 0;
    toast.success(done ? "Daily goal checked in" : "Goal check-in removed");
  }

  function handleToggleFreezeDate(dateISO: string) {
    const res = toggleGoalFreeze(dateISO);
    if (res.limitReached) {
      toast.error("Monthly freeze limit reached (2 grace days per month)");
      return;
    }
    setFrozenDates(res.dates);
    toast.success(res.added ? `Streak freeze applied (${dateISO})` : `Freeze removed (${dateISO})`);
  }

  const handle =
    profile?.display_name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";
  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  async function fetchDailyActions() {
    setLoadingActions(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "daily_actions" },
      });
      if (error || !data?.actions?.length) {
        setActions(buildFallbackDailyActions((recentEntries ?? []).map((e) => e.content)));
      } else {
        setActions(data.actions.slice(0, 3));
      }
      setSelectedActions({});
    } catch {
      setActions(buildFallbackDailyActions((recentEntries ?? []).map((e) => e.content)));
    } finally {
      setLoadingActions(false);
    }
  }

  function openForToday() {
    setActionsOpen(true);
    if (actions.length === 0) fetchDailyActions();
  }

  async function logSelectedActions() {
    const picked = actions.filter((_, i) => selectedActions[i]);
    if (picked.length === 0 || !user) return;
    setLoggingActions(true);
    try {
      const content = picked.map((a) => a.title).join("; ");
      const { data: inserted, error } = await supabase
        .from("entries")
        .insert({
          user_id: user.id,
          content,
          category: "delivery",
          entry_date: todayStr,
        })
        .select()
        .single();
      if (error) throw error;
      if (inserted) {
        saveEntryMeta(inserted.id, {
          ...buildFallbackEntryMeta(content, "delivery"),
          source: "text",
        });
      }
      qc.invalidateQueries({ queryKey: ["entries"] });
      toast.success("Actions logged to today");
      setActionsOpen(false);
      setSelectedActions({});
    } catch (e: any) {
      toast.error(e.message ?? "Failed to log actions");
    } finally {
      setLoggingActions(false);
    }
  }

  return (
    <div className="space-y-10">
      <header className="text-center">
        <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d")}</p>
        <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight sm:text-5xl">
          Hey, <span>{handle}</span>
        </h1>
      </header>

      {todayEntry ? (
        <div className="space-y-6 rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-bold">Entry confirmed</h2>
            <p className="mt-1 text-sm text-muted-foreground">You're all set for today.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => navigate({ to: "/app/entry/$id", params: { id: todayEntry.id } })}
            >
              View / Edit
            </Button>
            <Button
              className="rounded-full bg-primary text-primary-foreground"
              onClick={() => setRecordOpen(true)}
            >
              <Mic className="mr-1.5 h-4 w-4" /> Record new
            </Button>
          </div>
          <button
            onClick={() => setTextOpen(true)}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground tap"
          >
            <Plus className="h-4 w-4" /> Add new text entry
          </button>
        </div>
      ) : (
        <div className="space-y-8 text-center">
          <p className="mx-auto max-w-sm text-sm text-muted-foreground sm:text-base">{quote}</p>

          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => setRecordOpen(true)}
              aria-label="Record today"
              className="relative flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elegant tap"
            >
              <span className="absolute inset-0 rounded-full bg-primary opacity-40 animate-pulse-ring" />
              <Mic className="relative h-9 w-9" />
            </button>
            <p className="text-sm font-medium">Record today</p>

            <button
              onClick={() => setTextOpen(true)}
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground tap"
            >
              <Plus className="h-4 w-4" /> Quick text entry
            </button>
          </div>
        </div>
      )}

      <ContributionGraph
        entries={recentEntries ?? []}
        goalCheckins={goalCheckins}
        frozenDates={frozenDates}
        onToggleTodayGoal={handleToggleTodayGoal}
        onToggleFreezeDate={handleToggleFreezeDate}
        todayCheckedIn={(goalCheckins[todayStr]?.length ?? 0) > 0}
      />

      {/* 2-slide Tip & For Today Carousel */}
      <div className="space-y-2.5">
        {slide === 0 ? (
          <button
            onClick={openForToday}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-soft tap hover:bg-muted/30"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ListChecks className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-primary">For today</p>
              <p className="text-sm font-medium">3 things you could be working on</p>
              <p className="text-xs text-muted-foreground">Based on your recent entries</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </button>
        ) : (
          <Link
            to="/app/settings"
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft tap hover:bg-muted/30"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">Tip</p>
              <p className="text-sm">Set up your goals to get personalised insights from your entries.</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        )}

        <div className="flex justify-center gap-1.5">
          {[0, 1].map((idx) => (
            <button
              key={idx}
              onClick={() => setSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                slide === idx ? "w-5 bg-primary" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      {/* For Today Dialog */}
      <Dialog open={actionsOpen} onOpenChange={setActionsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">For today</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Tick what you'll tackle — we'll log it to today.
            </p>
          </DialogHeader>
          <div className="space-y-2.5 py-2">
            {loadingActions ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Generating suggestions…</p>
            ) : (
              actions.map((a, i) => {
                const checked = !!selectedActions[i];
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedActions((p) => ({ ...p, [i]: !p[i] }))}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      checked ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/40"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked ? "border-primary bg-primary text-primary-foreground" : "border-border"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{a.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{a.reason}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={fetchDailyActions} disabled={loadingActions} className="rounded-full">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
            </Button>
            <Button
              size="sm"
              className="rounded-full"
              disabled={loggingActions || Object.values(selectedActions).every((v) => !v)}
              onClick={logSelectedActions}
            >
              {loggingActions ? "Logging…" : "Log actions"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Record drawer */}
      <Drawer open={recordOpen} onOpenChange={setRecordOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="font-serif text-2xl">Capture your moment</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-4">
            <p className="mb-4 text-center text-xs text-muted-foreground">
              Don't worry about typos — we'll tidy it up for you.
            </p>
            <QuickLogForm onSaved={() => setRecordOpen(false)} />
          </div>
          <DrawerFooter />
        </DrawerContent>
      </Drawer>

      <Drawer open={textOpen} onOpenChange={setTextOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="font-serif text-2xl">What did you work on today?</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-4">
            <QuickLogForm onSaved={() => setTextOpen(false)} />
          </div>
          <DrawerFooter />
        </DrawerContent>
      </Drawer>
    </div>
  );
}
