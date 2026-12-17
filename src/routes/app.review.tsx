import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { format, subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Copy, Download, Mail, MessageSquare, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DRAFT_FORMATS,
  type DraftDoc,
  type DraftType,
  buildFallbackDraft,
  deleteDraftDoc,
  draftToMarkdown,
  loadSavedDrafts,
  saveDraftDoc,
} from "@/lib/dropletMeta";
import { draftToSlack, draftToEmail } from "@/lib/exportFormatters";

export const Route = createFileRoute("/app/review")({
  component: ReviewWizardPage,
  validateSearch: (s: Record<string, unknown>): { type?: DraftType; view?: string } => ({
    type: typeof s.type === "string" ? (s.type as DraftType) : undefined,
    view: typeof s.view === "string" ? s.view : undefined,
  }),
  head: () => ({ meta: [{ title: "Review Draft — Droplet" }] }),
});

function ReviewWizardPage() {
  const { type, view } = Route.useSearch();
  const { user } = useAuth();

  const [savedDrafts, setSavedDrafts] = useState<DraftDoc[]>([]);
  const draftType: DraftType = type ?? "one_on_one";
  const formatMeta = DRAFT_FORMATS.find((f) => f.type === draftType) ?? DRAFT_FORMATS[0];

  const [start, setStart] = useState(format(subDays(new Date(), formatMeta.presets[0].days), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [customPrompt, setCustomPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [doc, setDoc] = useState<DraftDoc | null>(null);

  useEffect(() => {
    setSavedDrafts(loadSavedDrafts());
  }, []);

  useEffect(() => {
    if (!doc) return;
    saveDraftDoc(doc);
  }, [doc]);

  async function generate() {
    if (!user) return;
    setGenerating(true);
    try {
      const { data: entries } = await supabase
        .from("entries")
        .select("content, entry_date")
        .eq("user_id", user.id)
        .gte("entry_date", start)
        .lte("entry_date", end)
        .order("entry_date", { ascending: false });

      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: {
          mode: "draft",
          draft_type: draftType,
          start_date: start,
          end_date: end,
          custom_prompt: customPrompt || undefined,
        },
      });

      let next: DraftDoc;
      if (error || !(data as any)?.review?.generated_text) {
        next = buildFallbackDraft(draftType, start, end, entries ?? [], customPrompt);
      } else {
        const parsed = JSON.parse((data as any).review.generated_text);
        next = parsed?.sections?.length
          ? parsed
          : buildFallbackDraft(draftType, start, end, entries ?? [], customPrompt);
      }
      const saved = saveDraftDoc(next);
      setDoc(saved);
      setSavedDrafts(loadSavedDrafts());
      toast.success("Draft ready");
    } catch {
      const fallback = saveDraftDoc(buildFallbackDraft(draftType, start, end, [], customPrompt));
      setDoc(fallback);
      setSavedDrafts(loadSavedDrafts());
    } finally {
      setGenerating(false);
    }
  }

  function addSection() {
    if (!doc) return;
    const title = window.prompt("Section title:");
    if (!title?.trim()) return;
    setDoc({
      ...doc,
      sections: [
        ...doc.sections,
        { id: `sec-${Date.now()}`, title: title.trim(), content: "" },
      ],
    });
  }

  function removeSection(id: string) {
    if (!doc) return;
    setDoc({ ...doc, sections: doc.sections.filter((s) => s.id !== id) });
  }

  function updateSectionContent(id: string, content: string) {
    if (!doc) return;
    setDoc({
      ...doc,
      sections: doc.sections.map((s) => (s.id === id ? { ...s, content } : s)),
    });
  }

  function downloadMd(d: DraftDoc) {
    const blob = new Blob([draftToMarkdown(d)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${d.draft_type}-${d.date_range.end}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (view === "saved" && !doc) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/app/drafts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-4 w-4" /> Back
          </Link>
          <Link to="/app/drafts">
            <Button size="sm" className="rounded-full">New draft</Button>
          </Link>
        </div>
        <h1 className="font-serif text-3xl font-bold">Saved drafts</h1>
        {savedDrafts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="text-sm font-medium">No saved drafts yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Generate one from Prepare a draft.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {savedDrafts.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4 shadow-soft">
                <button onClick={() => setDoc(d)} className="min-w-0 flex-1 text-left">
                  <p className="font-serif text-base font-bold">{d.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.date_range.start} – {d.date_range.end}
                  </p>
                </button>
                <button
                  onClick={() => {
                    if (d.id) deleteDraftDoc(d.id);
                    setSavedDrafts(loadSavedDrafts());
                  }}
                  className="rounded-full p-2 text-muted-foreground hover:text-destructive"
                  aria-label="Delete draft"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      <div className="flex items-center justify-between">
        <Link to="/app/drafts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-4 w-4" /> Back
        </Link>
        {doc && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                await navigator.clipboard.writeText(draftToMarkdown(doc));
                toast.success("Copied draft");
              }}
            >
              <Copy className="mr-1 h-3.5 w-3.5" /> Copy all
            </Button>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadMd(doc)}>
              <Download className="mr-1 h-3.5 w-3.5" /> Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                await navigator.clipboard.writeText(draftToSlack(doc));
                toast.success("Copied for Slack");
              }}
            >
              <MessageSquare className="mr-1 h-3.5 w-3.5" /> Slack
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                const { subject, body } = draftToEmail(doc);
                await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
                window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                toast.success("Email snippet copied");
              }}
            >
              <Mail className="mr-1 h-3.5 w-3.5" /> Email
            </Button>
          </div>
        )}
      </div>

      {!doc ? (
        <div className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div>
            <h1 className="font-serif text-2xl font-bold">{formatMeta.label}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{formatMeta.description}</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Timeframe presets</p>
            <div className="flex flex-wrap gap-2">
              {formatMeta.presets.map((p) => (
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

          {draftType === "custom" && (
            <div>
              <label className="text-xs font-medium text-muted-foreground">Your questions</label>
              <Textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="What would you like Droplet to pull from your entries?"
                className="mt-1 min-h-[100px]"
              />
            </div>
          )}

          <Button onClick={generate} disabled={generating} className="w-full rounded-full">
            <Sparkles className="mr-1.5 h-4 w-4" />
            {generating ? "Generating draft…" : "Generate draft"}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h1 className="font-serif text-2xl font-bold">{doc.title}</h1>
            <p className="text-xs text-muted-foreground">
              Draft — you're in control. Changes are saved automatically.
            </p>
          </div>

          {doc.sections.map((s) => (
            <div key={s.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-serif text-lg font-bold">{s.title}</h2>
                <button
                  onClick={() => removeSection(s.id)}
                  className="rounded-full p-1 text-muted-foreground hover:text-destructive"
                  aria-label="Remove section"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <Textarea
                value={s.content}
                onChange={(e) => updateSectionContent(s.id, e.target.value)}
                className="min-h-[110px]"
              />
            </div>
          ))}

          <Button variant="outline" onClick={addSection} className="w-full rounded-full">
            <Plus className="mr-1.5 h-4 w-4" /> Add section
          </Button>
        </div>
      )}
    </div>
  );
}
