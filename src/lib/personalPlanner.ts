import { supabase } from "@/integrations/supabase/client";

export type WaterUnit = "ml" | "oz";
export type WeightUnit = "kg" | "lb";
export type DistUnit = "km" | "mi";
export type DayPart = "morning" | "afternoon" | "evening";
export type JournalMood = "great" | "good" | "okay" | "low" | "stressed";
export type WorkoutKind = "strength" | "cardio" | "mobility" | "other";

export interface RepeatRule {
  freq: "day" | "week" | "month" | "year";
  every?: number;
  days?: number[]; // 0=Sun .. 6=Sat
  until?: string | null;
}

export interface CheckItem {
  id: string;
  text: string;
  done?: boolean;
  on?: Record<string, 1>;
}

export interface PlannerItem {
  id: string;
  title: string;
  date: string | null; // YYYY-MM-DD or null for backlog ("Later")
  time: number | null; // minutes from midnight (0-1439)
  dur: number | null; // duration in minutes
  part?: DayPart;
  repeat?: RepeatRule | null;
  skip?: string[];
  doneOn?: Record<string, 1>;
  done: boolean;
  doneAt?: string | null;
  note?: string;
  checks?: CheckItem[];
}

export interface WaterEntry {
  id: string;
  ml: number;
  at?: string;
}

export interface PersonalHabit {
  id: string;
  name: string;
  days: number[]; // 0=Sun .. 6=Sat (empty = every day)
  created: string;
  log: Record<string, 1>;
}

export interface GoalStep {
  id: string;
  text: string;
  done: boolean;
  doneAt?: string | null;
}

export interface GoalTarget {
  n: number;
  unit: string;
  have: number;
}

export interface PersonalGoal {
  id: string;
  title: string;
  why: string;
  month: number | null; // 1..12
  done: boolean;
  created: string;
  steps: GoalStep[];
  target: GoalTarget | null;
  marks: Record<string, 1>;
}

export interface FocusSession {
  id: string;
  date: string;
  minutes: number;
  label?: string;
  completedAt: string;
}

export interface FocusState {
  sessions: FocusSession[];
  active: {
    startedAt: number;
    durationMin: number;
    label?: string;
    pausedRemainingSec?: number | null;
  } | null;
}

export interface WorkoutSet {
  id: string;
  reps?: number;
  weight?: number;
  distance?: number;
  timeMin?: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutLog {
  id: string;
  date: string;
  title: string;
  kind: WorkoutKind;
  muscleGroups: string[];
  exercises: WorkoutExercise[];
  notes?: string;
}

export interface JournalEntry {
  text: string;
  mood?: JournalMood;
  updatedAt: string;
}

export type PersonalWidgetId = "workout" | "water" | "habits" | "focus";
export type PersonalSectionId = "capture" | "widgets" | "week" | "tasks" | "heatmap";
export type BentoGridMode = "2col" | "4col" | "stack";

export interface TodayLayoutConfig {
  sectionOrder: PersonalSectionId[];
  hiddenSections: PersonalSectionId[];
  widgetOrder: PersonalWidgetId[];
  hiddenWidgets: PersonalWidgetId[];
  wideWebWidgets: PersonalWidgetId[];
  halfMobileWidgets: PersonalWidgetId[];
  gridMode: BentoGridMode;
}

export const DEFAULT_SECTION_ORDER: PersonalSectionId[] = [
  "capture",
  "widgets",
  "week",
  "tasks",
  "heatmap",
];

export const DEFAULT_WIDGET_ORDER: PersonalWidgetId[] = [
  "workout",
  "water",
  "habits",
  "focus",
];

export const SECTION_LABELS: Record<PersonalSectionId, string> = {
  capture: "Quick capture",
  widgets: "Interactive shelf",
  week: "Week strip",
  tasks: "Day schedule",
  heatmap: "Goal consistency",
};

export const WIDGET_LABELS: Record<PersonalWidgetId, string> = {
  workout: "Workout",
  water: "Water",
  habits: "Habits",
  focus: "Focus",
};

export function moveLayoutItem<T>(arr: T[], id: T, delta: -1 | 1): T[] {
  const idx = arr.indexOf(id);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= arr.length) return arr;
  const copy = [...arr];
  const [item] = copy.splice(idx, 1);
  copy.splice(nextIdx, 0, item);
  return copy;
}

