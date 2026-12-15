import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CATEGORIES } from "@/lib/categories";
import { toast } from "sonner";
import { Sparkles, Copy, Download, RefreshCw } from "lucide-react";
import { format, subDays, parseISO } from "date-fns";
import { Logo } from "@/components/Logo";
import { exportToPDF } from "@/utils/exportPDF";

export default function ReviewView() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [start, setStart] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [end, setEnd] = useState(format(new Date(), "yyyy-MM-dd"));
  const [cats, setCats] = useState<string[]>([]);
  const [generated, setGenerated] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const past = useQuery({
    queryKey: ["reviews", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const gen = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { start_date: start, end_date: end, categories: cats },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { review: { generated_text: string } };
    },
    onSuccess: (d) => {
      setGenerated(d.review.generated_text);
      qc.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Your review is ready ✨");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to generate"),
  });

  const toggleCat = (v: string) => setCats(cs => cs.includes(v) ? cs.filter(x => x !== v) : [...cs, v]);

  async function copy() {
    await navigator.clipboard.writeText(generated);
    toast.success("Copied to clipboard");
  }

  async function download() {
    setExporting(true);
    try {
      await exportToPDF("review-export", `droplet-review-${start}-to-${end}.pdf`);
      toast.success("PDF downloaded");
    } finally { setExporting(false); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Generate Review</h1>
        <p className="mt-1 text-sm text-muted-foreground">AI-written narrative from your entries.</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Step 1 — Date range</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="start" className="text-xs">Start</Label>
            <Input id="start" type="date" value={start} onChange={e => setStart(e.target.value)} className="mt-1 h-11" />
          </div>
          <div>
            <Label htmlFor="end" className="text-xs">End</Label>
            <Input id="end" type="date" value={end} onChange={e => setEnd(e.target.value)} className="mt-1 h-11" />
          </div>
        </div>

        <p className="mb-3 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Step 2 — Categories (optional)</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(c => {
            const active = cats.includes(c.value);
            return (
              <button key={c.value} type="button" onClick={() => toggleCat(c.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium tap ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {c.emoji} {c.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{cats.length === 0 ? "All categories included" : `${cats.length} selected`}</p>

        <Button onClick={() => gen.mutate()} disabled={gen.isPending}
          className="mt-5 h-12 w-full rounded-full bg-gradient-brand text-primary-foreground shadow-elegant tap">
          <Sparkles className="mr-2 h-4 w-4" /> {gen.isPending ? "Droplet is writing…" : "Generate Summary"}
        </Button>
      </div>

      {gen.isPending && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <p className="mb-3 text-sm font-medium">✨ Droplet is writing your review…</p>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-10/12" /><Skeleton className="h-4 w-9/12" />
          </div>
        </div>
      )}

      {generated && !gen.isPending && (
        <div className="space-y-3">
          <div id="review-export" className="rounded-2xl border border-border bg-white p-8 text-slate-900 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
              <Logo className="h-7 w-7" />
              <span className="text-lg font-bold text-slate-900">Droplet</span>
              <span className="ml-auto text-xs text-slate-500">Performance Review Summary</span>
            </div>
            <div className="mt-4">
              <p className="text-sm text-slate-700">{user?.email}</p>
              <p className="text-xs text-slate-500">{format(parseISO(start), "MMM d, yyyy")} – {format(parseISO(end), "MMM d, yyyy")}</p>
            </div>
            <hr className="my-5 border-slate-200" />
            <div className="space-y-3 text-[13.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">{generated}</div>
            <hr className="my-5 border-slate-200" />
            <p className="text-[10px] text-slate-400">Generated by Droplet • {format(new Date(), "MMM d, yyyy")}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copy} className="rounded-full"><Copy className="mr-1 h-4 w-4" /> Copy</Button>
            <Button variant="outline" onClick={download} disabled={exporting} className="rounded-full"><Download className="mr-1 h-4 w-4" /> {exporting ? "Generating…" : "Download PDF"}</Button>
            <Button variant="outline" onClick={() => gen.mutate()} disabled={gen.isPending} className="rounded-full"><RefreshCw className="mr-1 h-4 w-4" /> Regenerate</Button>
          </div>
        </div>
      )}

      {past.data && past.data.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold">Past reviews</h2>
          <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card">
            {past.data.map(r => (
              <AccordionItem key={r.id} value={r.id} className="px-4">
                <AccordionTrigger className="text-sm">
                  {format(parseISO(r.date_range_start), "MMM d")} – {format(parseISO(r.date_range_end), "MMM d, yyyy")}
                </AccordionTrigger>
                <AccordionContent>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{r.generated_text}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}
    </div>
  );
}
