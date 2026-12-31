import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GripVertical,
  Lightbulb,
  ListChecks,
  Mic,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { moveLayoutItem, placeLayoutItemBefore } from "@/lib/personalPlanner";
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
import {
  buildFallbackDailyActions,
  saveEntryMeta,
  buildFallbackEntryMeta,
} from "@/lib/dropletMeta";

export const Route = createFileRoute("/app/professional")({
  component: ProfessionalHomePage,
  head: () => ({ meta: [{ title: "Professional — Droplet" }] }),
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

type ProSectionId = "hero" | "suggestions";
const DEFAULT_PRO_ORDER: ProSectionId[] = ["hero", "suggestions"];
const PRO_LABELS: Record<ProSectionId, string> = {
  hero: "Daily capture card",
  suggestions: "Suggested actions & tips",
};
const PRO_LAYOUT_KEY = "droplet-pro-layout-web-v1";

function loadProLayout(): { order: ProSectionId[]; hidden: ProSectionId[] } {
  try {
    const raw = localStorage.getItem(PRO_LAYOUT_KEY);
    if (!raw) return { order: [...DEFAULT_PRO_ORDER], hidden: [] };
    const parsed = JSON.parse(raw);
    const valid = new Set<string>(DEFAULT_PRO_ORDER);
    const order = Array.isArray(parsed?.order)
      ? parsed.order.filter((x: string) => valid.has(x))
      : [];
    for (const d of DEFAULT_PRO_ORDER) if (!order.includes(d)) order.push(d);
    const hidden = Array.isArray(parsed?.hidden)
      ? parsed.hidden.filter((x: string) => valid.has(x))
      : [];
    return { order, hidden };
  } catch {
    return { order: [...DEFAULT_PRO_ORDER], hidden: [] };
  }
}

function ProfessionalHomePage() {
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
  const [proLayout, setProLayout] = useState(() => loadProLayout());
  const [customizing, setCustomizing] = useState(false);
  const [dragSec, setDragSec] = useState<ProSectionId | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PRO_LAYOUT_KEY, JSON.stringify(proLayout));
    } catch {
      /* ignore */
    }
  }, [proLayout]);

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

  const heroNode = todayEntry ? (
        <div className="glass-elevated space-y-6 rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h2 className="type-h2 text-foreground">Logged for today</h2>
            <p className="mt-2 type-meta text-muted-foreground">
              Your win is captured and ready for weekly recaps.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              variant="outline"
              className="glass-panel h-12 rounded-2xl px-6 font-medium tap"
              onClick={() => navigate({ to: "/app/entry/$id", params: { id: todayEntry.id } })}
            >
              View / Edit
            </Button>
            <Button
              className="h-12 rounded-2xl bg-primary px-6 font-medium text-primary-foreground shadow-elegant tap"
              onClick={() => setRecordOpen(true)}
            >
              <Mic className="mr-2 h-4 w-4" /> Record new
            </Button>
          </div>
          <button
            onClick={() => setTextOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-4 type-meta font-medium text-muted-foreground transition-colors hover:text-foreground tap"
          >
            <Plus className="h-4 w-4" /> Write text entry
          </button>
        </div>
      ) : (
        <div className="glass-elevated relative overflow-hidden rounded-3xl p-8 text-center">
          <div
            className="pointer-events-none absolute -top-20 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-3xl opacity-75"
            style={{
              background:
                "radial-gradient(closest-side, var(--ambient-primary), transparent 100%)",
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 space-y-6">
            <p className="mx-auto max-w-sm type-meta text-muted-foreground sm:type-body">
              {quote}
            </p>

            <div className="flex flex-col items-center gap-4">
              <button
                onClick={() => setRecordOpen(true)}
                aria-label="Record today"
                className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground shadow-elegant tap"
              >
                <Mic className="h-8 w-8" />
              </button>
              <p className="type-body font-semibold text-foreground">Record today</p>

              <button
                onClick={() => setTextOpen(true)}
                className="glass-panel inline-flex h-10 items-center gap-2 rounded-xl px-4 type-meta font-medium text-muted-foreground transition-colors hover:text-foreground tap"
              >
                <Plus className="h-4 w-4" /> Quick text entry
              </button>
            </div>
          </div>
        </div>
      );

  const suggestionsNode = (
      <div className="space-y-4">
        {slide === 0 ? (
          <button
            onClick={openForToday}
            className="glass-card flex w-full items-center gap-4 rounded-2xl p-4 text-left transition-[transform,border-color] duration-200 hover:border-primary/25 tap"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <ListChecks className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="type-micro text-primary">For today</p>
              <p className="type-meta font-semibold text-foreground">
                3 things you could tackle next
              </p>
              <p className="type-micro text-muted-foreground">Based on your recent entries</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </button>
        ) : (
          <Link
            to="/app/settings"
            className="glass-card flex items-center gap-4 rounded-2xl p-4 transition-[transform,border-color] duration-200 hover:border-primary/25 tap"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="type-micro text-muted-foreground">Tip</p>
              <p className="type-meta text-foreground">
                Set up your goals to get personalised insights from your entries.
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        )}

        <div className="flex justify-center gap-2">
          {[0, 1].map((idx) => (
            <button
              key={idx}
              onClick={() => setSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                slide === idx ? "w-6 bg-primary" : "w-2 bg-border"
              }`}
            />
          ))}
        </div>
      </div>
  );

  const visiblePro = proLayout.order.filter((id) => !proLayout.hidden.includes(id));

  return (
    <div className="space-y-6">
      <header className="pt-2 text-center">
        <p className="type-micro text-muted-foreground">{format(new Date(), "EEEE, MMMM d")}</p>
        <h1 className="type-h1 mt-2 text-foreground">
          Hey, <span className="capitalize">{handle}</span>
        </h1>
      </header>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {customizing && (
          <>
            {proLayout.hidden.map((hid) => (
              <button
                key={hid}
                type="button"
                onClick={() =>
                  setProLayout((p) => ({ ...p, hidden: p.hidden.filter((x) => x !== hid) }))
                }
                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary tap"
              >
                <Eye className="h-3 w-3" /> Show {PRO_LABELS[hid]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setProLayout({ order: [...DEFAULT_PRO_ORDER], hidden: [] })}
              className="glass-panel rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground tap"
            >
              Reset
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setCustomizing((c) => !c)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all tap ${
            customizing
              ? "bg-gradient-brand text-primary-foreground shadow-sm"
              : "glass-panel text-muted-foreground hover:text-foreground"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{customizing ? "Done" : "Customize layout"}</span>
        </button>
      </div>

      {visiblePro.map((sid, sIdx) => (
        <div
          key={sid}
          draggable={customizing}
          onDragStart={() => customizing && setDragSec(sid)}
          onDragOver={(e) => {
            if (customizing && dragSec) e.preventDefault();
          }}
          onDrop={(e) => {
            if (!customizing || !dragSec) return;
            e.preventDefault();
            if (dragSec !== sid) {
              setProLayout((p) => ({
                ...p,
                order: placeLayoutItemBefore(p.order, dragSec, sid),
              }));
            }
            setDragSec(null);
          }}
          onDragEnd={() => setDragSec(null)}
          className={customizing ? "rounded-3xl p-2 ring-1 ring-primary/25" : ""}
        >
          {customizing && (
            <div className="mb-2 flex items-center justify-between px-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-primary cursor-grab">
                <GripVertical className="h-3.5 w-3.5" />
                {PRO_LABELS[sid]}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={sIdx <= 0}
                  onClick={() =>
                    setProLayout((p) => ({ ...p, order: moveLayoutItem(p.order, sid, -1) }))
                  }
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={sIdx >= visiblePro.length - 1}
                  onClick={() =>
                    setProLayout((p) => ({ ...p, order: moveLayoutItem(p.order, sid, 1) }))
                  }
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setProLayout((p) => ({ ...p, hidden: [...p.hidden, sid] }))}
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive"
                >
                  <EyeOff className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}
          {sid === "hero" ? heroNode : suggestionsNode}
        </div>
      ))}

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