export function placeLayoutItemBefore<T>(arr: T[], fromId: T, targetId: T): T[] {
  if (fromId === targetId) return arr;
  const fromIdx = arr.indexOf(fromId);
  const toIdx = arr.indexOf(targetId);
  if (fromIdx < 0 || toIdx < 0) return arr;
  const copy = [...arr];
  const [item] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, item);
  return copy;
}

export function toggleLayoutFlag<T>(arr: T[], id: T): T[] {
  return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
}

export function defaultTodayLayout(): TodayLayoutConfig {
  return {
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
    widgetOrder: [...DEFAULT_WIDGET_ORDER],
    hiddenWidgets: [],
    wideWebWidgets: [],
    halfMobileWidgets: ["habits", "focus"],
    gridMode: "2col",
  };
}

export interface PersonalProfile {
  name: string;
  unit: WaterUnit;
  waterTargetMl: number;
  waterGlassMl: number;
  waterQuickSizesMl: [number, number, number];
  weightUnit: WeightUnit;
  distUnit: DistUnit;
  focusLengths: [number, number, number];
  remindersEnabled: boolean;
  todayLayout: TodayLayoutConfig;
}

export interface PersonalPlannerState {
  v: number;
  updatedAt: string;
  profile: PersonalProfile;
  items: PlannerItem[];
  water: Record<string, WaterEntry[]>;
  habits: PersonalHabit[];
  goals: PersonalGoal[];
  focus: FocusState;
  workouts: WorkoutLog[];
  journal: Record<string, JournalEntry>;
}

export const OZ_TO_ML = 29.5735;
export const PLANNER_VERSION = 1;
const STORAGE_PREFIX = "droplet-personal-planner-v1:";

export const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Shoulders",
  "Arms",
  "Core",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Cardio",
  "Full Body",
] as const;

export const MOOD_OPTIONS: { id: JournalMood; label: string; color: string }[] = [
  { id: "great", label: "Great", color: "#059669" },
  { id: "good", label: "Good", color: "#10b981" },
  { id: "okay", label: "Okay", color: "#d97706" },
  { id: "low", label: "Low", color: "#f97316" },
  { id: "stressed", label: "Stressed", color: "#dc2626" },
];

export const JOURNAL_PROMPTS = [
  "What went well today?",
  "What is one thing you want to do better tomorrow?",
  "Who or what are you grateful for right now?",
  "What drained your energy, and what gave you energy?",
  "One small win worth remembering today:",
];

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return todayISO(dt);
}

export function parseISODate(dateISO: string): Date {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatShortDate(dateISO: string): string {
  return parseISODate(dateISO).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function formatDayLabel(dateISO: string): string {
  const t = todayISO();
  if (dateISO === t) return "Today";
  if (dateISO === addDaysISO(t, 1)) return "Tomorrow";
  if (dateISO === addDaysISO(t, -1)) return "Yesterday";
  return parseISODate(dateISO).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTimeMinutes(mins: number | null): string {
  if (mins === null || !Number.isFinite(mins)) return "";
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function blankPersonalState(name = ""): PersonalPlannerState {
  return {
    v: PLANNER_VERSION,
    updatedAt: new Date().toISOString(),
    profile: {
      name,
      unit: "ml",
      waterTargetMl: 2500,
      waterGlassMl: 250,
      waterQuickSizesMl: [250, 500, 750],
      weightUnit: "kg",
      distUnit: "km",
      focusLengths: [25, 50, 90],
      remindersEnabled: false,
      todayLayout: defaultTodayLayout(),
    },
    items: [],
    water: {},
    habits: [],
    goals: [],
    focus: { sessions: [], active: null },
    workouts: [],
    journal: {},
  };
}

function normalizeOrder<T extends string>(raw: unknown, defaults: readonly T[]): T[] {
  const valid = new Set<string>(defaults);
  const out: T[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && valid.has(item) && !out.includes(item as T)) {
        out.push(item as T);
      }
    }
  }
  for (const d of defaults) {
    if (!out.includes(d)) out.push(d);
  }
  return out;
}

function normalizeIdList<T extends string>(raw: unknown, allowed: readonly T[]): T[] {
  const valid = new Set<string>(allowed);
  const out: T[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && valid.has(item) && !out.includes(item as T)) {
        out.push(item as T);
      }
    }
  }
  return out;
}

