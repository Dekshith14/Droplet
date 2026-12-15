import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  ChevronLeft,
  Calendar,
  Pencil,
  Trash2,
  CheckCircle2,
  ArrowRight,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  type EntryMeta,
  buildFallbackEntryMeta,
  loadEntryMeta,
  saveEntryMeta,
} from "@/lib/dropletMeta";
import { CATEGORIES, categoryLabel, type CategoryValue } from "@/lib/categories";

export const Route = createFileRoute("/app/entry/$id")({
  component: EntryDetailPage,
  head: () => ({ meta: [{ title: "Entry — Droplet" }] }),
});

function EntryDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: entry, isLoading } = useQuery({
    queryKey: ["entry", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!id,
  });

  const [meta, setMeta] = useState<EntryMeta>({});
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftCategory, setDraftCategory] = useState<CategoryValue>("other");
  const [newChallenge, setNewChallenge] = useState("");
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    if (!entry) return;
    const saved = loadEntryMeta(entry.id);
    if (saved.summary?.length || saved.impact) {
      setMeta(saved);
    } else {
      const fb = buildFallbackEntryMeta(entry.content, entry.category);
      setMeta(fb);
      saveEntryMeta(entry.id, fb);
    }
    setDraftCategory((entry.category as CategoryValue) ?? "other");
  }, [entry]);

  const updateEntry = useMutation({
    mutationFn: async (patch: { content?: string; category?: CategoryValue; entry_date?: string }) => {
      const { error } = await supabase.from("entries").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entry", id] });
      qc.invalidateQueries({ queryKey: ["entries"] });
      setEditingSection(null);
      toast.success("Entry updated");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to update"),
  });

  const delEntry = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entries"] });
      toast.success("Entry deleted");
      navigate({ to: "/app/timeline" });
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to delete"),
  });

  function updateMeta(patch: Partial<EntryMeta>) {
    setMeta((prev) => {
      const next = { ...prev, ...patch };
      saveEntryMeta(id, next);
      return next;
    });
  }

  async function reparseWithAI() {
    if (!entry) return;
    setParsing(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "parse_entry", content: entry.content },
      });
      if (error || !data?.parsed) {
        const fb = buildFallbackEntryMeta(entry.content, entry.category);
        updateMeta(fb);
        toast.info("Structured locally (AI edge function not deployed yet).");
      } else {
        updateMeta({ ...data.parsed });
        toast.success("Entry analysed");
      }
    } catch {
      updateMeta(buildFallbackEntryMeta(entry.content, entry.category));
    } finally {
      setParsing(false);
    }
  }

  function addChallenge(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const list = meta.challenges ?? [];
    if (list.includes(clean)) return;
    updateMeta({ challenges: [...list, clean] });
    setNewChallenge("");
  }

  function removeChallenge(idx: number) {
    const list = [...(meta.challenges ?? [])];
    list.splice(idx, 1);
    updateMeta({ challenges: list });
  }

  if (isLoading) return <p className="py-12 text-center text-sm text-muted-foreground">Loading entry…</p>;
  if (!entry) return <p className="py-12 text-center text-sm text-muted-foreground">Entry not found.</p>;

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const isToday = entry.entry_date === todayStr;

  return (
    <div className="space-y-5 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/timeline"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Link>
        <div className="flex items-center gap-2">
          {isToday && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              Today
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{format(parseISO(entry.entry_date), "EEEE, MMM d")}</span>
            <input
              type="date"
              max={todayStr}
              value={entry.entry_date}
              onChange={(e) => {
                if (e.target.value) updateEntry.mutate({ entry_date: e.target.value });
              }}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Transcript */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">Transcript</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-full text-xs"
              onClick={reparseWithAI}
              disabled={parsing}
            >
              <Sparkles className="mr-1 h-3 w-3" /> {parsing ? "Analysing…" : "Analyse"}
            </Button>
            {editingSection === null && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 rounded-full text-xs"
                onClick={() => {
                  setDraftText(entry.content);
                  setDraftCategory(entry.category as CategoryValue);
                  setEditingSection("transcript");
                }}
              >
                <Pencil className="mr-1 h-3 w-3" /> Edit
              </Button>
            )}
          </div>
        </div>
        {editingSection === "transcript" ? (
          <div className="space-y-3">
            <Textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="min-h-[110px]"
            />
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setDraftCategory(c.value)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    draftCategory === c.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>Cancel</Button>
              <Button size="sm" onClick={() => updateEntry.mutate({ content: draftText.trim(), category: draftCategory })}>Save</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{entry.content}</p>
            <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
              {categoryLabel(entry.category)}
            </span>
          </div>
        )}
      </section>

      {/* What I did */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">What I did</h2>
          {editingSection === null && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-full text-xs"
              onClick={() => {
                setDraftText((meta.summary ?? []).join("\n"));
                setEditingSection("summary");
              }}
            >
              <Pencil className="mr-1 h-3 w-3" /> Edit
            </Button>
          )}
        </div>
        {editingSection === "summary" ? (
          <div className="space-y-3">
            <Textarea value={draftText} onChange={(e) => setDraftText(e.target.value)} className="min-h-[100px]" placeholder="One bullet per line" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>Cancel</Button>
              <Button size="sm" onClick={() => { updateMeta({ summary: draftText.split("\n").map((s) => s.trim()).filter(Boolean) }); setEditingSection(null); }}>Save</Button>
            </div>
          </div>
        ) : (
          <ul className="space-y-2 text-sm">
            {(meta.summary ?? [entry.content]).map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Impact */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">Impact</h2>
          {editingSection === null && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-full text-xs"
              onClick={() => {
                setDraftText(meta.impact ?? "");
                setEditingSection("impact");
              }}
            >
              <Pencil className="mr-1 h-3 w-3" /> Edit
            </Button>
          )}
        </div>
        {editingSection === "impact" ? (
          <div className="space-y-3">
            <Textarea value={draftText} onChange={(e) => setDraftText(e.target.value)} className="min-h-[90px]" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingSection(null)}>Cancel</Button>
              <Button size="sm" onClick={() => { updateMeta({ impact: draftText.trim() }); setEditingSection(null); }}>Save</Button>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">{meta.impact}</p>
        )}
      </section>

      {/* Behaviours Detected */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h2 className="mb-3 font-serif text-lg font-bold">Behaviours Detected</h2>
        <div className="flex flex-wrap gap-2">
          {(meta.behaviours_detected ?? []).map((b) => (
            <span
              key={b.name}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
            >
              <span>{b.name}</span>
              <span className="opacity-70">{b.confidence}%</span>
            </span>
          ))}
        </div>
      </section>

      {/* Anything tough? (Challenges / Blockers) */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-serif text-lg font-bold">Anything tough?</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Optional — capture blockers, friction or things that didn't go well.
        </p>

        {(meta.suggested_challenges?.length ?? 0) > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {meta.suggested_challenges!.map((sc) => (
              <button
                key={sc}
                onClick={() => addChallenge(sc)}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-border bg-muted/50 px-3 py-1 text-xs hover:border-primary hover:text-primary"
              >
                <Plus className="h-3 w-3" /> {sc}
              </button>
            ))}
          </div>
        )}

        {(meta.challenges?.length ?? 0) > 0 && (
          <ul className="mt-3 space-y-2">
            {meta.challenges!.map((c, idx) => (
              <li key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                <span>{c}</span>
                <button onClick={() => removeChallenge(idx)} className="text-muted-foreground hover:text-destructive">
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addChallenge(newChallenge);
          }}
          className="mt-3 flex gap-2"
        >
          <Input
            value={newChallenge}
            onChange={(e) => setNewChallenge(e.target.value)}
            placeholder="Add a challenge or blocker…"
          />
          <Button type="submit" variant="outline" disabled={!newChallenge.trim()}>
            Add
          </Button>
        </form>
      </section>

      {/* Next Steps */}
      <section className="rounded-2xl bg-foreground p-5 text-background shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">Next Steps</h2>
          {editingSection === null && (
            <button
              onClick={() => {
                setDraftText((meta.next_steps ?? []).join("\n"));
                setEditingSection("next_steps");
              }}
              className="text-xs opacity-80 hover:opacity-100"
            >
              <Pencil className="inline h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
        {editingSection === "next_steps" ? (
          <div className="space-y-3">
            <Textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="min-h-[90px] bg-background text-foreground"
              placeholder="One step per line"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditingSection(null)}>Cancel</Button>
              <Button size="sm" onClick={() => { updateMeta({ next_steps: draftText.split("\n").map((s) => s.trim()).filter(Boolean) }); setEditingSection(null); }}>Save</Button>
            </div>
          </div>
        ) : (
          <ul className="space-y-2 text-sm opacity-90">
            {(meta.next_steps ?? []).map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 opacity-60" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        to="/app/settings"
        className="block rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground hover:bg-muted/30"
      >
        Add targets in Settings to get personalized insights and track progress automatically.
      </Link>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          variant="outline"
          className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/10"
          onClick={() => {
            if (confirm("Delete this entry permanently?")) delEntry.mutate();
          }}
        >
          <Trash2 className="mr-1.5 h-4 w-4" /> Delete
        </Button>
        <Button
          className="rounded-full"
          onClick={() => {
            updateMeta({ confirmed: true });
            toast.success("Entry confirmed");
          }}
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" />
          {meta.confirmed ? "Confirmed" : "Confirm Entry"}
        </Button>
      </div>
    </div>
  );
}
