import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { differenceInDays, format, subDays, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, History, Copy, Download, FileText, Trash2, Info } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
} from "recharts";

export const Route = createFileRoute("/app/behaviours")({
  component: BehavioursPage,
  head: () => ({ meta: [{ title: "Patterns — Droplet" }] }),
});

const BEHAVIOURS = ["Ownership", "Collaboration", "Communication", "Customer Focus", "Continuous Improvement"];
const RANGE_PRESETS = [
  { label: "Last 2 weeks", days: 14 },
  { label: "Last month", days: 30 },
  { label: "Last 3 months", days: 90 },
  { label: "Last 6 months", days: 180 },
  { label: "All time", days: 3650 },
];

interface Analysis {
  narrative: string;
  evidence: { behaviour: string; examples: { content: string; entry_date: string; entry_id?: string }[] }[];
  opportunities: { behaviour: string; reason: string; actions: string[] }[];
  questions: { behaviour: string; items: string[] }[];
  scores: Record<string, number>;
  date_range: { start: string; end: string };
  total_entries: number;
}

function BehavioursPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [chart, setChart] = useState<"radar" | "bars">("radar");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [signalsInfoOpen, setSignalsInfoOpen] = useState(false);

  const past = useQuery({
    queryKey: ["reviews", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(15);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const gen = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "analysis", start_date: start, end_date: end, categories: [] },
      });
      if (error) {
        let msg = error.message ?? "Failed to generate";
        try {
          const ctx = (error as any)?.context;
          if (ctx && typeof ctx.json === "function") {
            const body = await ctx.json();
            if (body?.error) msg = body.error;
            else if (body?.message) msg = body.message;
          }
        } catch {
          /* keep fallback message */
        }
        throw new Error(msg);
      }
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { review: { generated_text: string; created_at: string } };
    },
    onSuccess: (d) => {
      try {
        const parsed = JSON.parse(d.review.generated_text) as Analysis;
        setAnalysis(parsed);
        setGeneratedAt(d.review.created_at);
        setGenOpen(false);
      } catch {
        toast.error("Couldn't parse analysis. Try again.");
      }
      qc.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Patterns ready");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to generate"),
  });

  const delAnalysis = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Analysis deleted");
    },
  });

  const [historyOpen, setHistoryOpen] = useState(false);

  // Parse latest stored review on first load (effect, not render)
  useEffect(() => {
    if (analysis || gen.isPending) return;
    if (!past.data || past.data.length === 0) return;
    for (const row of past.data) {
      try {
        const p = JSON.parse(row.generated_text);
        if (p?.scores) {
          setAnalysis(p);
          setGeneratedAt(row.created_at);
          break;
        }
      } catch { /* ignore */ }
    }
  }, [past.data, analysis, gen.isPending]);

  function loadPast(text: string, createdAt: string) {
    try {
      const p = JSON.parse(text);
      if (p?.scores) {
        setAnalysis(p);
        setGeneratedAt(createdAt);
        setHistoryOpen(false);
        toast.success("Loaded analysis");
      }
    } catch {
      toast.error("Couldn't load this analysis");
    }
  }

  const isStale = generatedAt ? differenceInDays(new Date(), parseISO(generatedAt)) >= 7 : false;

  const chartData = BEHAVIOURS.map(b => ({
    behaviour: b,
    score: analysis?.scores[b] ?? 0,
  }));

  const observed = analysis ? BEHAVIOURS.filter(b => (analysis.scores[b] ?? 0) > 0) : [];
  const noEvidence = analysis ? BEHAVIOURS.filter(b => (analysis.scores[b] ?? 0) === 0) : [];
  const opportunities = analysis?.opportunities ?? [];

  async function copy() {
    if (!analysis) return;
    await navigator.clipboard.writeText(toMarkdown(analysis));
    toast.success("Copied as Markdown");
  }

  function download() {
    if (!analysis) return;
    const md = toMarkdown(analysis);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `droplet-patterns-${start}-to-${end}.md`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">Patterns</h1>
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-full">
              <History className="mr-1 h-4 w-4" />
              <span className="hidden sm:inline">View Analyses</span>
              <span className="sm:hidden">History</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Past analyses</DialogTitle>
            </DialogHeader>
            {(past.data?.length ?? 0) === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No analyses yet.</p>
            ) : (
              <div className="space-y-2">
                {past.data!.map(r => (
                  <div key={r.id} className="flex items-center gap-2 rounded-xl border border-border p-3 hover:bg-muted">
                    <button
                      onClick={() => loadPast(r.generated_text, r.created_at)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                          {format(parseISO(r.date_range_start), "MMM d")} – {format(parseISO(r.date_range_end), "MMM d, yyyy")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Generated {format(parseISO(r.created_at), "MMM d, h:mm a")}
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => delAnalysis.mutate(r.id)}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-destructive"
                      aria-label="Delete analysis"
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

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-bold">Behaviours Analysis</h2>
          {analysis && (
            <p className="mt-1 text-xs text-muted-foreground">
              {format(parseISO(analysis.date_range.start), "MMM d, yyyy")} – {format(parseISO(analysis.date_range.end), "MMM d, yyyy")} · {analysis.total_entries} entries
            </p>
          )}
        </div>
        <Dialog open={genOpen} onOpenChange={setGenOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="shrink-0 rounded-full">
              <Sparkles className="mr-1 h-4 w-4" /> Generate
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Generate Analysis</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {RANGE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setStart(format(subDays(new Date(), p.days), "yyyy-MM-dd"));
                      setEnd(format(new Date(), "yyyy-MM-dd"));
                    }}
                    className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Start date</label>
                  <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">End date</label>
                  <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="mt-1" />
                </div>
              </div>
              <Button onClick={() => gen.mutate()} disabled={gen.isPending} className="w-full rounded-full">
                {gen.isPending ? "Generating…" : "Generate Analysis"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isStale && analysis && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
          <span className="font-medium text-primary">It's been over a week — consider refreshing your analysis.</span>
          <button onClick={() => setGenOpen(true)} className="font-semibold text-primary underline">
            Generate new
          </button>
        </div>
      )}

      {gen.isPending && (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      )}

      {!analysis && !gen.isPending && (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-3xl">🔮</p>
          <p className="mt-3 text-sm font-medium">No analysis yet</p>
          <p className="text-xs text-muted-foreground">Generate one to surface behaviours from your entries.</p>
        </div>
      )}

      {analysis && (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Stat label="Entries" value={String(analysis.total_entries)} />
            <Stat label="Behaviours" value={String(observed.length)} />
            <div className="relative rounded-2xl border border-border bg-card p-4 text-center shadow-soft">
              <p className="font-serif text-2xl font-bold">
                {String(analysis.evidence.reduce((a, b) => a + b.examples.length, 0))}
              </p>
              <button
                onClick={() => setSignalsInfoOpen((v) => !v)}
                className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                Signals <Info className="h-3 w-3" />
              </button>
              {signalsInfoOpen && (
                <p className="mt-2 rounded-lg bg-muted p-2 text-[11px] text-muted-foreground">
                  Counts unique behaviour signals detected across your entries (max 1 per behaviour per entry).
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <p className="text-center text-xs font-medium text-muted-foreground">Key behaviours observed</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {observed.map(b => (
                <span key={b} className="rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">{b}</span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Behaviour Map</h3>
              <div className="flex gap-1 rounded-full bg-muted p-1 text-xs">
                <button onClick={() => setChart("radar")} className={`rounded-full px-3 py-1 ${chart === "radar" ? "bg-card font-medium" : "text-muted-foreground"}`}>Radar</button>
                <button onClick={() => setChart("bars")} className={`rounded-full px-3 py-1 ${chart === "bars" ? "bg-card font-medium" : "text-muted-foreground"}`}>Bars</button>
              </div>
            </div>
            <div className="h-72 w-full overflow-hidden">
              <ResponsiveContainer>
                {chart === "radar" ? (
                  <RadarChart data={chartData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                    <PolarGrid stroke="oklch(0.85 0.01 80)" />
                    <PolarAngleAxis dataKey="behaviour" tick={{ fontSize: 10, fill: "oklch(0.4 0.01 60)" }} />
                    <PolarRadiusAxis angle={90} domain={[0, 5]} tick={false} axisLine={false} />
                    <Radar dataKey="score" stroke="oklch(0.65 0.20 28)" fill="oklch(0.65 0.20 28)" fillOpacity={0.4} />
                  </RadarChart>
                ) : (
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 50 }}>
                    <XAxis dataKey="behaviour" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" height={60} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="oklch(0.65 0.20 28)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold">Your Performance Narrative</h2>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{analysis.narrative}</p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold">Evidence Behind the Patterns</h2>
            {analysis.evidence.map(ev => (
              <div key={ev.behaviour} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{ev.behaviour}</p>
                  <span className="text-xs text-muted-foreground">{ev.examples.length} {ev.examples.length === 1 ? "example" : "examples"}</span>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  {ev.examples.map((ex, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-foreground" />
                      <span className="flex-1">
                        {ex.content}
                        <span className="ml-2 text-xs text-muted-foreground">{format(parseISO(ex.entry_date), "MMM d")}</span>
                        {ex.entry_id && (
                          <Link
                            to="/app/entry/$id"
                            params={{ id: ex.entry_id }}
                            className="ml-2 text-xs font-medium text-primary underline"
                          >
                            View
                          </Link>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          {opportunities.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-serif text-xl font-bold">Opportunities to Grow</h2>
              {opportunities.map(o => (
                <div key={o.behaviour} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{o.behaviour}</p>
                    {noEvidence.includes(o.behaviour) && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">No evidence</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{o.reason}</p>
                  {o.actions.length > 0 && (
                    <>
                      <p className="mt-3 text-xs font-semibold">Possible actions:</p>
                      <ul className="mt-1 space-y-1 text-sm">
                        {o.actions.map((a, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-foreground" />
                            <span className="flex-1">{a}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ))}
            </section>
          )}

          {analysis.questions.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-serif text-xl font-bold">Questions You Could Ask Colleagues</h2>
              <p className="text-sm text-muted-foreground">Collect feedback aligned with the behaviours you're developing. Share these questions with your manager or peers.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {analysis.questions.map(q => (
                  <div key={q.behaviour} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                    <p className="text-sm font-semibold">{q.behaviour}</p>
                    <ul className="mt-3 space-y-2 text-sm">
                      {q.items.map((item, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-foreground" />
                          <span className="flex-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Export this analysis</p>
                <p className="text-xs text-muted-foreground">Copy the content or download it as a Markdown file.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="rounded-full" onClick={copy}><Copy className="mr-1 h-4 w-4" /> Copy</Button>
                <Button variant="outline" size="sm" className="rounded-full" onClick={download}><Download className="mr-1 h-4 w-4" /> Download</Button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-soft">
      <p className="font-serif text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function toMarkdown(a: Analysis): string {
  let md = `# Behaviours Analysis\n\n_${a.date_range.start} – ${a.date_range.end} · ${a.total_entries} entries_\n\n`;
  md += `## Performance Narrative\n\n${a.narrative}\n\n`;
  md += `## Evidence\n\n`;
  for (const e of a.evidence) {
    md += `### ${e.behaviour}\n`;
    for (const ex of e.examples) md += `- ${ex.content} _(${ex.entry_date})_\n`;
    md += `\n`;
  }
  md += `## Opportunities to Grow\n\n`;
  for (const o of a.opportunities) {
    md += `### ${o.behaviour}\n${o.reason}\n`;
    for (const act of o.actions) md += `- ${act}\n`;
    md += `\n`;
  }
  md += `## Questions for Colleagues\n\n`;
  for (const q of a.questions) {
    md += `### ${q.behaviour}\n`;
    for (const i of q.items) md += `- ${i}\n`;
    md += `\n`;
  }
  return md;
}