export function normalizePersonalState(raw: unknown): PersonalPlannerState {
  const base = blankPersonalState();
  if (!raw || typeof raw !== "object") return base;
  const d = raw as Record<string, any>;
  const p = d.profile && typeof d.profile === "object" ? d.profile : {};
  const tl = p.todayLayout && typeof p.todayLayout === "object" ? p.todayLayout : null;

  base.updatedAt = typeof d.updatedAt === "string" ? d.updatedAt : base.updatedAt;
  base.profile = {
    name: typeof p.name === "string" ? p.name.slice(0, 60) : "",
    unit: p.unit === "oz" ? "oz" : "ml",
    waterTargetMl:
      Number.isFinite(Number(p.waterTargetMl)) && Number(p.waterTargetMl) >= 250
        ? Math.min(20000, Math.round(Number(p.waterTargetMl)))
        : 2500,
    waterGlassMl:
      Number.isFinite(Number(p.waterGlassMl)) && Number(p.waterGlassMl) >= 50
        ? Math.min(2000, Math.round(Number(p.waterGlassMl)))
        : 250,
    waterQuickSizesMl:
      Array.isArray(p.waterQuickSizesMl) && p.waterQuickSizesMl.length === 3
        ? [
            Math.max(50, Math.round(Number(p.waterQuickSizesMl[0]) || 250)),
            Math.max(50, Math.round(Number(p.waterQuickSizesMl[1]) || 500)),
            Math.max(50, Math.round(Number(p.waterQuickSizesMl[2]) || 750)),
          ]
        : [250, 500, 750],
    weightUnit: p.weightUnit === "lb" ? "lb" : "kg",
    distUnit: p.distUnit === "mi" ? "mi" : "km",
    focusLengths:
      Array.isArray(p.focusLengths) && p.focusLengths.length === 3
        ? [
            Math.max(5, Math.min(180, Math.round(Number(p.focusLengths[0]) || 25))),
            Math.max(5, Math.min(180, Math.round(Number(p.focusLengths[1]) || 50))),
            Math.max(5, Math.min(180, Math.round(Number(p.focusLengths[2]) || 90))),
          ]
        : [25, 50, 90],
    remindersEnabled: Boolean(p.remindersEnabled),
    todayLayout: tl
      ? {
          sectionOrder: normalizeOrder(tl.sectionOrder, DEFAULT_SECTION_ORDER),
          hiddenSections: normalizeIdList(tl.hiddenSections, DEFAULT_SECTION_ORDER),
          widgetOrder: normalizeOrder(tl.widgetOrder, DEFAULT_WIDGET_ORDER),
          hiddenWidgets: normalizeIdList(tl.hiddenWidgets, DEFAULT_WIDGET_ORDER),
          wideWebWidgets: normalizeIdList(tl.wideWebWidgets, DEFAULT_WIDGET_ORDER),
          halfMobileWidgets: Array.isArray(tl.halfMobileWidgets)
            ? normalizeIdList(tl.halfMobileWidgets, DEFAULT_WIDGET_ORDER)
            : ["habits", "focus"],
          gridMode:
            tl.gridMode === "4col" || tl.gridMode === "stack" ? tl.gridMode : "2col",
        }
      : defaultTodayLayout(),
  };

  base.items = Array.isArray(d.items) ? d.items.filter((x: any) => x && x.id && x.title) : [];
  base.water = d.water && typeof d.water === "object" ? d.water : {};
  base.habits = Array.isArray(d.habits) ? d.habits.filter((x: any) => x && x.id && x.name) : [];
  base.goals = Array.isArray(d.goals) ? d.goals.filter((x: any) => x && x.id && x.title) : [];
  base.focus = {
    sessions: Array.isArray(d.focus?.sessions) ? d.focus.sessions : [],
    active: d.focus?.active ?? null,
  };
  base.workouts = Array.isArray(d.workouts) ? d.workouts : [];
  base.journal = d.journal && typeof d.journal === "object" ? d.journal : {};
  return base;
}

// ── Scheduling & completion helpers ─────────────────────────────────────────

