import { useMemo, useState } from "react";
import { format, subDays, startOfWeek, addDays } from "date-fns";
import { Check, Flame, Snowflake } from "lucide-react";
import { useTheme } from "@/lib/theme";
import {
  MAX_FREEZES_PER_MONTH,
  getRemainingFreezesForMonth,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";

type Mode = "both" | "goals" | "entries";

interface ContributionGraphProps {
  entries: { entry_date?: string; created_at?: string }[];
  goalCheckins: GoalCheckinsMap;
  frozenDates?: string[];
  onToggleTodayGoal: () => void;
  onToggleFreezeDate?: (dateISO: string) => void;
  todayCheckedIn: boolean;
}

const WEEKS = 26;

const LIGHT_COLORS = ["#f5ebe0", "#fed7aa", "#fb923c", "#ea580c", "#9a3412"];
const DARK_COLORS = ["#26211d", "#7c2d12", "#c2410c", "#ea580c", "#fb923c"];

function getLevel(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

export function ContributionGraph({
  entries,
  goalCheckins,
  frozenDates = [],
  onToggleTodayGoal,
  onToggleFreezeDate,
  todayCheckedIn,
}: ContributionGraphProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [mode, setMode] = useState<Mode>("both");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const frozenSet = useMemo(() => new Set(frozenDates), [frozenDates]);
  const remainingFreezes = useMemo(
    () => getRemainingFreezesForMonth(frozenDates, todayISO.slice(0, 7)),
    [frozenDates, todayISO]
  );

  const entryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of entries) {
      const d = (e.entry_date || e.created_at || "").slice(0, 10);
      if (d) map[d] = (map[d] || 0) + 1;
    }
    return map;
  }, [entries]);

  const { columns, monthLabels, totalCount, currentStreak, bestStreak } = useMemo(() => {
    const startOfCurrentWeek = startOfWeek(today, { weekStartsOn: 1 });
    const startGrid = subDays(startOfCurrentWeek, (WEEKS - 1) * 7);

    const cols: {
      dateISO: string;
      label: string;
      goals: number;
      entries: number;
      count: number;
      isFuture: boolean;
    }[][] = [];
    const months: { colIndex: number; label: string }[] = [];
    let lastMonth = "";
    let total = 0;

    const allDays: { dateISO: string; count: number }[] = [];

    for (let w = 0; w < WEEKS; w++) {
      const col: (typeof cols)[number] = [];
      for (let d = 0; d < 7; d++) {
        const dt = addDays(startGrid, w * 7 + d);
        const dateISO = format(dt, "yyyy-MM-dd");
        const isFuture = dt > today && dateISO !== todayISO;
        const goals = goalCheckins[dateISO]?.length ?? 0;
        const ents = entryCounts[dateISO] ?? 0;
        const count =
          mode === "goals" ? goals : mode === "entries" ? ents : goals + ents;

        if (!isFuture) {
          total += count;
          allDays.push({ dateISO, count });
        }

        if (d === 0) {
          const mLabel = format(dt, "MMM");
          if (mLabel !== lastMonth) {
            months.push({ colIndex: w, label: mLabel });
            lastMonth = mLabel;
          }
        }

        col.push({
          dateISO,
          label: format(dt, "EEE, MMM d"),
          goals,
          entries: ents,
          count,
          isFuture,
        });
      }
      cols.push(col);
    }

    let best = 0;
    let running = 0;
    for (const day of allDays) {
      if (day.count > 0 || frozenSet.has(day.dateISO)) {
        running++;
        if (running > best) best = running;
      } else {
        running = 0;
      }
    }

    let current = 0;
    for (let i = allDays.length - 1; i >= 0; i--) {
      if (allDays[i].count > 0 || frozenSet.has(allDays[i].dateISO)) {
        current++;
      } else if (i === allDays.length - 1) {
        continue;
      } else {
        break;
      }
    }

    return {
      columns: cols,
      monthLabels: months,
      totalCount: total,
      currentStreak: current,
      bestStreak: best,
    };
  }, [today, todayISO, goalCheckins, entryCounts, mode, frozenSet]);

  const palette = isDark ? DARK_COLORS : LIGHT_COLORS;

  const selectedInfo = useMemo(() => {
    const targetISO = selectedDay ?? todayISO;
    const goals = goalCheckins[targetISO]?.length ?? 0;
    const ents = entryCounts[targetISO] ?? 0;
    const isFrozen = frozenSet.has(targetISO);
    const dt = new Date(`${targetISO}T12:00:00`);
    return {
      dateISO: targetISO,
      label: Number.isNaN(dt.getTime()) ? targetISO : format(dt, "EEE, MMM d"),
      goals,
      ents,
      isFrozen,
    };
  }, [selectedDay, todayISO, goalCheckins, entryCounts, frozenSet]);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-bold">Consistency</h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {totalCount}{" "}
            {mode === "goals"
              ? "goal check-ins"
              : mode === "entries"
              ? "entries"
              : "activities"}{" "}
            in the last {WEEKS} weeks
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleTodayGoal}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            todayCheckedIn
              ? "border-primary bg-primary text-primary-foreground"
              : "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
          }`}
        >
          <Check className="h-3.5 w-3.5" />
          {todayCheckedIn ? "Goal done today" : "Check in goal today"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
          {(["both", "goals", "entries"] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md px-2.5 py-1 text-xs capitalize transition-colors ${
                  active
                    ? "bg-card font-semibold text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums">
            <Flame className="h-3.5 w-3.5 text-primary" />
            {currentStreak}d streak
          </span>
          <span className="text-muted-foreground tabular-nums">
            Best {bestStreak}d
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1.5">
          <div className="flex pl-7">
            {columns.map((_, wIdx) => {
              const found = monthLabels.find((m) => m.colIndex === wIdx);
              return (
                <div key={wIdx} className="w-[15px] shrink-0 text-[10px] text-muted-foreground">
                  {found ? found.label : ""}
                </div>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            <div className="flex flex-col justify-between py-0.5 pr-1 text-[10px] text-muted-foreground">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>

            <div className="flex gap-[3px]">
              {columns.map((col, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {col.map((cell) => {
                    const level = cell.isFuture ? 0 : getLevel(cell.count);
                    const isFrozen = !cell.isFuture && frozenSet.has(cell.dateISO);
                    const isSelected = selectedDay === cell.dateISO;
                    return (
                      <button
                        key={cell.dateISO}
                        type="button"
                        disabled={cell.isFuture}
                        title={`${cell.label}: ${cell.goals} goals, ${cell.entries} entries${isFrozen ? " (Frozen)" : ""}`}
                        onClick={() => setSelectedDay(cell.dateISO)}
                        style={{
                          backgroundColor: cell.isFuture
                            ? "transparent"
                            : isFrozen && level === 0
                            ? isDark
                              ? "#172554"
                              : "#dbeafe"
                            : palette[level],
                        }}
                        className={`h-3 w-3 rounded-[3px] transition-opacity ${
                          cell.isFuture ? "opacity-0 pointer-events-none" : "hover:opacity-80"
                        } ${isFrozen ? "ring-1 ring-sky-400" : ""} ${
                          isSelected ? "ring-2 ring-foreground ring-offset-1 ring-offset-card" : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tabular-nums">
            {selectedInfo.label}: {selectedInfo.goals} goal{selectedInfo.goals === 1 ? "" : "s"},{" "}
            {selectedInfo.ents} {selectedInfo.ents === 1 ? "entry" : "entries"}
            {selectedInfo.isFrozen ? " · Frozen" : ""}
          </span>
          {onToggleFreezeDate && (
            <button
              type="button"
              onClick={() => onToggleFreezeDate(selectedInfo.dateISO)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                selectedInfo.isFrozen
                  ? "border-sky-400/60 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                  : "border-border bg-muted/50 text-foreground hover:bg-muted"
              }`}
            >
              <Snowflake className="h-3 w-3" />
              {selectedInfo.isFrozen
                ? "Unfreeze"
                : `Freeze (${remainingFreezes}/${MAX_FREEZES_PER_MONTH})`}
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[11px]">Less</span>
          {palette.map((c, idx) => (
            <span
              key={idx}
              className="inline-block h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: c }}
            />
          ))}
          <span className="text-[11px]">More</span>
        </div>
      </div>
    </section>
  );
}
