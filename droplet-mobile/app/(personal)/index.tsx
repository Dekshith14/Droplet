import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Platform,
  NativeModules,
  AppState,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { format, subDays } from "date-fns";
import Toast from "react-native-toast-message";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react-native";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { AnatomyBody } from "@/components/personal/AnatomyBody";
import { FocusRingCard } from "@/components/personal/FocusRing";
import { WaterGlass } from "@/components/personal/WaterGlass";
import { mapMuscleNameToIds, type MuscleId } from "@/lib/bodyAnatomy";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import {
  AmbientHeroGlow,
  getGlassElevatedStyle,
  getGlassPanelStyle,
  useTabScrollPadding,
} from "@/components/ui";
import { ContributionGraph } from "@/components/ContributionGraph";
import {
  calculateGoalStreak,
  getGoalCheckins,
  getGoalFreezes,
  hydrateGoalMetaFromUser,
  toggleGoalCheckin,
  toggleGoalFreeze,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";
import { syncNativeDoneDatesToCheckins } from "@/lib/offlineCache";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import {
  addDaysISO,
  applyParsedActions,
  defaultTodayLayout,
  formatDayLabel,
  formatShortDate,
  formatTimeMinutes,
  formatWater,
  getItemsForDate,
  getOverdueItems,
  getTodayPersonalSummary,
  isHabitDueOn,
  isItemDoneOn,
  isItemScheduledOn,
  moveLayoutItem,
  parseISODate,
  parseSmartInput,
  SECTION_LABELS,
  todayISO,
  toggleItemDoneOn,
  toggleLayoutFlag,
  uid,
  WIDGET_LABELS,
  type PersonalSectionId,
  type PersonalWidgetId,
  type TodayLayoutConfig,
} from "@/lib/personalPlanner";

export default function PersonalTodayScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = useTabScrollPadding();
  const { state, update } = usePersonalPlanner();

  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [smartText, setSmartText] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const [pourSignal, setPourSignal] = useState(0);
  const [celebrateSignal, setCelebrateSignal] = useState(0);
  const [customizing, setCustomizing] = useState(false);

  // Daily Goal Consistency & Streak state (moved from Professional)
  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>({});
  const [frozenDates, setFrozenDates] = useState<string[]>([]);
  const streak = useMemo(
    () => calculateGoalStreak(goalCheckins, frozenDates),
    [goalCheckins, frozenDates]
  );

  useEffect(() => {
    const syncCheckins = async () => {
      await syncNativeDoneDatesToCheckins().catch(() => false);
      const { checkins, freezes } = await hydrateGoalMetaFromUser(user?.user_metadata);
      setGoalCheckins(checkins);
      setFrozenDates(freezes);
    };
    syncCheckins();
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") syncCheckins().catch(() => {});
    });
    return () => sub.remove();
  }, [user?.id, user?.user_metadata]);

  useEffect(() => {
    if (Platform.OS !== "android" || !NativeModules.DropletWidget) return;
    const now = new Date();
    const levels: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = format(subDays(now, i), "yyyy-MM-dd");
      const gCount = goalCheckins[iso]?.length ?? 0;
      levels.push(gCount <= 0 ? 0 : gCount === 1 ? 2 : gCount === 2 ? 3 : 4);
    }
    const todayDone = (goalCheckins[today]?.length ?? 0) > 0;
    NativeModules.DropletWidget.updateWidget(streak, todayDone, levels.join(","));
  }, [goalCheckins, streak, today]);

  async function handleToggleTodayGoal() {
    const updated = await toggleGoalCheckin(today);
    setGoalCheckins(updated);
    const done = (updated[today]?.length ?? 0) > 0;
    Toast.show({
      type: "success",
      text1: done ? "Daily goal checked in" : "Goal check-in removed",
    });
  }

  async function handleToggleFreezeDate(dateISO: string) {
    const res = await toggleGoalFreeze(dateISO);
    if (res.limitReached) {
      Toast.show({
        type: "error",
        text1: "Monthly freeze limit reached",
        text2: "You get 5 grace days per month.",
      });
      return;
    }
    setFrozenDates(res.dates);
    Toast.show({
      type: "success",
      text1: res.added ? `Streak freeze applied (${dateISO})` : `Freeze removed (${dateISO})`,
    });
  }

  const parsed = useMemo(
    () => (smartText.trim() ? parseSmartInput(smartText, selectedDate, state.profile.waterGlassMl) : []),
    [smartText, selectedDate, state.profile.waterGlassMl]
  );

  const summary = useMemo(() => getTodayPersonalSummary(state, today), [state, today]);
  const dayItems = useMemo(() => getItemsForDate(state.items, selectedDate), [state.items, selectedDate]);
  const overdueItems = useMemo(() => getOverdueItems(state.items, today), [state.items, today]);

  const todayHabits = useMemo(
    () => state.habits.filter((h) => isHabitDueOn(h, today)),
    [state.habits, today]
  );

  const todayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === today),
    [state.workouts, today]
  );

  const todayMuscles = useMemo(() => {
    const set = new Set<MuscleId>();
    for (const w of todayWorkouts) {
      for (const mg of w.muscleGroups) {
        for (const id of mapMuscleNameToIds(mg)) set.add(id);
      }
    }
    return Array.from(set);
  }, [todayWorkouts]);

  const ribbonDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const iso = addDaysISO(today, weekOffset * 7 + i);
        const dt = parseISODate(iso);
        const count = state.items.filter((it) => isItemScheduledOn(it, iso) && !isItemDoneOn(it, iso)).length;
        return {
          iso,
          dow: dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
          dom: dt.getDate(),
          count,
        };
      }),
    [state.items, today, weekOffset]
  );

  const ribbonMonthLabel = useMemo(() => {
    const first = parseISODate(ribbonDays[0].iso);
    const last = parseISODate(ribbonDays[6].iso);
    const m1 = first.toLocaleDateString(undefined, { month: "short" });
    const m2 = last.toLocaleDateString(undefined, { month: "short" });
    return m1 === m2
      ? first.toLocaleDateString(undefined, { month: "long", year: "numeric" })
      : `${m1} - ${m2} ${last.getFullYear()}`;
  }, [ribbonDays]);

  const handle =
    state.profile.name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";

  function handleSmartAdd() {
    if (!smartText.trim() || parsed.length === 0) return;
    const hasWater = parsed.some((p) => p.kind === "water");
    let msg = "";
    update((prev) => {
      const res = applyParsedActions(prev, parsed, selectedDate);
      msg = res.summary;
      return res.next;
    });
    if (hasWater) setPourSignal((s) => s + 1);
    setSmartText("");
    Toast.show({ type: "success", text1: msg });
  }

  function addWaterMl(ml: number) {
    if (ml <= 0) return;
    const before = summary.waterMl;
    update((prev) => ({
      ...prev,
      water: {
        ...prev.water,
        [today]: [...(prev.water[today] ?? []), { id: uid(), ml, at: new Date().toISOString() }],
      },
    }));
    setPourSignal((s) => s + 1);
    if (before < summary.waterTargetMl && before + ml >= summary.waterTargetMl) {
      setCelebrateSignal((s) => s + 1);
    }
    Toast.show({ type: "success", text1: `+${formatWater(ml, state.profile.unit)} water` });
  }

  function undoWater() {
    if ((state.water[today] ?? []).length === 0) return;
    update((prev) => ({
      ...prev,
      water: {
        ...prev.water,
        [today]: (prev.water[today] ?? []).slice(0, -1),
      },
    }));
  }

  function toggleHabitToday(habitId: string) {
    update((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const log = { ...(h.log ?? {}) };
        if (log[today]) delete log[today];
        else log[today] = 1;
        return { ...h, log };
      }),
    }));
  }

  function moveAllOverdue() {
    const ids = new Set(overdueItems.map((it) => it.id));
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) => (ids.has(it.id) ? { ...it, date: today } : it)),
    }));
    Toast.show({ type: "success", text1: `Moved ${ids.size} items to today` });
  }

  const waterPct = Math.min(
    100,
    Math.round((summary.waterMl / Math.max(250, summary.waterTargetMl)) * 100)
  );
  const accent = isDark ? "#f97316" : "#ea580c";

  const layout = state.profile.todayLayout ?? defaultTodayLayout();
  const visibleWidgets = layout.widgetOrder.filter((id) => !layout.hiddenWidgets.includes(id));
  const visibleSections = layout.sectionOrder.filter((id) => !layout.hiddenSections.includes(id));

  function updateLayout(fn: (cur: TodayLayoutConfig) => TodayLayoutConfig) {
    update((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        todayLayout: fn(prev.profile.todayLayout ?? defaultTodayLayout()),
      },
    }));
  }

  const widgetRows: PersonalWidgetId[][] = [];
  for (const wid of visibleWidgets) {
    const isHalf = layout.halfMobileWidgets.includes(wid);
    const last = widgetRows[widgetRows.length - 1];
    if (isHalf && last && last.length === 1 && layout.halfMobileWidgets.includes(last[0])) {
      last.push(wid);
    } else {
      widgetRows.push([wid]);
    }
  }

  function renderWidgetControls(wid: PersonalWidgetId) {
    if (!customizing) return null;
    const idx = visibleWidgets.indexOf(wid);
    const isHalf = layout.halfMobileWidgets.includes(wid);
    return (
      <View
        style={{
          backgroundColor: isDark ? "rgba(28,25,23,0.9)" : "rgba(255,253,249,0.94)",
          borderColor: "rgba(234,88,12,0.28)",
          borderWidth: 1,
        }}
        className="mb-1.5 flex-row items-center justify-between rounded-xl px-2 py-1"
      >
        <Text className="text-[10px] font-semibold text-primary" numberOfLines={1}>
          {WIDGET_LABELS[wid]}
        </Text>
        <View className="flex-row items-center gap-1">
          <Pressable
            disabled={idx <= 0}
            onPress={() =>
              updateLayout((cur) => ({
                ...cur,
                widgetOrder: moveLayoutItem(cur.widgetOrder, wid, -1),
              }))
            }
            style={{ opacity: idx <= 0 ? 0.3 : 1 }}
            className="h-5 w-5 items-center justify-center rounded border border-border"
          >
            <ChevronLeft size={11} color={isDark ? "#fafaf9" : "#1c1917"} />
          </Pressable>
          <Pressable
            disabled={idx >= visibleWidgets.length - 1}
            onPress={() =>
              updateLayout((cur) => ({
                ...cur,
                widgetOrder: moveLayoutItem(cur.widgetOrder, wid, 1),
              }))
            }
            style={{ opacity: idx >= visibleWidgets.length - 1 ? 0.3 : 1 }}
            className="h-5 w-5 items-center justify-center rounded border border-border"
          >
            <ChevronRight size={11} color={isDark ? "#fafaf9" : "#1c1917"} />
          </Pressable>
          <Pressable
            onPress={() =>
              updateLayout((cur) => ({
                ...cur,
                halfMobileWidgets: toggleLayoutFlag(cur.halfMobileWidgets, wid),
              }))
            }
            className="h-5 flex-row items-center gap-0.5 rounded border border-border px-1"
          >
            {isHalf ? (
              <Maximize2 size={9} color={isDark ? "#fafaf9" : "#1c1917"} />
            ) : (
              <Minimize2 size={9} color={isDark ? "#fafaf9" : "#1c1917"} />
            )}
            <Text className="text-[9px] font-medium text-foreground">
              {isHalf ? "Full" : "Half"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              updateLayout((cur) => ({
                ...cur,
                hiddenWidgets: [...cur.hiddenWidgets, wid],
              }))
            }
            className="h-5 w-5 items-center justify-center rounded border border-border"
          >
            <EyeOff size={10} color="#ef4444" />
          </Pressable>
        </View>
      </View>
    );
  }

  function renderWidgetCard(wid: PersonalWidgetId) {
    const isHalf = layout.halfMobileWidgets.includes(wid);

    switch (wid) {
      case "workout":
        return (
          <View key={wid} className="flex-1">
            {renderWidgetControls("workout")}
            {isHalf ? (
              <View style={getGlassPanelStyle(isDark)} className="flex-1 items-center justify-between rounded-3xl p-3.5">
                <Pressable
                  onPress={() => router.push("/(personal)/wellness?tab=workouts" as any)}
                  className="active:scale-95"
                >
                  <AnatomyBody activeMuscles={todayMuscles} height={114} />
                </Pressable>
                <Text className="mt-1 text-[13px] font-serif font-semibold text-foreground" numberOfLines={1}>
                  {todayWorkouts.length > 0 ? todayWorkouts[0].title : "Workout"}
                </Text>
                <Pressable
                  onPress={() => router.push("/(personal)/wellness?tab=workouts" as any)}
                  style={{ backgroundColor: accent }}
                  className="mt-1.5 rounded-xl px-3 py-1.5 active:opacity-80"
                >
                  <Text className="text-[11px] font-semibold text-white">
                    {todayWorkouts.length > 0 ? "Log more" : "Plan it"}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={getGlassPanelStyle(isDark)} className="flex-row items-center gap-3 rounded-3xl p-4">
                <Pressable
                  onPress={() => router.push("/(personal)/wellness?tab=workouts" as any)}
                  className="active:scale-95"
                >
                  <AnatomyBody activeMuscles={todayMuscles} height={148} />
                </Pressable>
                <View className="flex-1 gap-1.5">
                  <Text className="text-[11px] font-semibold text-muted-foreground">Workout</Text>
                  <Text className="text-[20px] font-serif font-semibold text-foreground" numberOfLines={1}>
                    {todayWorkouts.length > 0 ? todayWorkouts[0].title : "Pick one"}
                  </Text>
                  <Text className="text-[12px] text-muted-foreground">
                    {todayWorkouts.length > 0
                      ? `${todayWorkouts.length} logged today · ${todayMuscles.length} muscles`
                      : "Tap body to target muscles"}
                  </Text>
                  <Pressable
                    onPress={() => router.push("/(personal)/wellness?tab=workouts" as any)}
                    style={{ backgroundColor: accent }}
                    className="mt-1 self-start rounded-2xl px-4 py-2 active:opacity-80"
                  >
                    <Text className="text-[12px] font-semibold text-white">
                      {todayWorkouts.length > 0 ? "Log more" : "Plan it"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        );

      case "water":
        return (
          <View key={wid} className="flex-1">
            {renderWidgetControls("water")}
            {isHalf ? (
              <View style={getGlassPanelStyle(isDark)} className="flex-1 items-center justify-between rounded-3xl p-3.5">
                <WaterGlass
                  fraction={waterPct / 100}
                  pourSignal={pourSignal}
                  celebrateSignal={celebrateSignal}
                  onPourClick={() => addWaterMl(state.profile.waterGlassMl)}
                  width={76}
                  height={112}
                />
                <Text style={{ fontVariant: ["tabular-nums"] }} className="mt-1 text-[15px] font-serif font-bold text-foreground">
                  {formatWater(summary.waterMl, state.profile.unit)}
                </Text>
                <View className="mt-1 flex-row items-center gap-1">
                  <Pressable
                    onPress={() => addWaterMl(state.profile.waterGlassMl)}
                    className="rounded-xl border border-border bg-background/80 px-2.5 py-1 active:opacity-75"
                  >
                    <Text className="text-[10px] font-semibold text-foreground">
                      +{formatWater(state.profile.waterGlassMl, state.profile.unit)}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push("/(personal)/wellness?tab=water" as any)}
                    className="rounded-xl border border-border bg-background/80 px-2 py-1"
                  >
                    <Text className="text-[10px] text-muted-foreground">More</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={getGlassPanelStyle(isDark)} className="flex-row items-center gap-3 rounded-3xl p-4">
                <WaterGlass
                  fraction={waterPct / 100}
                  pourSignal={pourSignal}
                  celebrateSignal={celebrateSignal}
                  onPourClick={() => addWaterMl(state.profile.waterGlassMl)}
                  width={102}
                  height={152}
                />
                <View className="flex-1 gap-1.5">
                  <Pressable onPress={() => router.push("/(personal)/wellness?tab=water" as any)}>
                    <Text className="text-[11px] font-semibold text-muted-foreground">Water</Text>
                  </Pressable>
                  <Text style={{ fontVariant: ["tabular-nums"] }} className="text-[24px] font-serif font-bold text-foreground">
                    {formatWater(summary.waterMl, state.profile.unit)}
                  </Text>
                  <Text className="text-[12px] text-muted-foreground">
                    of {formatWater(summary.waterTargetMl, state.profile.unit)} · {waterPct}%
                  </Text>
                  <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                    {state.profile.waterQuickSizesMl.map((sz) => (
                      <Pressable
                        key={sz}
                        onPress={() => addWaterMl(sz)}
                        className="rounded-xl border border-border bg-background/80 px-2.5 py-1 active:opacity-75"
                      >
                        <Text style={{ fontVariant: ["tabular-nums"] }} className="text-[11px] font-semibold text-foreground">
                          +{state.profile.unit === "oz" ? formatWater(sz, "oz") : sz}
                        </Text>
                      </Pressable>
                    ))}
                    <Pressable
                      onPress={undoWater}
                      disabled={(state.water[today] ?? []).length === 0}
                      className="h-7 w-7 items-center justify-center rounded-xl border border-border bg-background/80"
                      style={{ opacity: (state.water[today] ?? []).length === 0 ? 0.35 : 1 }}
                    >
                      <Undo2 size={12} color={isDark ? "#fafaf9" : "#1c1917"} />
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          </View>
        );

      case "habits":
        return (
          <View key={wid} className="flex-1">
            {renderWidgetControls("habits")}
            <View style={getGlassPanelStyle(isDark)} className="flex-1 justify-between rounded-3xl p-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Pressable
                  onPress={() => router.push("/(personal)/goals" as any)}
                  className="flex-row items-center gap-1.5"
                >
                  <Flame size={14} color={accent} />
                  <Text className="text-[13px] font-semibold text-foreground">Habits</Text>
                </Pressable>
                <Text style={{ fontVariant: ["tabular-nums"] }} className="text-[11px] text-muted-foreground">
                  {summary.doneHabits}/{summary.totalHabits}
                </Text>
              </View>

              {todayHabits.length === 0 ? (
                <Pressable onPress={() => router.push("/(personal)/goals" as any)} className="py-3">
                  <Text className="text-[12px] text-muted-foreground">No habits due today.</Text>
                  <Text className="mt-1 text-[11px] font-semibold text-primary">Add a habit →</Text>
                </Pressable>
              ) : (
                <View className="gap-1.5">
                  {todayHabits.slice(0, 4).map((h) => {
                    const done = Boolean(h.log?.[today]);
                    return (
                      <Pressable
                        key={h.id}
                        onPress={() => toggleHabitToday(h.id)}
                        className="flex-row items-center gap-2 rounded-xl px-1.5 py-1 active:opacity-75"
                      >
                        <View
                          style={{
                            backgroundColor: done ? accent : "transparent",
                            borderColor: done ? accent : isDark ? "#57534e" : "#d6d3d1",
                            borderWidth: 1.5,
                          }}
                          className="h-4 w-4 items-center justify-center rounded-full"
                        >
                          {done && <Check size={10} color="#ffffff" strokeWidth={2.8} />}
                        </View>
                        <Text
                          numberOfLines={1}
                          className={`flex-1 text-[12px] font-medium ${
                            done ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {h.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Pressable onPress={() => router.push("/(personal)/goals" as any)} className="mt-2">
                <Text className="text-[11px] font-medium text-muted-foreground">Manage →</Text>
              </Pressable>
            </View>
          </View>
        );

      case "focus":
        return (
          <View key={wid} className="flex-1">
            {renderWidgetControls("focus")}
            <FocusRingCard
              state={state}
              update={update}
              compact
              onOpenFocus={() => router.push("/(personal)/wellness?tab=focus" as any)}
            />
          </View>
        );
    }
  }

  function renderSection(sid: PersonalSectionId) {
    const sIdx = visibleSections.indexOf(sid);
    let body: React.ReactNode = null;

    if (sid === "capture") {
      body = (
        <View style={getGlassElevatedStyle(isDark)} className="rounded-3xl p-4">
          <View className="mb-2 flex-row items-center gap-1.5">
            <Sparkles size={13} color={accent} />
            <Text className="text-[11px] font-semibold text-primary">
              Smart capture · works offline
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <TextInput
              value={smartText}
              onChangeText={setSmartText}
              onSubmitEditing={handleSmartAdd}
              returnKeyType="done"
              placeholder='e.g. "gym at 7, 500 ml water"'
              placeholderTextColor="#8a837b"
              className="h-11 flex-1 rounded-2xl border border-border bg-background px-3.5 text-[14px] text-foreground"
            />
            <Pressable
              onPress={handleSmartAdd}
              disabled={parsed.length === 0}
              style={{
                backgroundColor: parsed.length > 0 ? accent : isDark ? "#2e2824" : "#e7dfd5",
              }}
              className="h-11 w-11 items-center justify-center rounded-2xl active:opacity-80"
            >
              <Plus size={20} color="#ffffff" />
            </Pressable>
          </View>

          {parsed.length > 0 && (
            <View className="mt-2.5 flex-row flex-wrap gap-1.5">
              {parsed.map((p, idx) => (
                <View
                  key={idx}
                  className="rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                >
                  <Text className="text-[11px] font-medium text-primary">{p.label}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      );
    } else if (sid === "heatmap") {
      body = (
        <ContributionGraph
          goalCheckins={goalCheckins}
          frozenDates={frozenDates}
          onToggleTodayGoal={handleToggleTodayGoal}
          onToggleFreezeDate={handleToggleFreezeDate}
          todayCheckedIn={(goalCheckins[today]?.length ?? 0) > 0}
        />
      );
    } else if (sid === "widgets") {
      body =
        widgetRows.length === 0 ? (
          <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4 items-center">
            <Text className="text-[12px] text-muted-foreground">
              All widgets hidden. Tap Customize above to restore.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {widgetRows.map((row, rIdx) => (
              <View key={rIdx} className="flex-row gap-3">
                {row.map((wid) => renderWidgetCard(wid))}
              </View>
            ))}
          </View>
        );
    } else if (sid === "week") {
      body = (
        <View style={getGlassPanelStyle(isDark)} className="rounded-3xl p-3">
          <View className="mb-2.5 flex-row items-center justify-between px-1">
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {ribbonMonthLabel}
            </Text>
            <View className="flex-row items-center gap-1.5">
              {(weekOffset !== 0 || selectedDate !== today) && (
                <Pressable
                  onPress={() => {
                    setWeekOffset(0);
                    setSelectedDate(today);
                  }}
                  className="rounded-lg border border-border bg-background/80 px-2 py-0.5"
                >
                  <Text className="text-[11px] font-semibold text-primary">Today</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setWeekOffset((w) => w - 1)}
                className="h-7 w-7 items-center justify-center rounded-lg border border-border bg-background/80"
              >
                <ChevronLeft size={14} color={isDark ? "#fafaf9" : "#1c1917"} />
              </Pressable>
              <Pressable
                onPress={() => setWeekOffset((w) => w + 1)}
                className="h-7 w-7 items-center justify-center rounded-lg border border-border bg-background/80"
              >
                <ChevronRight size={14} color={isDark ? "#fafaf9" : "#1c1917"} />
              </Pressable>
            </View>
          </View>

          <View className="flex-row gap-1.5">
            {ribbonDays.map((d) => {
              const active = d.iso === selectedDate;
              return (
                <Pressable
                  key={d.iso}
                  onPress={() => setSelectedDate(d.iso)}
                  style={{
                    backgroundColor: active
                      ? accent
                      : isDark
                      ? "rgba(28,25,23,0.75)"
                      : "rgba(255,255,255,0.8)",
                    borderColor: active
                      ? accent
                      : isDark
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(28,25,23,0.08)",
                    borderWidth: 1,
                  }}
                  className="flex-1 items-center rounded-2xl py-2"
                >
                  <Text
                    style={{ color: active ? "#ffedd5" : isDark ? "#a8a29e" : "#78716c" }}
                    className="text-[10px] font-medium"
                  >
                    {d.dow}
                  </Text>
                  <Text
                    style={{ color: active ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917" }}
                    className="mt-0.5 text-[14px] font-bold"
                  >
                    {d.dom}
                  </Text>
                  <View
                    style={{
                      backgroundColor: d.count > 0 ? (active ? "#ffffff" : accent) : "transparent",
                    }}
                    className="mt-1 h-1.5 w-1.5 rounded-full"
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    } else if (sid === "tasks") {
      body = (
        <View>
          {overdueItems.length > 0 && selectedDate === today && (
            <View
              style={{
                backgroundColor: isDark ? "rgba(249,115,22,0.12)" : "rgba(255,247,237,0.85)",
                borderColor: isDark ? "rgba(249,115,22,0.3)" : "rgba(234,88,12,0.24)",
                borderWidth: 1,
              }}
              className="mb-4 rounded-2xl p-3.5"
            >
              <View className="mb-2 flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <RotateCcw size={13} color={accent} />
                  <Text className="text-[12px] font-semibold text-primary">
                    {overdueItems.length} left from earlier
                  </Text>
                </View>
                <Pressable onPress={moveAllOverdue} className="rounded-full bg-primary px-2.5 py-1">
                  <Text className="text-[11px] font-semibold text-white">Move all</Text>
                </Pressable>
              </View>
              {overdueItems.slice(0, 4).map((it) => (
                <View key={it.id} className="mt-1.5 flex-row items-center justify-between rounded-xl bg-background/80 px-3 py-2">
                  <View className="flex-1 pr-2">
                    <Text className="text-[13px] font-medium text-foreground" numberOfLines={1}>
                      {it.title}
                    </Text>
                    <Text className="text-[10px] text-muted-foreground">
                      {it.date ? formatShortDate(it.date) : "Earlier"}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      update((prev) => ({
                        ...prev,
                        items: prev.items.map((x) => (x.id === it.id ? { ...x, date: today } : x)),
                      }))
                    }
                    className="rounded-lg border border-border px-2.5 py-1"
                  >
                    <Text className="text-[11px] font-medium text-foreground">Today</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-[20px] font-serif font-semibold text-foreground">
              {formatDayLabel(selectedDate)}
            </Text>
            <Pressable onPress={() => router.push("/(personal)/plan" as any)}>
              <Text className="text-[12px] font-semibold text-primary">Full schedule</Text>
            </Pressable>
          </View>

          {dayItems.length === 0 ? (
            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-6 items-center">
              <Text className="text-[14px] font-medium text-foreground">Wide open day</Text>
              <Text className="mt-1 text-center text-[12px] text-muted-foreground">
                Use the smart bar above to add tasks, water, or workouts in plain English.
              </Text>
            </View>
          ) : (
            <View className="gap-2.5">
              {dayItems.map((it) => {
                const done = isItemDoneOn(it, selectedDate);
                return (
                  <View
                    key={it.id}
                    style={[getGlassPanelStyle(isDark), { opacity: done ? 0.65 : 1 }]}
                    className="flex-row items-center gap-3 rounded-2xl p-3.5"
                  >
                    <Pressable
                      onPress={() =>
                        update((prev) => ({
                          ...prev,
                          items: prev.items.map((x) =>
                            x.id === it.id ? toggleItemDoneOn(x, selectedDate) : x
                          ),
                        }))
                      }
                      style={{
                        backgroundColor: done ? accent : "transparent",
                        borderColor: done ? accent : isDark ? "#57534e" : "#d6d3d1",
                        borderWidth: 1.5,
                      }}
                      className="h-6 w-6 items-center justify-center rounded-lg"
                    >
                      {done && <Check size={14} color="#ffffff" strokeWidth={2.6} />}
                    </Pressable>

                    <View className="flex-1">
                      <Text
                        className={`text-[14px] font-medium ${
                          done ? "line-through text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {it.title}
                      </Text>
                      {(it.time !== null || it.repeat) && (
                        <View className="mt-1 flex-row items-center gap-2">
                          {it.time !== null && (
                            <View className="flex-row items-center gap-1">
                              <Clock size={11} color="#78716c" />
                              <Text className="text-[11px] text-muted-foreground">
                                {formatTimeMinutes(it.time)}
                                {it.dur ? ` · ${it.dur}m` : ""}
                              </Text>
                            </View>
                          )}
                          {it.repeat && (
                            <Text className="text-[11px] font-medium text-primary">
                              Every {it.repeat.freq}
                            </Text>
                          )}
                        </View>
                      )}
                    </View>

                    <Pressable
                      onPress={() =>
                        update((prev) => ({
                          ...prev,
                          items: prev.items.filter((x) => x.id !== it.id),
                        }))
                      }
                      className="p-1.5"
                    >
                      <Trash2 size={15} color="#78716c" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      );
    }

    return (
      <View
        key={sid}
        style={
          customizing
            ? {
                borderColor: "rgba(234,88,12,0.28)",
                borderWidth: 1,
                borderRadius: 26,
                padding: 8,
              }
            : undefined
        }
        className="mb-5"
      >
        {customizing && (
          <View className="mb-2 flex-row items-center justify-between px-1">
            <Text className="text-[11px] font-semibold text-primary">
              {SECTION_LABELS[sid]}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Pressable
                disabled={sIdx <= 0}
                onPress={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    sectionOrder: moveLayoutItem(cur.sectionOrder, sid, -1),
                  }))
                }
                style={{ opacity: sIdx <= 0 ? 0.3 : 1 }}
                className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
              >
                <ArrowUp size={12} color={isDark ? "#fafaf9" : "#1c1917"} />
              </Pressable>
              <Pressable
                disabled={sIdx >= visibleSections.length - 1}
                onPress={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    sectionOrder: moveLayoutItem(cur.sectionOrder, sid, 1),
                  }))
                }
                style={{ opacity: sIdx >= visibleSections.length - 1 ? 0.3 : 1 }}
                className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
              >
                <ArrowDown size={12} color={isDark ? "#fafaf9" : "#1c1917"} />
              </Pressable>
              <Pressable
                onPress={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    hiddenSections: [...cur.hiddenSections, sid],
                  }))
                }
                className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
              >
                <EyeOff size={12} color="#ef4444" />
              </Pressable>
            </View>
          </View>
        )}
        {body}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={300} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 12,
          paddingBottom: bottomPad,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Switcher + Theme Bar */}
        <WorkspaceTopBar activeMode="personal" />

        {/* Header + Streak + Customize Toggle */}
        <View className="mb-4 flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-[12px] font-semibold text-primary">Personal space</Text>
            <Text className="text-[28px] font-serif font-bold text-foreground" numberOfLines={1}>
              Hey, <Text className="capitalize">{handle}</Text>
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setCustomizing((c) => !c)}
              style={
                customizing
                  ? { backgroundColor: accent }
                  : getGlassPanelStyle(isDark)
              }
              className="flex-row items-center gap-1 rounded-2xl px-2.5 py-2 active:opacity-75"
            >
              <SlidersHorizontal
                size={13}
                color={customizing ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917"}
              />
              <Text
                style={{ color: customizing ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917" }}
                className="text-[11px] font-semibold"
              >
                {customizing ? "Done" : "Arrange"}
              </Text>
            </Pressable>

            <View
              style={getGlassPanelStyle(isDark)}
              className={`flex-row items-center gap-1.5 rounded-2xl px-3 py-2 ${
                streak > 0 ? "border-primary-border" : ""
              }`}
            >
              <Flame size={15} color={streak > 0 ? accent : "#64748b"} strokeWidth={2} />
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className={`text-[13px] font-semibold ${
                  streak > 0 ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {streak}d
              </Text>
            </View>
          </View>
        </View>

        {customizing && (
          <View style={getGlassPanelStyle(isDark)} className="mb-4 rounded-2xl p-3 gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-semibold text-foreground">
                Reorder, resize (`Half`/`Full`) or hide panels
              </Text>
              <Pressable
                onPress={() => updateLayout(() => defaultTodayLayout())}
                className="rounded-full border border-border px-2.5 py-0.5"
              >
                <Text className="text-[11px] font-medium text-primary">Reset</Text>
              </Pressable>
            </View>
            {(layout.hiddenSections.length > 0 || layout.hiddenWidgets.length > 0) && (
              <View className="flex-row flex-wrap gap-1.5">
                {layout.hiddenSections.map((sid) => (
                  <Pressable
                    key={sid}
                    onPress={() =>
                      updateLayout((cur) => ({
                        ...cur,
                        hiddenSections: cur.hiddenSections.filter((x) => x !== sid),
                      }))
                    }
                    className="flex-row items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                  >
                    <Eye size={11} color={accent} />
                    <Text className="text-[11px] font-medium text-primary">
                      Show {SECTION_LABELS[sid]}
                    </Text>
                  </Pressable>
                ))}
                {layout.hiddenWidgets.map((wid) => (
                  <Pressable
                    key={wid}
                    onPress={() =>
                      updateLayout((cur) => ({
                        ...cur,
                        hiddenWidgets: cur.hiddenWidgets.filter((x) => x !== wid),
                      }))
                    }
                    className="flex-row items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                  >
                    <Eye size={11} color={accent} />
                    <Text className="text-[11px] font-medium text-primary">
                      Show {WIDGET_LABELS[wid]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {visibleSections.map((sid) => renderSection(sid))}
      </ScrollView>
    </View>
  );
}