export function isItemScheduledOn(item: PlannerItem, dateISO: string): boolean {
  if (!item.date) return false;
  if (item.date === dateISO) return !(item.skip ?? []).includes(dateISO);
  const r = item.repeat;
  if (!r) return false;
  if (dateISO < item.date) return false;
  if (r.until && dateISO > r.until) return false;
  if ((item.skip ?? []).includes(dateISO)) return false;

  const start = parseISODate(item.date);
  const cur = parseISODate(dateISO);
  const every = Math.max(1, r.every ?? 1);
  const diffDays = Math.round((cur.getTime() - start.getTime()) / 86_400_000);

  if (r.freq === "day") return diffDays % every === 0;
  if (r.freq === "week") {
    const allowed = r.days && r.days.length > 0 ? r.days : [start.getDay()];
    if (!allowed.includes(cur.getDay())) return false;
    const diffWeeks = Math.floor(diffDays / 7);
    return diffWeeks % every === 0;
  }
  if (r.freq === "month") {
    const months = (cur.getFullYear() - start.getFullYear()) * 12 + (cur.getMonth() - start.getMonth());
    return months % every === 0 && cur.getDate() === start.getDate();
  }
  if (r.freq === "year") {
    const years = cur.getFullYear() - start.getFullYear();
    return years % every === 0 && cur.getMonth() === start.getMonth() && cur.getDate() === start.getDate();
  }
  return false;
}

export function isItemDoneOn(item: PlannerItem, dateISO: string): boolean {
  if (item.repeat) return Boolean(item.doneOn?.[dateISO]);
  return item.done;
}

export function toggleItemDoneOn(item: PlannerItem, dateISO: string): PlannerItem {
  if (item.repeat) {
    const nextDone = { ...(item.doneOn ?? {}) };
    if (nextDone[dateISO]) delete nextDone[dateISO];
    else nextDone[dateISO] = 1;
    return { ...item, doneOn: nextDone };
  }
  const done = !item.done;
  return { ...item, done, doneAt: done ? dateISO : null };
}

export function getItemsForDate(items: PlannerItem[], dateISO: string): PlannerItem[] {
  return items
    .filter((it) => isItemScheduledOn(it, dateISO))
    .sort((a, b) => {
      const ad = isItemDoneOn(a, dateISO) ? 1 : 0;
      const bd = isItemDoneOn(b, dateISO) ? 1 : 0;
      if (ad !== bd) return ad - bd;
      if (a.time !== null && b.time !== null) return a.time - b.time;
      if (a.time !== null) return -1;
      if (b.time !== null) return 1;
      return a.title.localeCompare(b.title);
    });
}

