import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Check,
  Clock,
  Eye,
  EyeOff,
  Flame,
  GripVertical,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { ContributionGraph } from "@/components/ContributionGraph";
import { WaterGlass } from "@/components/personal/WaterGlass";
import { AnatomyBody } from "@/components/personal/AnatomyBody";
import { FocusRingCard } from "@/components/personal/FocusRing";
import { mapMuscleNameToIds, type MuscleId } from "@/lib/bodyAnatomy";
import {
  getGoalCheckins,
  getGoalFreezes,
  hydrateGoalMetaFromUser,
  toggleGoalCheckin,
  toggleGoalFreeze,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";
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
  placeLayoutItemBefore,
  SECTION_LABELS,
  todayISO,
  toggleItemDoneOn,
  toggleLayoutFlag,
  uid,
  WIDGET_LABELS,
  type BentoGridMode,
  type PersonalPlannerState,
  type PersonalSectionId,
  type PersonalWidgetId,
  type TodayLayoutConfig,
} from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  onJumpTab: (tab: "today" | "plan" | "goals" | "wellness" | "journal") => void;
  onOpenWellness?: (sub: "water" | "workouts" | "focus") => void;
}

export function PersonalTodayView({
  state,
  update,
  selectedDate,
  onSelectDate,
  onJumpTab,
  onOpenWellness,
}: Props) {
  const { user } = useAuth();
  const today = todayISO();
  const [smartText, setSmartText] = useState("");
  const [listening, setListening] = useState(false);
  const [newStepText, setNewStepText] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [pourSignal, setPourSignal] = useState(0);
  const [celebrateSignal, setCelebrateSignal] = useState(0);
  const [customizing, setCustomizing] = useState(false);
  const [dragItem, setDragItem] = useState<{ kind: "section" | "widget"; id: string } | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>(() => getGoalCheckins());
  const [frozenDates, setFrozenDates] = useState<string[]>(() => getGoalFreezes());

  useEffect(() => {
    if (!user?.user_metadata) return;
    const hydrated = hydrateGoalMetaFromUser(user.user_metadata);
    setGoalCheckins(hydrated.checkins);
    setFrozenDates(hydrated.freezes);
  }, [user?.id, user?.user_metadata]);

  function handleToggleTodayGoal() {
    const updated = toggleGoalCheckin(today);
    setGoalCheckins(updated);
    const done = (updated[today]?.length ?? 0) > 0;
    toast.success(done ? "Daily goal checked in" : "Goal check-in removed");
  }

  function handleToggleFreezeDate(dateISO: string) {
    const res = toggleGoalFreeze(dateISO);
    if (res.limitReached) {
      toast.error("Monthly freeze limit reached (5 grace days per month)");
      return;
    }
    setFrozenDates(res.dates);
    toast.success(res.added ? `Streak freeze applied (${dateISO})` : `Freeze removed (${dateISO})`);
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

  const ribbonDays = useMemo(() => {
    const startOffset = weekOffset * 7;
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(today, startOffset + i);
      const dt = parseISODate(iso);
      const count = state.items.filter((it) => isItemScheduledOn(it, iso) && !isItemDoneOn(it, iso)).length;
      return {
        iso,
        dow: dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
        dom: dt.getDate(),
        count,
      };
    });
  }, [state.items, today, weekOffset]);

  const ribbonMonthLabel = useMemo(() => {
    const first = parseISODate(ribbonDays[0].iso);
    const last = parseISODate(ribbonDays[6].iso);
    const m1 = first.toLocaleDateString(undefined, { month: "short" });
    const m2 = last.toLocaleDateString(undefined, { month: "short" });
    return m1 === m2
      ? `${first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}`
      : `${m1} – ${m2} ${last.getFullYear()}`;
  }, [ribbonDays]);

  function handleSmartSubmit(e?: React.FormEvent) {
    e?.preventDefault();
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
    toast.success(msg);
  }

  function addWaterMl(ml: number) {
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
    toast.success(`+${formatWater(ml, state.profile.unit)} water`);
  }

  function undoWater() {
    const list = state.water[today] ?? [];
    if (list.length === 0) return;
    update((prev) => ({
      ...prev,
      water: {
        ...prev.water,
        [today]: (prev.water[today] ?? []).slice(0, -1),
      },
    }));
  }

  function toggleVoice() {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error("Voice input isn't supported in this browser.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join("");
      setSmartText(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function handleToggleDone(id: string) {
    const prevItem = state.items.find((it) => it.id === id);
    if (!prevItem) return;
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? toggleItemDoneOn(it, selectedDate) : it)),
    }));
    const nowDone = !isItemDoneOn(prevItem, selectedDate);
    if (nowDone) {
      toast.success(`Done: ${prevItem.title}`, {
        action: {
          label: "Undo",
          onClick: () =>
            update((prev) => ({
              ...prev,
              items: prev.items.map((it) => (it.id === id ? toggleItemDoneOn(it, selectedDate) : it)),
            })),
        },
      });
    }
  }

  function handleDeleteItem(id: string) {
    const removed = state.items.find((it) => it.id === id);
    if (!removed) return;
    update((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
    toast.success(`Removed "${removed.title}"`, {
      action: {
        label: "Undo",
        onClick: () =>
          update((prev) => ({
            ...prev,
            items: [...prev.items, removed],
          })),
      },
    });
  }

  function moveToToday(id: string) {
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, date: today } : it)),
    }));
    toast.success("Moved to today");
  }

  function moveAllOverdue() {
    const ids = new Set(overdueItems.map((it) => it.id));
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) => (ids.has(it.id) ? { ...it, date: today } : it)),
    }));
    toast.success(`Moved ${ids.size} items to today`);
  }

  function addSubStep(itemId: string) {
    const txt = (newStepText[itemId] ?? "").trim();
    if (!txt) return;
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId
          ? { ...it, checks: [...(it.checks ?? []), { id: uid(), text: txt, done: false }] }
          : it
      ),
    }));
    setNewStepText((p) => ({ ...p, [itemId]: "" }));
  }

  function toggleSubStep(itemId: string, stepId: string) {
    update((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        return {
          ...it,
          checks: (it.checks ?? []).map((c) => {
            if (c.id !== stepId) return c;
            if (it.repeat) {
              const on = { ...(c.on ?? {}) };
              if (on[selectedDate]) delete on[selectedDate];
              else on[selectedDate] = 1;
              return { ...c, on };
            }
            return { ...c, done: !c.done };
          }),
        };
      }),
    }));
  }

  const waterFrac = summary.waterMl / Math.max(250, summary.waterTargetMl);
  const layout = state.profile.todayLayout ?? defaultTodayLayout();

  function updateLayout(fn: (cur: TodayLayoutConfig) => TodayLayoutConfig) {
    update((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        todayLayout: fn(prev.profile.todayLayout ?? defaultTodayLayout()),
      },
    }));
  }

  const visibleWidgets = layout.widgetOrder.filter((id) => !layout.hiddenWidgets.includes(id));
  const visibleSections = layout.sectionOrder.filter((id) => !layout.hiddenSections.includes(id));
  const isFourCol = layout.gridMode === "4col";

  function wrapWidget(id: PersonalWidgetId, content: React.ReactNode) {
    const idx = visibleWidgets.indexOf(id);
    const isWide = layout.gridMode === "2col" && layout.wideWebWidgets.includes(id);
    const isDropTarget = dragItem?.kind === "widget" && dropTargetId === id && dragItem.id !== id;
    return (
      <div
        key={id}
        draggable={customizing}
        onDragStart={(e) => {
          if (!customizing) return;
          e.stopPropagation();
          setDragItem({ kind: "widget", id });
        }}
        onDragOver={(e) => {
          if (!customizing || dragItem?.kind !== "widget") return;
          e.preventDefault();
          e.stopPropagation();
          if (dropTargetId !== id) setDropTargetId(id);
        }}
        onDrop={(e) => {
          if (!customizing || dragItem?.kind !== "widget") return;
          e.preventDefault();
          e.stopPropagation();
          const from = dragItem.id as PersonalWidgetId;
          if (from !== id) {
            updateLayout((cur) => ({
              ...cur,
              widgetOrder: placeLayoutItemBefore(cur.widgetOrder, from, id),
            }));
          }
          setDragItem(null);
          setDropTargetId(null);
        }}
        onDragEnd={() => {
          setDragItem(null);
          setDropTargetId(null);
        }}
        className={`relative ${isWide ? "sm:col-span-2" : ""} ${
          customizing ? "rounded-3xl ring-1 ring-primary/30 transition-all" : ""
        } ${isDropTarget ? "ring-2 ring-primary scale-[1.01]" : ""}`}
      >
        {customizing && (
          <div className="mb-1.5 flex items-center justify-between rounded-xl border border-primary/25 bg-card/95 px-2.5 py-1 text-[11px] shadow-sm">
            <span className="inline-flex items-center gap-1 font-medium text-primary cursor-grab active:cursor-grabbing">
              <GripVertical className="h-3.5 w-3.5" />
              {WIDGET_LABELS[id]}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx <= 0}
                onClick={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    widgetOrder: moveLayoutItem(cur.widgetOrder, id, -1),
                  }))
                }
                aria-label={`Move ${WIDGET_LABELS[id]} earlier`}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 tap"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={idx >= visibleWidgets.length - 1}
                onClick={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    widgetOrder: moveLayoutItem(cur.widgetOrder, id, 1),
                  }))
                }
                aria-label={`Move ${WIDGET_LABELS[id]} later`}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 tap"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
              {layout.gridMode === "2col" && (
                <button
                  type="button"
                  onClick={() =>
                    updateLayout((cur) => ({
                      ...cur,
                      wideWebWidgets: toggleLayoutFlag(cur.wideWebWidgets, id),
                    }))
                  }
                  title={isWide ? "Use half width" : "Span full width"}
                  className="inline-flex h-6 items-center gap-1 rounded-lg border border-border px-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground tap"
                >
                  {isWide ? <Minimize2 className="h-2.5 w-2.5" /> : <Maximize2 className="h-2.5 w-2.5" />}
                  {isWide ? "Half" : "Wide"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  updateLayout((cur) => ({
                    ...cur,
                    hiddenWidgets: [...cur.hiddenWidgets, id],
                  }))
                }
                title={`Hide ${WIDGET_LABELS[id]}`}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive tap"
              >
                <EyeOff className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
        {content}
      </div>
    );
  }

  function renderWidgetById(id: PersonalWidgetId) {
    switch (id) {
      case "workout":
        return wrapWidget(
          "workout",
          <div className={`glass-card relative flex min-h-[188px] items-center gap-3 overflow-visible rounded-3xl ${isFourCol ? "p-3.5" : "p-4 sm:p-5"}`}>
            <button
              type="button"
              onClick={() => (onOpenWellness ? onOpenWellness("workouts") : onJumpTab("wellness"))}
              aria-label="Open Workout body selector"
              className={`-mb-2 shrink-0 transition-transform hover:scale-[1.03] tap ${isFourCol ? "-mt-5" : "-mt-9"}`}
            >
              <AnatomyBody
                activeMuscles={todayMuscles}
                className={isFourCol ? "h-40 w-20" : "h-48 w-24"}
              />
            </button>

            <div className="min-w-0 flex-1 space-y-2">
              <button
                type="button"
                onClick={() => (onOpenWellness ? onOpenWellness("workouts") : onJumpTab("wellness"))}
                className="text-left text-xs font-medium text-muted-foreground hover:text-primary"
              >
                Workout
              </button>
              <p className={`font-serif font-semibold text-foreground truncate ${isFourCol ? "text-lg" : "text-xl"}`}>
                {todayWorkouts.length > 0 ? todayWorkouts[0].title : "Pick one"}
              </p>
              <p className="text-xs text-muted-foreground">
                {todayWorkouts.length > 0
                  ? `${todayWorkouts.length} logged · ${todayMuscles.length} muscles`
                  : "Tap body to target"}
              </p>
              <button
                type="button"
                onClick={() => (onOpenWellness ? onOpenWellness("workouts") : onJumpTab("wellness"))}
                className="mt-1 inline-flex items-center rounded-2xl bg-gradient-brand px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-elegant tap"
              >
                {todayWorkouts.length > 0 ? "Log more" : "Plan it"}
              </button>
            </div>
          </div>
        );

      case "water":
        return wrapWidget(
          "water",
          <div className={`glass-card relative flex min-h-[188px] items-center gap-3 overflow-visible rounded-3xl ${isFourCol ? "p-3.5" : "p-4 sm:p-5"}`}>
            <div className={`-mb-2 shrink-0 ${isFourCol ? "-mt-5" : "-mt-8"}`}>
              <WaterGlass
                fraction={waterFrac}
                pourSignal={pourSignal}
                celebrateSignal={celebrateSignal}
                onPourClick={() => addWaterMl(state.profile.waterGlassMl)}
                className={isFourCol ? "h-40 w-22" : "h-48 w-28"}
                title={`Tap to pour ${formatWater(state.profile.waterGlassMl, state.profile.unit)}`}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <button
                type="button"
                onClick={() => (onOpenWellness ? onOpenWellness("water") : onJumpTab("wellness"))}
                className="text-left text-xs font-medium text-muted-foreground hover:text-primary"
              >
                Water
              </button>
              <div>
                <p className="font-serif text-2xl font-semibold text-foreground tabular-nums">
                  {formatWater(summary.waterMl, state.profile.unit)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  of {formatWater(summary.waterTargetMl, state.profile.unit)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {state.profile.waterQuickSizesMl.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => addWaterMl(sz)}
                    className="rounded-xl border border-border bg-background/75 px-2 py-1 text-[11px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary tabular-nums tap"
                  >
                    +{state.profile.unit === "oz" ? formatWater(sz, "oz") : sz}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={undoWater}
                  disabled={(state.water[today] ?? []).length === 0}
                  aria-label="Undo last water"
                  className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-background/75 text-muted-foreground hover:text-foreground disabled:opacity-35 tap"
                >
                  <Undo2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        );

      case "habits":
        return wrapWidget(
          "habits",
          <div className={`glass-card flex min-h-[188px] flex-col justify-between rounded-3xl ${isFourCol ? "p-3.5" : "p-4 sm:p-5"}`}>
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onJumpTab("goals")}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary"
              >
                <Flame className="h-4 w-4 text-primary" />
                <span>Habits</span>
              </button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {summary.doneHabits} of {summary.totalHabits}
              </span>
            </div>

            {todayHabits.length === 0 ? (
              <button
                type="button"
                onClick={() => onJumpTab("goals")}
                className="my-auto rounded-2xl border border-dashed border-border py-4 text-center text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground tap"
              >
                + Add a daily habit
              </button>
            ) : (
              <div className="space-y-2">
                {todayHabits.slice(0, 4).map((hb) => {
                  const done = Boolean(hb.log?.[today]);
                  return (
                    <button
                      key={hb.id}
                      type="button"
                      onClick={() =>
                        update((prev) => ({
                          ...prev,
                          habits: prev.habits.map((x) => {
                            if (x.id !== hb.id) return x;
                            const log = { ...(x.log ?? {}) };
                            if (log[today]) delete log[today];
                            else log[today] = 1;
                            return { ...x, log };
                          }),
                        }))
                      }
                      className="flex w-full items-center gap-2.5 text-left text-sm tap"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border hover:border-primary"
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span
                        className={`flex-1 truncate ${
                          done ? "line-through text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {hb.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );

      case "focus":
        return wrapWidget(
          "focus",
          <FocusRingCard
            state={state}
            update={update}
            compact
            onOpenFocus={() => (onOpenWellness ? onOpenWellness("focus") : onJumpTab("wellness"))}
          />
        );
    }
  }

  const widgetsGridClass =
    layout.gridMode === "4col"
      ? "grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-4"
      : layout.gridMode === "stack"
      ? "grid grid-cols-1 gap-4 pt-3"
      : "grid gap-4 pt-3 sm:grid-cols-2";

  const captureNode = (
      <form
        onSubmit={handleSmartSubmit}
        className="glass-elevated rounded-3xl p-4 sm:p-5"
      >
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Type your day in one sentence · works offline</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={smartText}
            onChange={(e) => setSmartText(e.target.value)}
            placeholder='Try "gym at 8, drank 500 ml water, call Sam tomorrow"'
            className="h-12 flex-1 rounded-2xl border border-border bg-background/80 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={toggleVoice}
            aria-label="Voice input"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-colors tap ${
              listening
                ? "border-destructive bg-destructive text-destructive-foreground"
                : "border-border bg-muted/70 text-foreground hover:bg-muted"
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <button
            type="submit"
            disabled={parsed.length === 0}
            className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-gradient-brand px-4 text-sm font-medium text-primary-foreground shadow-elegant transition-opacity disabled:opacity-40 tap"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>

        {parsed.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {parsed.map((p, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
              >
                {p.label}
              </span>
            ))}
          </div>
        )}
      </form>
  );

  const widgetsNode =
    visibleWidgets.length === 0 ? (
      <div className="glass-panel rounded-2xl p-5 text-center text-xs text-muted-foreground">
        All widgets are hidden. Use the Customize panel above to show them again.
      </div>
    ) : (
      <div className={widgetsGridClass}>{visibleWidgets.map((wid) => renderWidgetById(wid))}</div>
    );

  const weekNode = (
      <div className="glass-panel rounded-2xl p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">{ribbonMonthLabel}</span>
          <div className="flex items-center gap-1">
            {(weekOffset !== 0 || selectedDate !== today) && (
              <button
                type="button"
                onClick={() => {
                  setWeekOffset(0);
                  onSelectDate(today);
                }}
                className="mr-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/15 tap"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Previous week"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground transition-colors hover:text-foreground tap"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Next week"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground transition-colors hover:text-foreground tap"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {ribbonDays.map((d) => {
            const active = d.iso === selectedDate;
            const isTodayCell = d.iso === today;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onSelectDate(d.iso)}
                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 transition-all tap ${
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : isTodayCell
                    ? "border-primary/40 bg-primary/8 text-foreground"
                    : "border-border/70 bg-card/70 text-foreground hover:border-primary/40"
                }`}
              >
                <span
                  className={`text-[10px] font-medium ${
                    active ? "text-primary-foreground/85" : "text-muted-foreground"
                  }`}
                >
                  {d.dow}
                </span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums">{d.dom}</span>
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    d.count > 0
                      ? active
                        ? "bg-primary-foreground"
                        : "bg-primary"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
  );

  const tasksNode = (
    <div className="space-y-6">

      {/* Overdue Carry-Over Shelf */}
      {overdueItems.length > 0 && selectedDate === today && (
        <div className="glass-panel rounded-2xl border-primary/25 bg-primary/6 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{overdueItems.length} left from earlier</span>
            </div>
            <button
              type="button"
              onClick={moveAllOverdue}
              className="rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground hover:opacity-90 tap"
            >
              Move all to today
            </button>
          </div>
          <div className="space-y-2">
            {overdueItems.slice(0, 5).map((it) => (
              <div
                key={it.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-background/80 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{it.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    From {it.date ? formatShortDate(it.date) : "earlier"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => moveToToday(it.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted tap"
                >
                  <ArrowUpRight className="h-3 w-3" />
                  Today
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Day Schedule & Tasks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            {formatDayLabel(selectedDate)}
          </h2>
          <button
            type="button"
            onClick={() => onJumpTab("plan")}
            className="text-xs font-medium text-primary hover:underline"
          >
            Full schedule
          </button>
        </div>

        {dayItems.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 text-center">
            <p className="text-sm font-medium text-foreground">Nothing planned yet.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {["gym at 8, call Sam tomorrow", "dentist Jan 14 at 2pm for 45 min"].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setSmartText(ex)}
                  className="rounded-full border border-border bg-background/80 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground tap"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {dayItems.map((it) => {
              const done = isItemDoneOn(it, selectedDate);
              const expanded = expandedId === it.id;
              return (
                <div
                  key={it.id}
                  className={`glass-card rounded-2xl p-3.5 transition-colors ${
                    done ? "opacity-65" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleDone(it.id)}
                      aria-label={done ? "Mark incomplete" : "Mark complete"}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors tap ${
                        done
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border hover:border-primary"
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : it.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={`text-sm font-medium ${
                          done ? "line-through text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {it.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {it.time !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimeMinutes(it.time)}
                            {it.dur ? ` · ${it.dur}m` : ""}
                          </span>
                        )}
                        {it.repeat && (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <Repeat className="h-3 w-3" />
                            Every {it.repeat.freq}
                          </span>
                        )}
                        {(it.checks?.length ?? 0) > 0 && (
                          <span>
                            {
                              it.checks!.filter((c) =>
                                it.repeat ? c.on?.[selectedDate] : c.done
                              ).length
                            }
                            /{it.checks!.length} steps
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteItem(it.id)}
                      aria-label="Delete task"
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive tap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-3 space-y-2 border-t border-border/60 pt-3 pl-8">
                      {(it.checks ?? []).map((c) => {
                        const checked = it.repeat ? Boolean(c.on?.[selectedDate]) : Boolean(c.done);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleSubStep(it.id, c.id)}
                            className="flex w-full items-center gap-2 text-left text-xs"
                          >
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                checked
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border"
                              }`}
                            >
                              {checked && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span className={checked ? "line-through text-muted-foreground" : "text-foreground"}>
                              {c.text}
                            </span>
                          </button>
                        );
                      })}
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={newStepText[it.id] ?? ""}
                          onChange={(e) =>
                            setNewStepText((p) => ({ ...p, [it.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addSubStep(it.id);
                            }
                          }}
                          placeholder="Add sub-step…"
                          className="h-8 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addSubStep(it.id)}
                          className="h-8 rounded-lg bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  const sectionNodes: Record<PersonalSectionId, React.ReactNode> = {
    capture: captureNode,
    widgets: widgetsNode,
    week: weekNode,
    tasks: tasksNode,
    heatmap: (
      <ContributionGraph
        goalCheckins={goalCheckins}
        frozenDates={frozenDates}
        onToggleTodayGoal={handleToggleTodayGoal}
        onToggleFreezeDate={handleToggleFreezeDate}
        todayCheckedIn={(goalCheckins[today]?.length ?? 0) > 0}
      />
    ),
  };

  return (
    <div className="space-y-5">
      {/* Quiet Layout Customizer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {customizing && (
            <>
              {(
                [
                  { id: "2col", label: "2 Columns" },
                  { id: "4col", label: "4 Across" },
                  { id: "stack", label: "Stacked" },
                ] as { id: BentoGridMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateLayout((cur) => ({ ...cur, gridMode: m.id }))}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors tap ${
                    layout.gridMode === m.id
                      ? "bg-primary text-primary-foreground"
                      : "glass-panel text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updateLayout(() => defaultTodayLayout())}
                className="glass-panel rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground tap"
              >
                Reset default
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCustomizing((c) => !c)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all tap ${
            customizing
              ? "bg-gradient-brand text-primary-foreground shadow-sm"
              : "glass-panel text-muted-foreground hover:text-foreground"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{customizing ? "Done customizing" : "Customize layout"}</span>
        </button>
      </div>

      {customizing && (
        <div className="glass-panel rounded-2xl border-primary/25 p-3.5 text-xs text-muted-foreground space-y-2.5">
          <p>
            Drag any section or widget card to rearrange where it appears, toggle card width (`Half` / `Wide`), or hide panels you don't need right now.
          </p>
          {(layout.hiddenSections.length > 0 || layout.hiddenWidgets.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-foreground">Hidden:</span>
              {layout.hiddenSections.map((sid) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() =>
                    updateLayout((cur) => ({
                      ...cur,
                      hiddenSections: cur.hiddenSections.filter((x) => x !== sid),
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary tap"
                >
                  <Eye className="h-3 w-3" /> Show {SECTION_LABELS[sid]}
                </button>
              ))}
              {layout.hiddenWidgets.map((wid) => (
                <button
                  key={wid}
                  type="button"
                  onClick={() =>
                    updateLayout((cur) => ({
                      ...cur,
                      hiddenWidgets: cur.hiddenWidgets.filter((x) => x !== wid),
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary tap"
                >
                  <Eye className="h-3 w-3" /> Show {WIDGET_LABELS[wid]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {visibleSections.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground">
          All sections are hidden. Restore one above or reset the layout.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleSections.map((sid, sIdx) => {
            const isSectionDrop =
              dragItem?.kind === "section" && dropTargetId === sid && dragItem.id !== sid;
            return (
              <div
                key={sid}
                draggable={customizing}
                onDragStart={() => {
                  if (customizing) setDragItem({ kind: "section", id: sid });
                }}
                onDragOver={(e) => {
                  if (!customizing || dragItem?.kind !== "section") return;
                  e.preventDefault();
                  if (dropTargetId !== sid) setDropTargetId(sid);
                }}
                onDrop={(e) => {
                  if (!customizing || dragItem?.kind !== "section") return;
                  e.preventDefault();
                  const from = dragItem.id as PersonalSectionId;
                  if (from !== sid) {
                    updateLayout((cur) => ({
                      ...cur,
                      sectionOrder: placeLayoutItemBefore(cur.sectionOrder, from, sid),
                    }));
                  }
                  setDragItem(null);
                  setDropTargetId(null);
                }}
                onDragEnd={() => {
                  setDragItem(null);
                  setDropTargetId(null);
                }}
                className={`${
                  customizing ? "rounded-3xl p-2 ring-1 ring-primary/20 transition-all" : ""
                } ${isSectionDrop ? "ring-2 ring-primary bg-primary/5" : ""}`}
              >
                {customizing && (
                  <div className="mb-2 flex items-center justify-between px-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-primary cursor-grab active:cursor-grabbing">
                      <GripVertical className="h-3.5 w-3.5" />
                      {SECTION_LABELS[sid]}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={sIdx <= 0}
                        onClick={() =>
                          updateLayout((cur) => ({
                            ...cur,
                            sectionOrder: moveLayoutItem(cur.sectionOrder, sid, -1),
                          }))
                        }
                        aria-label={`Move ${SECTION_LABELS[sid]} up`}
                        className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 tap"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx >= visibleSections.length - 1}
                        onClick={() =>
                          updateLayout((cur) => ({
                            ...cur,
                            sectionOrder: moveLayoutItem(cur.sectionOrder, sid, 1),
                          }))
                        }
                        aria-label={`Move ${SECTION_LABELS[sid]} down`}
                        className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 tap"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateLayout((cur) => ({
                            ...cur,
                            hiddenSections: [...cur.hiddenSections, sid],
                          }))
                        }
                        title={`Hide ${SECTION_LABELS[sid]}`}
                        className="flex h-6 w-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive tap"
                      >
                        <EyeOff className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
                {sectionNodes[sid]}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
