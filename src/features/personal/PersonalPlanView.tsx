import { useMemo, useState } from "react";
import { Calendar, Check, ChevronLeft, ChevronRight, Download, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  addDaysISO,
  buildIcsExport,
  formatDayLabel,
  formatTimeMinutes,
  getBacklogItems,
  getItemsForDate,
  isItemDoneOn,
  isItemScheduledOn,
  parseISODate,
  todayISO,
  toggleItemDoneOn,
  uid,
  type PersonalPlannerState,
  type RepeatRule,
} from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
}

export function PersonalPlanView({ state, update, selectedDate, onSelectDate }: Props) {
  const today = todayISO();
  const [mode, setMode] = useState<"week" | "month" | "later">("week");
  const [monthCursor, setMonthCursor] = useState(() => {
    const dt = parseISODate(selectedDate);
    return { year: dt.getFullYear(), month: dt.getMonth() };
  });

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(selectedDate);
  const [timeStr, setTimeStr] = useState("");
  const [durStr, setDurStr] = useState("");
  const [repeat, setRepeat] = useState<"" | "day" | "week" | "month">("");
  const [isLater, setIsLater] = useState(false);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(today, i)),
    [today]
  );

  const backlog = useMemo(() => getBacklogItems(state.items), [state.items]);

  const monthCells = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const cells: (string | null)[] = Array(startDow).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(monthCursor.month + 1).padStart(2, "0");
      const day = String(d).padStart(2, "0");
      cells.push(`${monthCursor.year}-${m}-${day}`);
    }
    return cells;
  }, [monthCursor]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    let timeMins: number | null = null;
    if (timeStr) {
      const [h, m] = timeStr.split(":").map(Number);
      if (Number.isFinite(h) && Number.isFinite(m)) timeMins = h * 60 + m;
    }
    const dur = durStr ? Math.max(5, Math.min(1440, Number(durStr))) : null;
    const repeatRule: RepeatRule | null = !isLater && repeat ? { freq: repeat } : null;

    update((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: uid(),
          title: title.trim(),
          date: isLater ? null : date || today,
          time: isLater ? null : timeMins,
          dur: isLater ? null : dur,
          repeat: repeatRule,
          done: false,
        },
      ],
    }));
    setTitle("");
    setTimeStr("");
    setDurStr("");
    setRepeat("");
    toast.success(isLater ? "Added to Later backlog" : "Task scheduled");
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
    toast.success("Calendar (.ics) downloaded");
  }

  const monthLabel = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString(
    undefined,
    { month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-border bg-muted/60 p-1">
          {(["week", "month", "later"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-xl px-4 py-1.5 text-xs font-medium capitalize transition-colors tap ${
                mode === m
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m}
              {m === "later" && backlog.length > 0 ? ` (${backlog.length})` : ""}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportIcs}
          className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 tap"
        >
          <Download className="h-3.5 w-3.5" />
          Export .ics
        </button>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAdd} className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Schedule a task or block…"
            className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 tap"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
            <input
              type="checkbox"
              checked={isLater}
              onChange={(e) => setIsLater(e.target.checked)}
              className="accent-primary"
            />
            <span>Later</span>
          </label>
          {!isLater && (
            <>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5"
              />
              <input
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5"
              />
              <input
                type="number"
                min={5}
                max={480}
                value={durStr}
                onChange={(e) => setDurStr(e.target.value)}
                placeholder="Min"
                className="w-20 rounded-lg border border-border bg-background px-2.5 py-1.5"
              />
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as any)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5"
              >
                <option value="">No repeat</option>
                <option value="day">Every day</option>
                <option value="week">Weekly</option>
                <option value="month">Monthly</option>
              </select>
            </>
          )}
        </div>
      </form>

      {/* Week View */}
      {mode === "week" && (
        <div className="space-y-3">
          {weekDays.map((iso) => {
            const list = getItemsForDate(state.items, iso);
            return (
              <div key={iso} className="glass-card rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onSelectDate(iso)}
                    className="font-serif text-base font-semibold text-foreground hover:text-primary"
                  >
                    {formatDayLabel(iso)}
                  </button>
                  <span className="text-[11px] text-muted-foreground">
                    {list.length} {list.length === 1 ? "task" : "tasks"}
                  </span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No tasks scheduled</p>
                ) : (
                  <div className="space-y-1.5">
                    {list.map((it) => {
                      const done = isItemDoneOn(it, iso);
                      return (
                        <div key={it.id} className="flex items-center gap-2.5 text-sm">
                          <button
                            type="button"
                            onClick={() =>
                              update((prev) => ({
                                ...prev,
                                items: prev.items.map((x) =>
                                  x.id === it.id ? toggleItemDoneOn(x, iso) : x
                                ),
                              }))
                            }
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              done
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border"
                            }`}
                          >
                            {done && <Check className="h-2.5 w-2.5" />}
                          </button>
                          <span
                            className={`flex-1 truncate ${
                              done ? "line-through text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {it.title}
                          </span>
                          {it.time !== null && (
                            <span className="text-[11px] text-muted-foreground tabular-nums">
                              {formatTimeMinutes(it.time)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Month View */}
      {mode === "month" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((c) =>
                    c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
                  )
                }
                className="rounded-lg p-1.5 hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-serif text-lg font-semibold text-foreground">{monthLabel}</span>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((c) =>
                    c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
                  )
                }
                className="rounded-lg p-1.5 hover:bg-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((iso, idx) => {
                if (!iso) return <div key={`e-${idx}`} />;
                const count = state.items.filter((it) => isItemScheduledOn(it, iso)).length;
                const active = iso === selectedDate;
                const isToday = iso === today;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => onSelectDate(iso)}
                    className={`flex h-11 flex-col items-center justify-center rounded-xl text-xs transition-colors tap ${
                      active
                        ? "bg-primary font-semibold text-primary-foreground"
                        : isToday
                        ? "border border-primary/50 bg-primary/10 font-semibold text-foreground"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <span>{Number(iso.slice(8))}</span>
                    <span
                      className={`mt-0.5 h-1 w-1 rounded-full ${
                        count > 0 ? (active ? "bg-primary-foreground" : "bg-primary") : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <h3 className="mb-2 flex items-center gap-2 font-serif text-base font-semibold">
              <Calendar className="h-4 w-4 text-primary" />
              {formatDayLabel(selectedDate)}
            </h3>
            {getItemsForDate(state.items, selectedDate).length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing scheduled for this day.</p>
            ) : (
              <div className="space-y-2">
                {getItemsForDate(state.items, selectedDate).map((it) => (
                  <div key={it.id} className="flex items-center justify-between text-sm">
                    <span className={isItemDoneOn(it, selectedDate) ? "line-through text-muted-foreground" : ""}>
                      {it.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {it.time !== null ? formatTimeMinutes(it.time) : "Anytime"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Later / Backlog View */}
      {mode === "later" && (
        <div className="space-y-2.5">
          {backlog.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-sm font-medium text-foreground">Backlog is clear</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tick &ldquo;Later&rdquo; above or say &ldquo;read Dune later&rdquo; in Today.
              </p>
            </div>
          ) : (
            backlog.map((it) => (
              <div
                key={it.id}
                className="glass-card flex items-center justify-between gap-3 rounded-2xl p-3.5"
              >
                <span className="flex-1 truncate text-sm font-medium text-foreground">{it.title}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      update((prev) => ({
                        ...prev,
                        items: prev.items.map((x) => (x.id === it.id ? { ...x, date: today } : x)),
                      }))
                    }
                    className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update((prev) => ({
                        ...prev,
                        items: prev.items.filter((x) => x.id !== it.id),
                      }))
                    }
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
