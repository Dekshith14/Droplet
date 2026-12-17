import React, { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { format, subDays, startOfWeek, addDays } from "date-fns";
import { Check, Flame, Snowflake } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { CARD_SHADOW } from "@/components/ui";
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

const WEEKS = 20;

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
  const { isDark } = useTheme();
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

    const cols: { dateISO: string; label: string; goals: number; entries: number; count: number; isFuture: boolean }[][] = [];
    const months: { colIndex: number; label: string }[] = [];
    let lastMonth = "";
    let total = 0;

    const allDays: { dateISO: string; count: number }[] = [];

    for (let w = 0; w < WEEKS; w++) {
      const col: typeof cols[number] = [];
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

    // Calculate streaks (frozen days bridge streaks without breaking them)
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
        // Allow today to be unchecked without breaking yesterday's streak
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
    <View
      style={CARD_SHADOW}
      className="gap-3.5 rounded-2xl border border-border bg-card p-4"
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1">
          <Text className="text-[15px] font-semibold text-foreground">
            Consistency
          </Text>
          <Text className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
            {totalCount} {mode === "goals" ? "goal check-ins" : mode === "entries" ? "entries" : "activities"} in {WEEKS} weeks
          </Text>
        </View>
        <Pressable
          onPress={onToggleTodayGoal}
          className={`flex-row items-center gap-1.5 rounded-xl border px-3 py-1.5 ${
            todayCheckedIn
              ? "border-primary bg-primary"
              : "border-primary-border bg-primary-soft"
          }`}
        >
          <Check size={13} color={todayCheckedIn ? "#ffffff" : "#ea580c"} strokeWidth={2.5} />
          <Text
            className={`text-[12px] font-semibold ${
              todayCheckedIn ? "text-white" : "text-primary"
            }`}
          >
            {todayCheckedIn ? "Goal done" : "Check in goal"}
          </Text>
        </Pressable>
      </View>

      {/* Mode Switcher & Streaks */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row rounded-lg border border-border bg-muted/60 p-0.5">
          {(["both", "goals", "entries"] as const).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                className={`rounded-md px-2.5 py-1 ${active ? "bg-card" : ""}`}
              >
                <Text
                  className={`text-[11px] capitalize ${
                    active ? "font-semibold text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1">
            <Flame size={12} color="#ea580c" />
            <Text className="text-[11px] font-medium text-foreground tabular-nums">
              {currentStreak}d streak
            </Text>
          </View>
          <Text className="text-[11px] text-muted-foreground tabular-nums">
            Best {bestStreak}d
          </Text>
        </View>
      </View>

      {/* Contribution Grid */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="gap-1.5">
          {/* Month labels */}
          <View className="flex-row pl-7">
            {columns.map((_, wIdx) => {
              const found = monthLabels.find((m) => m.colIndex === wIdx);
              return (
                <View key={wIdx} style={{ width: 15 }}>
                  {found ? (
                    <Text className="text-[10px] text-muted-foreground" numberOfLines={1}>
                      {found.label}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View className="flex-row gap-1.5">
            {/* Day of week labels */}
            <View className="justify-between py-0.5 pr-1">
              <Text className="text-[9px] text-muted-foreground">Mon</Text>
              <Text className="text-[9px] text-muted-foreground">Wed</Text>
              <Text className="text-[9px] text-muted-foreground">Fri</Text>
            </View>

            {/* Columns */}
            <View className="flex-row gap-[3px]">
              {columns.map((col, wIdx) => (
                <View key={wIdx} className="gap-[3px]">
                  {col.map((cell) => {
                    const level = cell.isFuture ? 0 : getLevel(cell.count);
                    const isFrozen = !cell.isFuture && frozenSet.has(cell.dateISO);
                    const isSelected = selectedDay === cell.dateISO;
                    return (
                      <Pressable
                        key={cell.dateISO}
                        onPress={() => !cell.isFuture && setSelectedDay(cell.dateISO)}
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          backgroundColor: cell.isFuture
                            ? "transparent"
                            : isFrozen && level === 0
                            ? isDark
                              ? "#172554"
                              : "#dbeafe"
                            : palette[level],
                          borderWidth: isSelected ? 1.5 : isFrozen ? 1 : 0,
                          borderColor: isSelected
                            ? isDark
                              ? "#fafaf9"
                              : "#1c1917"
                            : "#38bdf8",
                          opacity: cell.isFuture ? 0 : 1,
                        }}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer legend & selected day info */}
      <View className="gap-2 border-t border-border/60 pt-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-[11px] text-muted-foreground tabular-nums">
            {selectedInfo.label}: {selectedInfo.goals} goal{selectedInfo.goals === 1 ? "" : "s"}, {selectedInfo.ents} {selectedInfo.ents === 1 ? "entry" : "entries"}
            {selectedInfo.isFrozen ? " · Frozen" : ""}
          </Text>
          {onToggleFreezeDate && (
            <Pressable
              onPress={() => onToggleFreezeDate(selectedInfo.dateISO)}
              className={`flex-row items-center gap-1 rounded-lg border px-2 py-1 ${
                selectedInfo.isFrozen
                  ? "border-sky-400/60 bg-sky-500/10"
                  : "border-border bg-muted/60"
              }`}
            >
              <Snowflake size={11} color={selectedInfo.isFrozen ? "#0284c7" : "#78716c"} />
              <Text
                className={`text-[11px] font-medium tabular-nums ${
                  selectedInfo.isFrozen ? "text-sky-600" : "text-foreground"
                }`}
              >
                {selectedInfo.isFrozen
                  ? "Unfreeze"
                  : `Freeze (${remainingFreezes}/${MAX_FREEZES_PER_MONTH})`}
              </Text>
            </Pressable>
          )}
        </View>
        <View className="flex-row items-center justify-end gap-1">
          <Text className="text-[10px] text-muted-foreground">Less</Text>
          {palette.map((c, idx) => (
            <View
              key={idx}
              style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: c }}
            />
          ))}
          <Text className="text-[10px] text-muted-foreground">More</Text>
        </View>
      </View>
    </View>
  );
}
