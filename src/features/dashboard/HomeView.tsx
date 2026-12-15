import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { calculateStreak } from "@/utils/exportPDF";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Flame, NotebookPen, ArrowRight } from "lucide-react";
import QuickLogForm from "./QuickLogForm";
import { categoryEmoji, categoryLabel } from "@/lib/categories";
import { format } from "date-fns";

export default function HomeView({ onQuickLog, onSeeAll }: { onQuickLog: () => void; onSeeAll: () => void }) {
  const { user } = useAuth();
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();
  const name = user?.email?.split("@")[0] ?? "there";

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("entries").select("*").eq("user_id", user!.id).order("entry_date", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const streak = entries ? calculateStreak(entries.map(e => e.entry_date)) : 0;
  const recent = entries?.slice(0, 3) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{greeting}, <span className="capitalize">{name}</span> 👋</h1>
        <p className="mt-1 text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d")}</p>
      </div>

      {/* Streak */}
      <div className="rounded-2xl border border-border bg-gradient-brand p-5 text-primary-foreground shadow-elegant">
        <div className="flex items-center gap-3">
          <Flame className="h-8 w-8" />
          <div>
            <p className="text-xs uppercase tracking-wider opacity-80">Current streak</p>
            <p className="text-3xl font-bold">{streak} {streak === 1 ? "day" : "days"}</p>
          </div>
        </div>
      </div>

      {/* Quick log */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><NotebookPen className="h-4 w-4" /> Quick log</h2>
        <QuickLogForm />
      </div>

      {/* Recent */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent entries</h2>
          <button onClick={onSeeAll} className="flex items-center gap-1 text-xs font-medium text-primary">View all <ArrowRight className="h-3 w-3" /></button>
        </div>
        {isLoading && <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>}
        {!isLoading && recent.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-3xl">🌱</p>
            <p className="mt-2 text-sm font-medium">No entries yet</p>
            <p className="text-xs text-muted-foreground">Log your first win to get started.</p>
            <Button onClick={onQuickLog} size="sm" className="mt-3 rounded-full">Log a win</Button>
          </div>
        )}
        <div className="space-y-2">
          {recent.map(e => (
            <div key={e.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">{format(new Date(e.entry_date), "MMM d")}</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{categoryEmoji(e.category)} {categoryLabel(e.category)}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm">{e.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
