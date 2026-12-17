import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { addWeeks, startOfWeek, endOfWeek, subWeeks, format, parseISO, isSameDay } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  History,
  FileEdit,
  ArrowRight,
  Sparkles,
  Copy,
  Download,
  Trash2,
  Check,
  TrendingUp,
  Mail,
  MessageSquare,
  FileText,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  buildFallbackRecap,
  getGoalCheckins,
  getGoalFreezes,
  type StructuredRecap,
} from "@/lib/dropletMeta";
import {
  recapToSlack,
  recapToEmail,
  buildPerformanceReviewHtml,
  buildPerformanceReviewMarkdown,
} from "@/lib/exportFormatters";

export const Route = createFileRoute("/app/recap")({
  component: RecapPage,
  head: () => ({ meta: [{ title: "Recaps — Droplet" }] }),
});

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function RecapPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [recap, setRecap] = useState<StructuredRecap | null>(null);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const today = new Date();
  const weekStart = startOfWeek(addWeeks(today, offset), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const startStr = format(weekStart, "yyyy-MM-dd");
  const endStr = format(weekEnd, "yyyy-MM-dd");

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries-week", user?.id, startStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("user_id", user!.id)
        .gte("entry_date", startStr)
        .lte("entry_date", endStr);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const past = useQuery({
    queryKey: ["recaps", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const gen = useMutation({
    mutationFn: async (opts?: { mode?: "weekly_recap" | "multi_week"; start?: string; end?: string }) => {
      const s = opts?.start ?? startStr;
      const e = opts?.end ?? endStr;
      const mode = opts?.mode ?? "weekly_recap";
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode, start_date: s, end_date: e, categories: [] },
      });
      if (error || (data as any)?.error) {
        const fb = buildFallbackRecap(entries ?? [], s, e);
        return { review: { id: null as string | null, generated_text: JSON.stringify(fb) }, parsed: fb };
      }
      const parsed = JSON.parse((data as any).review.generated_text) as StructuredRecap;
      return { review: (data as any).review, parsed: parsed.metrics ? parsed : buildFallbackRecap(entries ?? [], s, e) };
    },
    onSuccess: (d) => {
      setRecap(d.parsed);
      setActiveReviewId(d.review.id ?? null);
      qc.invalidateQueries({ queryKey: ["recaps"] });
      toast.success("Recap ready");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to generate"),
  });

  const delReview = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setRecap(null);
      setActiveReviewId(null);
      qc.invalidateQueries({ queryKey: ["recaps"] });
      toast.success("Recap deleted");
    },
  });

  function loadPast(r: any) {
    try {
      const p = JSON.parse(r.generated_text);
      if (p?.metrics) {
        setRecap(p as StructuredRecap);
      } else {
        setRecap({
          narrative: p?.narrative ?? r.generated_text,
          metrics: { wins: 0, goals_hit: 0, entries: p?.total_entries ?? 0, tasks: 0 },
          wins: [],
          challenges: [],
          behaviour_highlights: [],
          focus_areas: [],
          date_range: { start: r.date_range_start, end: r.date_range_end },
        });
      }
      setActiveReviewId(r.id);
    } catch {
      toast.error("Couldn't open this recap");
    }
    setHistoryOpen(false);
  }

  function recapToText(r: StructuredRecap) {
    let txt = `Recap (${r.date_range.start} – ${r.date_range.end})\n\n${r.narrative}\n\n`;
    if (r.wins.length) txt += `Wins:\n${r.wins.map((w) => `- ${w}`).join("\n")}\n\n`;
    if (r.challenges.length) txt += `Challenges:\n${r.challenges.map((c) => `- ${c}`).join("\n")}\n\n`;
    if (r.focus_areas.length) txt += `Focus Areas:\n${r.focus_areas.map((f) => `- ${f}`).join("\n")}\n`;
    return txt;
  }

  function downloadRecap(r: StructuredRecap) {
    const blob = new Blob([recapToText(r)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recap-${r.date_range.start}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const hasEntry = (d: Date) => entries?.some((e) => isSameDay(parseISO(e.entry_date), d)) ?? false;
  const total = entries?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">Recaps</h1>
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-full">
              <History className="mr-1.5 h-4 w-4" /> View All
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Past Recaps</DialogTitle>
            </DialogHeader>
            {(past.data?.length ?? 0) === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No recaps yet.</p>
            ) : (
              <div className="space-y-2">
                {past.data!.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-border p-3 hover:bg-muted">
                    <button onClick={() => loadPast(r)} className="min-w-0 flex-1 text-left">
                      <p className="text-sm font-medium">
                        {format(parseISO(r.date_range_start), "MMM d")} – {format(parseISO(r.date_range_end), "MMM d, yyyy")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Generated {format(parseISO(r.created_at), "MMM d, h:mm a")}
                      </p>
                    </button>
                    <button
                      onClick={() => delReview.mutate(r.id)}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-destructive"
                      aria-label="Delete recap"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Week navigator */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {total} {total === 1 ? "entry" : "entries"} this week
        </p>
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset((o) => o - 1)} className="rounded-full p-1.5 hover:bg-muted tap" aria-label="Previous week">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="whitespace-nowrap text-sm font-medium">
            {format(weekStart, "MMM d")} – {format(weekEnd, "MMM d")}
          </p>
          <button onClick={() => setOffset((o) => Math.min(0, o + 1))} disabled={offset >= 0} className="rounded-full p-1.5 hover:bg-muted disabled:opacity-30 tap" aria-label="Next week">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* M-S day tracker */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            <div className="flex justify-between">
              {dates.map((d, i) => {
                const has = hasEntry(d);
                return (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">{DAYS[i]}</span>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${has ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      {has ? <Check className="h-4 w-4" /> : d.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 border-t border-border pt-4 text-center">
              <Button
                onClick={() => gen.mutate({ mode: "weekly_recap" })}
                disabled={gen.isPending || total === 0}
                className="w-full rounded-full bg-foreground text-background hover:bg-foreground/90 sm:w-auto"
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                {gen.isPending ? "Generating…" : "Generate Recap"}
              </Button>
              {total === 0 && (
                <p className="mt-2 text-xs text-muted-foreground">Add entries first to generate a recap.</p>
              )}
            </div>
          </>
        )}
      </div>

      {gen.isPending && <Skeleton className="h-48 rounded-2xl" />}

      {/* Structured Recap */}
      {recap && !gen.isPending && (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-bold">This Week</h2>
              <p className="text-xs text-muted-foreground">
                {recap.date_range.start} – {recap.date_range.end}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={async () => {
                  await navigator.clipboard.writeText(recapToText(recap));
                  toast.success("Recap copied to clipboard");
                }}
              >
                <Copy className="mr-1 h-3.5 w-3.5" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadRecap(recap)}>
                <Download className="mr-1 h-3.5 w-3.5" /> TXT
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={async () => {
                  await navigator.clipboard.writeText(recapToSlack(recap));
                  toast.success("Copied Slack check-in snippet");
                }}
              >
                <MessageSquare className="mr-1 h-3.5 w-3.5" /> Slack
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={async () => {
                  const { subject, body } = recapToEmail(recap);
                  await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
                  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                  toast.success("Email snippet copied");
                }}
              >
                <Mail className="mr-1 h-3.5 w-3.5" /> Email
              </Button>
              {activeReviewId && (
                <Button variant="outline" size="sm" className="rounded-full text-destructive" onClick={() => delReview.mutate(activeReviewId)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          <p className="whitespace-pre-wrap text-sm leading-relaxed">{recap.narrative}</p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: "Wins", value: recap.metrics.wins },
              { label: "Goals Hit", value: recap.metrics.goals_hit },
              { label: "Entries", value: recap.metrics.entries },
              { label: "Tasks", value: recap.metrics.tasks },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-border bg-muted/40 p-3 text-center">
                <p className="font-serif text-2xl font-bold">{m.value}</p>
                <p className="text-xs text-muted-foreground">{m.label}</p>
              </div>
            ))}
          </div>

          {recap.wins.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">Wins</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {recap.wins.map((w, i) => (
                  <li key={i} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {recap.challenges.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">Challenges</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {recap.challenges.map((c, i) => <li key={i}>• {c}</li>)}
              </ul>
            </div>
          )}

          {recap.behaviour_highlights.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">Behaviour Highlights</h3>
              <div className="mt-2 space-y-2">
                {recap.behaviour_highlights.map((bh, i) => (
                  <div key={i} className="rounded-xl bg-muted/50 px-3 py-2 text-sm">
                    <span className="font-medium">{bh.behaviour}: </span>
                    <span className="text-muted-foreground">{bh.summary}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recap.focus_areas.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">Focus Areas for Next Week</h3>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {recap.focus_areas.map((f, i) => <li key={i}>→ {f}</li>)}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Multi-week Progress Report */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Multi-week progress report</p>
              <p className="text-xs text-muted-foreground">Roll up the last 4 or 8 weeks into one milestone summary.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={gen.isPending}
              onClick={() =>
                gen.mutate({
                  mode: "multi_week",
                  start: format(subWeeks(today, 4), "yyyy-MM-dd"),
                  end: format(today, "yyyy-MM-dd"),
                })
              }
            >
              4 weeks
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={gen.isPending}
              onClick={() =>
                gen.mutate({
                  mode: "multi_week",
                  start: format(subWeeks(today, 8), "yyyy-MM-dd"),
                  end: format(today, "yyyy-MM-dd"),
                })
              }
            >
              8 weeks
            </Button>
          </div>
        </div>
      </div>

      {/* Performance Review Export (PDF & Markdown) */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Performance review export</p>
              <p className="text-xs text-muted-foreground">Export your Quarter or Full Year with Consistency Graph as PDF or Markdown.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                const since = format(subWeeks(today, 13), "yyyy-MM-dd");
                const { data: ents } = await supabase
                  .from("entries")
                  .select("entry_date,category,content")
                  .eq("user_id", user!.id)
                  .gte("entry_date", since)
                  .order("entry_date", { ascending: false });
                const html = buildPerformanceReviewHtml({
                  periodLabel: "Last Quarter (90 days)",
                  userName:
                    (user?.user_metadata?.display_name as string) ||
                    user?.email?.split("@")[0] ||
                    "Droplet User",
                  entries: ents ?? [],
                  goalCheckins: getGoalCheckins(),
                  frozenDates: getGoalFreezes(),
                });
                const win = window.open("", "_blank");
                if (win) {
                  win.document.write(html);
                  win.document.close();
                  win.focus();
                  win.print();
                } else {
                  toast.error("Allow popups to print/save PDF");
                }
              }}
            >
              <FileText className="mr-1 h-3.5 w-3.5" /> Quarter PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                const since = format(subWeeks(today, 52), "yyyy-MM-dd");
                const { data: ents } = await supabase
                  .from("entries")
                  .select("entry_date,category,content")
                  .eq("user_id", user!.id)
                  .gte("entry_date", since)
                  .order("entry_date", { ascending: false });
                const md = buildPerformanceReviewMarkdown({
                  periodLabel: "Full Year (52 weeks)",
                  userName:
                    (user?.user_metadata?.display_name as string) ||
                    user?.email?.split("@")[0] ||
                    "Droplet User",
                  entries: ents ?? [],
                  goalCheckins: getGoalCheckins(),
                  frozenDates: getGoalFreezes(),
                });
                const blob = new Blob([md], { type: "text/markdown" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `droplet-review-${format(today, "yyyy-MM-dd")}.md`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success("Downloaded Markdown review");
              }}
            >
              <Download className="mr-1 h-3.5 w-3.5" /> Year .MD
            </Button>
          </div>
        </div>
      </div>

      {/* Prepare a draft */}
      <Link to="/app/drafts" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft tap hover:bg-muted/30">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FileEdit className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Prepare a draft</p>
          <p className="text-xs text-muted-foreground">Generate contents for 1:1, self-assessment, weekly update, sprint update, and more</p>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </div>
  );
}
