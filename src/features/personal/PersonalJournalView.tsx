import { useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  RefreshCw,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  addDaysISO,
  buildIcsExport,
  formatDayLabel,
  formatShortDate,
  JOURNAL_PROMPTS,
  MOOD_OPTIONS,
  normalizePersonalState,
  todayISO,
  type JournalMood,
  type PersonalPlannerState,
  type SyncStatus,
} from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  syncStatus: SyncStatus;
  onSyncNow: () => void;
}

export function PersonalJournalView({ state, update, syncStatus, onSyncNow }: Props) {
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const entry = state.journal[date] ?? { text: "", mood: undefined, updatedAt: "" };

  function setText(text: string) {
    update((prev) => ({
      ...prev,
      journal: {
        ...prev.journal,
        [date]: {
          ...(prev.journal[date] ?? {}),
          text,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }

  function setMood(mood: JournalMood) {
    update((prev) => ({
      ...prev,
      journal: {
        ...prev.journal,
        [date]: {
          text: prev.journal[date]?.text ?? "",
          mood,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }

  const pastEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.entries(state.journal)
      .filter(([, val]) => val?.text?.trim())
      .filter(([iso, val]) => !q || val.text.toLowerCase().includes(q) || iso.includes(q))
      .sort(([a], [b]) => b.localeCompare(a));
  }, [state.journal, search]);

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `droplet-personal-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup JSON exported");
  }

  function exportIcs() {
    const ics = buildIcsExport(state.items);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `droplet-personal-plan-${today}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Calendar (.ics) exported");
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = normalizePersonalState(JSON.parse(String(reader.result)));
        update(() => parsed);
        toast.success("Backup restored");
      } catch {
        toast.error("Invalid backup JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const statusMeta =
    syncStatus === "synced"
      ? { icon: Cloud, label: "Synced to cloud", cls: "text-primary" }
      : syncStatus === "syncing"
      ? { icon: RefreshCw, label: "Syncing…", cls: "text-primary" }
      : syncStatus === "local-only"
      ? { icon: CloudOff, label: "Saved locally on device", cls: "text-muted-foreground" }
      : { icon: CloudOff, label: "Offline cache", cls: "text-muted-foreground" };
  const StatusIcon = statusMeta.icon;

  return (
    <div className="space-y-6">
      <section className="glass-elevated space-y-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDate((d) => addDaysISO(d, -1))}
            className="rounded-xl p-2 hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <p className="font-serif text-lg font-semibold text-foreground">{formatDayLabel(date)}</p>
            <p className="text-[11px] text-muted-foreground">{date}</p>
          </div>
          <button
            type="button"
            onClick={() => setDate((d) => addDaysISO(d, 1))}
            className="rounded-xl p-2 hover:bg-muted"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {MOOD_OPTIONS.map((m) => {
            const active = entry.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all tap ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {JOURNAL_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setText(entry.text ? `${entry.text}\n\n${p}\n` : `${p}\n`)}
              className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              + {p}
            </button>
          ))}
        </div>

        <textarea
          value={entry.text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          placeholder="Write freely about your day — auto-saved as you type."
          className="w-full resize-y rounded-2xl border border-border bg-background/80 p-4 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
        />
      </section>

      <section className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal entries…"
            className="flex-1 bg-transparent text-xs focus:outline-none"
          />
        </div>
        {pastEntries.length === 0 ? (
          <p className="py-3 text-center text-xs text-muted-foreground">
            No matching journal entries yet.
          </p>
        ) : (
          <div className="space-y-2">
            {pastEntries.slice(0, 8).map(([iso, val]) => (
              <button
                key={iso}
                type="button"
                onClick={() => setDate(iso)}
                className="w-full rounded-xl border border-border/60 bg-background/70 p-3 text-left transition-colors hover:border-primary/40"
              >
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">{formatShortDate(iso)}</span>
                  {val.mood && <span className="capitalize">{val.mood}</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{val.text}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.cls}`}>
            <StatusIcon className="h-3.5 w-3.5" />
            <span>{statusMeta.label}</span>
          </div>
          <button
            type="button"
            onClick={onSyncNow}
            className="text-xs font-medium text-primary hover:underline"
          >
            Sync now
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted tap"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted tap"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </button>
          <button
            type="button"
            onClick={exportIcs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted tap"
          >
            <Download className="h-3.5 w-3.5" /> Export .ics
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
      </section>
    </div>
  );
}
