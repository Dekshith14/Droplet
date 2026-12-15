import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type CategoryValue } from "@/lib/categories";
import { toast } from "sonner";
import { Check } from "lucide-react";

export default function QuickLogForm({ onSaved }: { onSaved?: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<CategoryValue>("delivery");
  const [justSaved, setJustSaved] = useState(false);

  const mut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("entries").insert({
        user_id: user!.id,
        content: content.trim(),
        category,
        entry_date: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setContent("");
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);
      qc.invalidateQueries({ queryKey: ["entries"] });
      qc.invalidateQueries({ queryKey: ["entries-today"] });
      qc.invalidateQueries({ queryKey: ["entries-recent"] });
      qc.invalidateQueries({ queryKey: ["streak"] });
      toast.success("Entry saved ✨");
      onSaved?.();
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to save"),
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (content.trim()) mut.mutate(); }}>
      <Textarea
        value={content} onChange={e => setContent(e.target.value)}
        placeholder="What did you accomplish today?"
        className="min-h-[120px] resize-none rounded-xl text-base"
        maxLength={1000}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map(c => (
          <button key={c.value} type="button" onClick={() => setCategory(c.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium tap ${category === c.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>
      <Button type="submit" disabled={!content.trim() || mut.isPending}
        className="mt-4 h-11 w-full rounded-full bg-gradient-brand text-primary-foreground shadow-elegant tap">
        {justSaved ? <><Check className="mr-1 h-4 w-4 animate-bounce-in" /> Saved!</> : mut.isPending ? "Saving…" : "Save Entry"}
      </Button>
    </form>
  );
}