export function getOverdueItems(items: PlannerItem[], refDateISO = todayISO()): PlannerItem[] {
  return items
    .filter((it) => !it.repeat && !it.done && it.date && it.date < refDateISO)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

export function getBacklogItems(items: PlannerItem[]): PlannerItem[] {
  return items.filter((it) => !it.date && !it.done);
}

// ── Habits ───────────────────────────────────────────────────────────────────

export function isHabitDueOn(habit: PersonalHabit, dateISO: string): boolean {
  if (!habit.days || habit.days.length === 0) return true;
  return habit.days.includes(parseISODate(dateISO).getDay());
}

export function getHabitStreak(habit: PersonalHabit, refDateISO = todayISO()): number {
  let streak = 0;
  let cursor = refDateISO;
  for (let i = 0; i < 365; i++) {
    if (!isHabitDueOn(habit, cursor)) {
      cursor = addDaysISO(cursor, -1);
      continue;
    }
    if (habit.log?.[cursor]) {
      streak++;
      cursor = addDaysISO(cursor, -1);
    } else if (cursor === refDateISO) {
      // Allow today to still be unchecked without breaking yesterday's streak
      cursor = addDaysISO(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

// ── Water ────────────────────────────────────────────────────────────────────

export function getWaterTotalMl(water: Record<string, WaterEntry[]>, dateISO: string): number {
  return (water[dateISO] ?? []).reduce((sum, e) => sum + (Number(e.ml) || 0), 0);
}

export function formatWater(ml: number, unit: WaterUnit): string {
  if (unit === "oz") {
    return `${Math.round(ml / OZ_TO_ML)} oz`;
  }
  if (ml >= 1000) return `${(ml / 1000).toFixed(ml % 1000 === 0 ? 1 : 2)} L`;
  return `${Math.round(ml)} ml`;
}

// ── Summary helper for Droplet Homepage ──────────────────────────────────────

export function getTodayPersonalSummary(state: PersonalPlannerState, dateISO = todayISO()) {
  const dayTasks = getItemsForDate(state.items, dateISO);
  const doneTasks = dayTasks.filter((it) => isItemDoneOn(it, dateISO)).length;
  const dueHabits = state.habits.filter((h) => isHabitDueOn(h, dateISO));
  const doneHabits = dueHabits.filter((h) => Boolean(h.log?.[dateISO])).length;
  const activeGoals = state.goals.filter((g) => !g.done).length;
  const waterMl = getWaterTotalMl(state.water, dateISO);
  const focusMin = state.focus.sessions
    .filter((s) => s.date === dateISO)
    .reduce((sum, s) => sum + s.minutes, 0);
  const workoutsToday = state.workouts.filter((w) => w.date === dateISO).length;
  const hasJournal = Boolean(state.journal[dateISO]?.text?.trim());
  const overdueCount = getOverdueItems(state.items, dateISO).length;

  return {
    totalTasks: dayTasks.length,
    doneTasks,
    totalHabits: dueHabits.length,
    doneHabits,
    activeGoals,
    waterMl,
    waterTargetMl: state.profile.waterTargetMl,
    focusMin,
    workoutsToday,
    hasJournal,
    overdueCount,
  };
}

// ── Offline Single-Sentence Smart NLP Parser ─────────────────────────────────

export type ParsedAction =
  | { kind: "water"; ml: number; label: string }
  | { kind: "workout"; title: string; workoutKind: WorkoutKind; exerciseName: string; weight?: number; reps?: number; distance?: number; timeMin?: number; label: string }
  | { kind: "complete"; query: string; label: string }
  | { kind: "cancel"; query: string; label: string }
  | { kind: "task"; title: string; date: string | null; time: number | null; dur: number | null; repeat: RepeatRule | null; label: string };

const WEEKDAY_MAP: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
  apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
  aug: 7, august: 7, sep: 8, sept: 8, september: 8,
  oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
};

function nextWeekdayISO(targetDow: number, refISO: string): string {
  const cur = parseISODate(refISO).getDay();
  let delta = (targetDow - cur + 7) % 7;
  if (delta === 0) delta = 7;
  return addDaysISO(refISO, delta);
}

function parseSinglePhrase(raw: string, refISO: string, glassMl: number): ParsedAction | null {
  let s = raw.trim();
  if (!s) return null;

  // 1) Water intake: "drank 0.5 L water", "500ml water", "2 glasses", "16 oz water"
  const waterMatch = s.match(
    /(?:drank|drink|had|log)?\s*(\d+(?:\.\d+)?)\s*(l|liter|liters|litre|litres|ml|oz|glass|glasses|cup|cups)\b(?:\s+of)?(?:\s+water)?/i
  );
  if (waterMatch && (/water|hydrat|glass|cup/i.test(s) || /^(?:drank|drink|had)?\s*\d+(?:\.\d+)?\s*(l|ml|oz)\b/i.test(s))) {
    const val = parseFloat(waterMatch[1]);
    const u = waterMatch[2].toLowerCase();
    let ml = 250;
    if (u.startsWith("l")) ml = Math.round(val * 1000);
    else if (u === "ml") ml = Math.round(val);
    else if (u === "oz") ml = Math.round(val * OZ_TO_ML);
    else ml = Math.round(val * glassMl);
    if (ml > 0 && ml <= 10000) {
      return { kind: "water", ml, label: `Water · +${ml >= 1000 ? `${(ml / 1000).toFixed(1)} L` : `${ml} ml`}` };
    }
  }

  // 2) Cardio workout: "run 5 km 24:10", "walk 3 mi"
  const cardioMatch = s.match(/^(run|ran|jog|walk|cycle|bike|swim)\s+(\d+(?:\.\d+)?)\s*(km|mi|miles|m)\b(?:\s+(?:in\s+)?(\d+)(?::(\d{2}))?\s*(?:min|m)?)?/i);
  if (cardioMatch) {
    const verb = cardioMatch[1];
    const dist = parseFloat(cardioMatch[2]);
    const timeMin = cardioMatch[4]
      ? Number(cardioMatch[4]) + (cardioMatch[5] ? Math.round(Number(cardioMatch[5]) / 60) : 0)
      : undefined;
    const cap = verb.charAt(0).toUpperCase() + verb.slice(1).toLowerCase();
    return {
      kind: "workout",
      title: `${cap} ${dist}${cardioMatch[3].toLowerCase()}`,
      workoutKind: "cardio",
      exerciseName: cap,
      distance: dist,
      timeMin,
      label: `Workout · ${cap} ${dist} ${cardioMatch[3].toLowerCase()}${timeMin ? ` (${timeMin}m)` : ""}`,
    };
  }

  // 3) Strength workout: "bench 85 x 5", "squat 100kg x 8"
  const liftMatch = s.match(/^([a-z][a-z\s]{1,24}?)\s+(\d+(?:\.\d+)?)\s*(?:kg|lb|lbs)?\s*[x×]\s*(\d+)\b/i);
  if (liftMatch && !/\bat\b/i.test(liftMatch[1])) {
    const name = liftMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    const weight = parseFloat(liftMatch[2]);
    const reps = parseInt(liftMatch[3], 10);
    return {
      kind: "workout",
      title: `${name} workout`,
      workoutKind: "strength",
      exerciseName: name,
      weight,
      reps,
      label: `Workout · ${name} ${weight} × ${reps}`,
    };
  }

  // 4) Action commands: "gym done", "cancel dentist"
  const doneMatch = s.match(/^(.+?)\s+(?:done|finished|complete|completed)$/i);
  if (doneMatch && doneMatch[1].trim().length >= 2) {
    const q = doneMatch[1].trim();
    return { kind: "complete", query: q, label: `Mark done · "${q}"` };
  }
  const cancelMatch = s.match(/^(?:cancel|delete|remove)\s+(.+)$/i);
  if (cancelMatch && cancelMatch[1].trim().length >= 2) {
    const q = cancelMatch[1].trim();
    return { kind: "cancel", query: q, label: `Cancel · "${q}"` };
  }

  // 5) Scheduled / backlog task
  let date: string | null = refISO;
  let time: number | null = null;
  let dur: number | null = null;
  let repeat: RepeatRule | null = null;

  // Backlog marker
  if (/\b(?:later|someday|backlog)\b/i.test(s)) {
    date = null;
    s = s.replace(/\b(?:later|someday|backlog)\b/gi, "");
  }

  // Repeats
  if (/\b(?:every\s+day|daily)\b/i.test(s)) {
    repeat = { freq: "day" };
    s = s.replace(/\b(?:every\s+day|daily)\b/gi, "");
  } else if (/\bweekly\b/i.test(s)) {
    repeat = { freq: "week" };
    s = s.replace(/\bweekly\b/gi, "");
  } else if (/\bmonthly\b/i.test(s)) {
    repeat = { freq: "month" };
    s = s.replace(/\bmonthly\b/gi, "");
  } else {
    const everyDayMatch = s.match(/\bevery\s+(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i);
    if (everyDayMatch) {
      const dow = WEEKDAY_MAP[everyDayMatch[1].toLowerCase()];
      repeat = { freq: "week", days: [dow] };
      date = nextWeekdayISO(dow, refISO);
      s = s.replace(everyDayMatch[0], "");
    }
  }

  // Explicit dates: tomorrow, today, month day, weekday
  if (/\btomorrow\b/i.test(s)) {
    date = addDaysISO(refISO, 1);
    s = s.replace(/\btomorrow\b/gi, "");
  } else if (/\btoday\b/i.test(s)) {
    date = refISO;
    s = s.replace(/\btoday\b/gi, "");
  } else {
    const mdMatch = s.match(/\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b/i);
    if (mdMatch) {
      const mon = MONTH_MAP[mdMatch[1].toLowerCase()];
      const day = Number(mdMatch[2]);
      const base = parseISODate(refISO);
      const yr = mon < base.getMonth() ? base.getFullYear() + 1 : base.getFullYear();
      date = todayISO(new Date(yr, mon, day));
      s = s.replace(mdMatch[0], "");
    } else {
      const wdMatch = s.match(/\b(?:on\s+)?(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i);
      if (wdMatch) {
        const dow = WEEKDAY_MAP[wdMatch[1].toLowerCase()];
        date = nextWeekdayISO(dow, refISO);
        s = s.replace(wdMatch[0], "");
      }
    }
  }

  // Duration: "for 45 min", "for 2h"
  const durMatch = s.match(/\bfor\s+(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b/i);
  if (durMatch) {
    const val = parseFloat(durMatch[1]);
    dur = durMatch[2].toLowerCase().startsWith("h") ? Math.round(val * 60) : Math.round(val);
    s = s.replace(durMatch[0], "");
  }

  // Time: "at 8", "at 2:30pm", "14:00", "9-11"
  const rangeMatch = s.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*-\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (rangeMatch) {
    let sh = Number(rangeMatch[1]);
    const sm = Number(rangeMatch[2] || 0);
    let eh = Number(rangeMatch[4]);
    const em = Number(rangeMatch[5] || 0);
    const sfx = (rangeMatch[3] || rangeMatch[6] || "").toLowerCase();
    if (sfx === "pm" && sh < 12) sh += 12;
    if (sfx === "am" && sh === 12) sh = 0;
    if (rangeMatch[6]?.toLowerCase() === "pm" && eh < 12) eh += 12;
    else if (!rangeMatch[6] && sfx === "pm" && eh < 12) eh += 12;
    time = sh * 60 + sm;
    if (eh * 60 + em > time) dur = eh * 60 + em - time;
    s = s.replace(rangeMatch[0], "");
  } else {
    const timeMatch = s.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i) || s.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i) || s.match(/\b(\d{1,2})\s*(am|pm)\b/i);
    if (timeMatch) {
      let h = Number(timeMatch[1]);
      let m = 0;
      let sfx = "";
      if (timeMatch.length === 4 && timeMatch[2] !== undefined && !/am|pm/i.test(timeMatch[2])) {
        m = Number(timeMatch[2] || 0);
        sfx = (timeMatch[3] || "").toLowerCase();
      } else if (timeMatch.length === 3) {
        sfx = (timeMatch[2] || "").toLowerCase();
      }
      if (sfx === "pm" && h < 12) h += 12;
      if (sfx === "am" && h === 12) h = 0;
      if (h >= 0 && h < 24 && m >= 0 && m < 60) {
        time = h * 60 + m;
        s = s.replace(timeMatch[0], "");
      }
    }
  }

  const title = s
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "")
    .trim();
  if (!title) return null;

  const bits = [title];
  if (!date) bits.push("Later");
  else if (date !== refISO) bits.push(formatDayLabel(date));
  if (time !== null) bits.push(formatTimeMinutes(time));
  if (dur !== null) bits.push(`${dur}m`);
  if (repeat) bits.push(`every ${repeat.freq}`);
  return { kind: "task", title, date, time, dur, repeat, label: bits.join(" · ") };
}

export function parseSmartInput(input: string, refISO = todayISO(), glassMl = 250): ParsedAction[] {
  const parts = input
    .split(/\s*,\s*|\s*;\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: ParsedAction[] = [];
  for (const part of parts) {
    const parsed = parseSinglePhrase(part, refISO, glassMl);
    if (parsed) out.push(parsed);
  }
  return out;
}

export function applyParsedActions(
  state: PersonalPlannerState,
  actions: ParsedAction[],
  refISO = todayISO()
): { next: PersonalPlannerState; summary: string } {
  let next: PersonalPlannerState = {
    ...state,
    items: [...state.items],
    water: { ...state.water },
    workouts: [...state.workouts],
    updatedAt: new Date().toISOString(),
  };
  const notes: string[] = [];

  for (const a of actions) {
    if (a.kind === "water") {
      const list = [...(next.water[refISO] ?? [])];
      list.push({ id: uid(), ml: a.ml, at: new Date().toISOString() });
      next.water[refISO] = list;
      notes.push(`+${formatWater(a.ml, state.profile.unit)} water`);
    } else if (a.kind === "workout") {
      next.workouts.unshift({
        id: uid(),
        date: refISO,
        title: a.title,
        kind: a.workoutKind,
        muscleGroups: a.workoutKind === "cardio" ? ["Cardio"] : ["Full Body"],
        exercises: [
          {
            id: uid(),
            name: a.exerciseName,
            sets: [
              {
                id: uid(),
                weight: a.weight,
                reps: a.reps,
                distance: a.distance,
                timeMin: a.timeMin,
              },
            ],
          },
        ],
      });
      notes.push(`Logged ${a.title}`);
    } else if (a.kind === "complete") {
      const q = a.query.toLowerCase();
      const idx = next.items.findIndex((it) => it.title.toLowerCase().includes(q) && !isItemDoneOn(it, refISO));
      if (idx >= 0) {
        next.items[idx] = toggleItemDoneOn(next.items[idx], refISO);
        notes.push(`Completed "${next.items[idx].title}"`);
      } else {
        notes.push(`Couldn't find "${a.query}"`);
      }
    } else if (a.kind === "cancel") {
      const q = a.query.toLowerCase();
      const before = next.items.length;
      next.items = next.items.filter((it) => !it.title.toLowerCase().includes(q));
      notes.push(next.items.length < before ? `Removed "${a.query}"` : `Couldn't find "${a.query}"`);
    } else if (a.kind === "task") {
      next.items.push({
        id: uid(),
        title: a.title,
        date: a.date,
        time: a.time,
        dur: a.dur,
        repeat: a.repeat,
        done: false,
      });
      notes.push(`Added "${a.title}"`);
    }
  }

  return { next, summary: notes.join(" · ") || "Nothing added" };
}

// ── Export helpers (.ics & JSON) ─────────────────────────────────────────────

export function buildIcsExport(items: PlannerItem[]): string {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Droplet//Personal Planner//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const it of items) {
    if (!it.date) continue;
    const d = it.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${it.id}@droplet.app`);
    lines.push(`SUMMARY:${esc(it.title)}`);
    if (it.time !== null) {
      const sh = String(Math.floor(it.time / 60)).padStart(2, "0");
      const sm = String(it.time % 60).padStart(2, "0");
      const endMins = it.time + (it.dur ?? 30);
      const eh = String(Math.floor(endMins / 60) % 24).padStart(2, "0");
      const em = String(endMins % 60).padStart(2, "0");
      lines.push(`DTSTART:${d}T${sh}${sm}00`);
      lines.push(`DTEND:${d}T${eh}${em}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`);
      lines.push(`DTEND;VALUE=DATE:${addDaysISO(it.date, 1).replace(/-/g, "")}`);
    }
    if (it.note) lines.push(`DESCRIPTION:${esc(it.note)}`);
    if (it.repeat) {
      const map = { day: "DAILY", week: "WEEKLY", month: "MONTHLY", year: "YEARLY" };
      lines.push(`RRULE:FREQ=${map[it.repeat.freq]}`);
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// ── Local cache + Supabase cloud sync ────────────────────────────────────────

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

export function loadLocalPersonalState(userId: string): PersonalPlannerState {
  if (typeof window === "undefined") return blankPersonalState();
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return blankPersonalState();
    return normalizePersonalState(JSON.parse(raw));
  } catch {
    return blankPersonalState();
  }
}

export function saveLocalPersonalState(userId: string, state: PersonalPlannerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
}

export type SyncStatus = "idle" | "syncing" | "synced" | "local-only" | "error";

export async function pullPersonalStateFromCloud(
  userId: string
): Promise<{ state: PersonalPlannerState; status: SyncStatus }> {
  const local = loadLocalPersonalState(userId);
  try {
    const { data, error } = await (supabase as any)
      .from("personal_planner_state")
      .select("state, updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      // Table not migrated yet — stay smoothly on local cache
      if (error.code === "42P01" || error.code === "PGRST205") {
        return { state: local, status: "local-only" };
      }
      return { state: local, status: "error" };
    }
    if (!data) {
      return { state: local, status: "synced" };
    }

    const remote = normalizePersonalState({
      ...(data.state ?? {}),
      updatedAt: data.updated_at ?? data.state?.updatedAt,
    });

    const localMs = Date.parse(local.updatedAt || "0") || 0;
    const remoteMs = Date.parse(remote.updatedAt || "0") || 0;
    const hasLocalContent =
      local.items.length > 0 ||
      local.habits.length > 0 ||
      local.goals.length > 0 ||
      Object.keys(local.water).length > 0 ||
      local.workouts.length > 0 ||
      Object.keys(local.journal).length > 0;

    if (remoteMs >= localMs || !hasLocalContent) {
      saveLocalPersonalState(userId, remote);
      return { state: remote, status: "synced" };
    }
    return { state: local, status: "synced" };
  } catch {
    return { state: local, status: "local-only" };
  }
}

export async function pushPersonalStateToCloud(
  userId: string,
  state: PersonalPlannerState
): Promise<SyncStatus> {
  saveLocalPersonalState(userId, state);
  try {
    const { error } = await (supabase as any)
      .from("personal_planner_state")
      .upsert(
        {
          user_id: userId,
          state,
          updated_at: state.updatedAt || new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") return "local-only";
      return "error";
    }
    return "synced";
  } catch {
    return "error";
  }
}
