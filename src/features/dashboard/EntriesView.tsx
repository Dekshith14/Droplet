import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useMemo, useState } from "react";
import { format, startOfWeek, startOfMonth, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, categoryEmoji, categoryLabel, type CategoryValue } from "@/lib/categories";
import { calculateStreak } from "@/utils/exportPDF";
import { Trash2, Search, Flame, NotebookText, Calendar } from "lucide-react";
import { toast } from "sonner";

type Filter = "all" | "week" | "month" | CategoryValue;

export default function EntriesView() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("entries").select("*").eq("user_id", user!.id).order("entry_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const memberSince = useMemo(() => user?.created_at ? format(parseISO(user.created_at), "MMM yyyy") : "—", [user]);
  const streak = entries ? calculateStreak(entries.map(e => e.entry_date)) : 0;
  const total = entries?.length ?? 0;

  const filtered = useMemo(() => {
    if (!entries) return [];
    const now = new Date();
    return entries.filter(e => {
      if (q && !e.content.toLowerCase().includes(q.toLowerCase())) return false;
      if (filter === "week" && parseISO(e.entry_date) < startOfWeek(now, { weekStartsOn: 1 })) return false;
      if (filter === "month" && parseISO(e.entry_date) < startOfMonth(now)) return false;
      if (filter !== "all" && filter !== "week" && filter !== "month" && e.category !== filter) return false;
      return true;
    });
  }, [entries, q, filter]);

  // Group by week
  const grouped = useMemo(() => {
    const m = new Map<string, typeof filtered>();
    for (const e of filtered) {
      const key = format(startOfWeek(parseISO(e.entry_date), { weekStartsOn: 1 }), "MMM d, yyyy");
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(e);
    }
    return Array.from(m.entries());
  }, [filtered]);

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["entries"] }); toast.success("Deleted"); },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">My Entries</h1>
        <p className="mt-1 text-sm text-muted-foreground">Search and filter your work log.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={<Flame className="h-4 w-4" />} label="Streak" value={`${streak}d`} />
        <Stat icon={<NotebookText className="h-4 w-4" />} label="Entries" value={String(total)} />
        <Stat icon={<Calendar className="h-4 w-4" />} label="Since" value={memberSince} />
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search entries…" className="h-11 pl-9" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto pb-2">
        {([
          { id: "all", label: "All" },
          { id: "week", label: "This week" },
          { id: "month", label: "This month" },
          ...CATEGORIES.map(c => ({ id: c.value, label: `${c.emoji} ${c.label}` })),
        ] as { id: Filter; label: string }[]).map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium tap ${filter === f.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading && <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>}
      {!isLoading && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-3xl">🔍</p>
          <p className="mt-2 text-sm">No entries match.</p>
        </div>
      )}

      <div className="space-y-6">
        {grouped.map(([week, items]) => (
          <div key={week}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Week of {week}</p>
            <div className="space-y-2">
              {items.map(e => (
                <div key={e.id} className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full bg-muted px-2 py-0.5 font-medium">{format(parseISO(e.entry_date), "MMM d")}</span>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{categoryEmoji(e.category)} {categoryLabel(e.category)}</span>
                    </div>
                    <p className="mt-2 text-sm">{e.content}</p>
                  </div>
                  <button onClick={() => del.mutate(e.id)} aria-label="Delete" className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center gap-1.5 text-muted-foreground">{icon}<span className="text-[10px] uppercase tracking-wider">{label}</span></div>
      <p className="mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}
