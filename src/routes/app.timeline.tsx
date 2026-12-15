import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar, ChevronRight, Mic, FileText, Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import { loadEntryMeta } from "@/lib/dropletMeta";

export const Route = createFileRoute("/app/timeline")({
  component: TimelinePage,
  head: () => ({ meta: [{ title: "Timeline — Droplet" }] }),
});

interface Entry {
  id: string;
  content: string;
  category: string;
  entry_date: string;
}

function TimelinePage() {
  const { user } = useAuth();
  const [range, setRange] = useState<{ from?: Date; to?: Date }>({});
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Entry[];
    },
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    if (!entries) return [];
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      const d = parseISO(e.entry_date);
      if (range.from && d < range.from) return false;
      if (range.to && d > range.to) return false;
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (q && !e.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, range, search, categoryFilter]);

  const grouped = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of filtered) {
      if (!m.has(e.entry_date)) m.set(e.entry_date, []);
      m.get(e.entry_date)!.push(e);
    }
    return Array.from(m.entries());
  }, [filtered]);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const hasRange = !!(range.from || range.to);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">Timeline</h1>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={`rounded-full ${hasRange ? "border-primary text-primary" : ""}`}>
              <Calendar className="mr-1.5 h-4 w-4" />
              {range.from
                ? `${format(range.from, "MMM d")}${range.to ? ` – ${format(range.to, "MMM d")}` : ""}`
                : "Filter dates"}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <CalendarUI mode="range" selected={range as any} onSelect={(r: any) => setRange(r ?? {})} />
            {hasRange && (
              <div className="border-t p-2">
                <Button variant="ghost" size="sm" className="w-full" onClick={() => setRange({})}>Clear</Button>
              </div>
            )}
          </PopoverContent>
        </Popover>
      </div>

      {/* Search + category filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entries…"
            className="rounded-full pl-9 pr-9"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              categoryFilter === "all" ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategoryFilter(c.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                categoryFilter === c.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      )}

      {!isLoading && grouped.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-sm font-medium">No entries match your filters</p>
          <p className="mt-1 text-xs text-muted-foreground">Try clearing filters or log a new win from Home.</p>
          {(hasRange || search || categoryFilter !== "all") && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-full"
              onClick={() => { setRange({}); setSearch(""); setCategoryFilter("all"); }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}

      <div className="space-y-4">
        {grouped.map(([date, items]) => {
          const isToday = date === todayStr;
          return (
            <div key={date} className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-5 py-3">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {format(parseISO(date), "EEEE, MMM d")}
                  </p>
                  {isToday && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      Today
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? "entry" : "entries"}
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {items.slice(0, 3).map((e) => {
                  const meta = loadEntryMeta(e.id);
                  const isVoice = meta.source === "voice";
                  return (
                    <Link
                      key={e.id}
                      to="/app/entry/$id"
                      params={{ id: e.id }}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        {isVoice ? <Mic className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{e.content}</p>
                        <p className="text-xs text-muted-foreground">{categoryLabel(e.category)}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  );
                })}
                {items.length > 3 && (
                  <Link
                    to="/app/entry/$id"
                    params={{ id: items[3].id }}
                    className="block px-5 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                  >
                    +{items.length - 3} more
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
