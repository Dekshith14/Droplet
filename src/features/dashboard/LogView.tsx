import QuickLogForm from "./QuickLogForm";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { format } from "date-fns";
import { categoryEmoji, categoryLabel } from "@/lib/categories";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function LogView() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data, isLoading } = useQuery({
    queryKey: ["entries-today", user?.id, today],
    queryFn: async () => {
      const { data, error } = await supabase.from("entries").select("*").eq("user_id", user!.id).eq("entry_date", today).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["entries"] }); qc.invalidateQueries({ queryKey: ["entries-today"] }); toast.success("Deleted"); },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Today</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{format(new Date(), "EEEE, MMMM d")}</h1>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <QuickLogForm />
      </div>
      <div>
        <h2 className="mb-3 text-sm font-semibold">Today's entries</h2>
        {isLoading && <Skeleton className="h-20 rounded-2xl" />}
        {!isLoading && data?.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet — capture something above.</p>}
        <div className="space-y-2">
          {data?.map(e => (
            <div key={e.id} className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{categoryEmoji(e.category)} {categoryLabel(e.category)}</span>
                <p className="mt-2 text-sm">{e.content}</p>
              </div>
              <button onClick={() => del.mutate(e.id)} aria-label="Delete entry" className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
