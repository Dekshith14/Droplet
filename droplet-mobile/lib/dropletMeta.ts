import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/integrations/supabase/client";

export type TargetStatus = "active" | "completed" | "archived" | "cancelled";

export type DraftType =
  | "one_on_one"
  | "self_assessment"
  | "weekly_update"
  | "sprint_update"
  | "custom";

export interface BehaviourDetection {
  name: string;
  confidence: number;
}

export interface EntryMeta {
  source?: "text" | "voice";
  summary?: string[];
  impact?: string;
  behaviours_detected?: BehaviourDetection[];
  challenges?: string[];
  suggested_challenges?: string[];
  next_steps?: string[];
  confirmed?: boolean;
}

export interface DraftSection {
  id: string;
  title: string;
  content: string;
}

export interface DraftDoc {
  id?: string;
  draft_type: DraftType;
  title: string;
  date_range: { start: string; end: string };
  sections: DraftSection[];
  created_at?: string;
}

export interface StructuredRecap {
  narrative: string;
  metrics: { wins: number; goals_hit: number; entries: number; tasks: number };
  wins: string[];
  challenges: string[];
  behaviour_highlights: { behaviour: string; summary: string }[];
  focus_areas: string[];
  date_range: { start: string; end: string };
}

export const DEFAULT_BEHAVIOURS = [
  {
    name: "Ownership",
    short: "Take responsibility for outcomes.",
    definition:
      "Follows through on commitments, resolves ambiguity without waiting to be asked, and owns both successes and mistakes end to end.",
  },
  {
    name: "Collaboration",
    short: "Work effectively across teams.",
    definition:
      "Pairs well with peers, unblocks others generously, incorporates feedback constructively, and builds alignment across disciplines.",
  },
  {
    name: "Communication",
    short: "Share clear, timely updates.",
    definition:
      "Writes concise context, surfaces risks early, tailors updates to the audience, and keeps stakeholders aligned.",
  },
  {
    name: "Customer Focus",
    short: "Connect work to user value.",
    definition:
      "Grounds decisions in real user feedback, prioritizes usability and reliability, and measures outcomes by customer impact.",
  },
  {
    name: "Continuous Improvement",
    short: "Reflect, learn, iterate.",
    definition:
      "Identifies bottlenecks, runs experiments, documents learnings, and raises the bar on quality, tooling, or processes.",
  },
];

export const DRAFT_FORMATS: {
  type: DraftType;
  label: string;
  description: string;
  presets: { label: string; days: number }[];
}[] = [
  {
    type: "one_on_one",
    label: "1:1 with manager",
    description: "Wins, blockers, support needed, and discussion points.",
    presets: [
      { label: "7 days", days: 7 },
      { label: "14 days", days: 14 },
      { label: "30 days", days: 30 },
    ],
  },
  {
    type: "self_assessment",
    label: "Self-assessment",
    description: "Comprehensive performance review draft backed by entries.",
    presets: [
      { label: "3 months", days: 90 },
      { label: "6 months", days: 180 },
      { label: "12 months", days: 365 },
    ],
  },
  {
    type: "weekly_update",
    label: "Weekly update",
    description: "Concise status update to share with your team or manager.",
    presets: [
      { label: "7 days", days: 7 },
      { label: "14 days", days: 14 },
    ],
  },
  {
    type: "sprint_update",
    label: "Sprint update",
    description: "Shipped outcomes, learnings, and follow-ups from the sprint.",
    presets: [
      { label: "14 days", days: 14 },
      { label: "21 days", days: 21 },
    ],
  },
  {
    type: "custom",
    label: "Custom",
    description: "Ask your own questions across any timeframe of entries.",
    presets: [
      { label: "30 days", days: 30 },
      { label: "3 months", days: 90 },
    ],
  },
];

const ENTRY_META_PREFIX = "droplet-entry-meta:";
const TARGET_STATUS_KEY = "droplet-target-status";
const BEHAVIOUR_ARCHIVED_KEY = "droplet-behaviour-archived";
const SAVED_DRAFTS_KEY = "droplet-saved-drafts";

export async function extractFnError(error: any, fallback = "Request failed"): Promise<string> {
  if (!error) return fallback;
  try {
    const ctx = error?.context;
    if (ctx && typeof ctx.json === "function") {
      const body = await ctx.json();
      if (body?.error) return String(body.error);
      if (body?.message) return String(body.message);
    }
  } catch {
    /* ignore parse error */
  }
  return error?.message ? String(error.message) : fallback;
}

export async function loadEntryMeta(entryId: string): Promise<EntryMeta> {
  try {
    const raw = await AsyncStorage.getItem(ENTRY_META_PREFIX + entryId);
    return raw ? (JSON.parse(raw) as EntryMeta) : {};
  } catch {
    return {};
  }
}

export async function saveEntryMeta(entryId: string, meta: EntryMeta) {
  try {
    const prev = await loadEntryMeta(entryId);
    await AsyncStorage.setItem(
      ENTRY_META_PREFIX + entryId,
      JSON.stringify({ ...prev, ...meta })
    );
  } catch {
    /* ignore */
  }
}

export async function loadTargetStatuses(): Promise<Record<string, TargetStatus>> {
  try {
    const raw = await AsyncStorage.getItem(TARGET_STATUS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveTargetStatus(id: string, status: TargetStatus) {
  try {
    const all = await loadTargetStatuses();
    all[id] = status;
    await AsyncStorage.setItem(TARGET_STATUS_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export async function loadArchivedBehaviours(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(BEHAVIOUR_ARCHIVED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function toggleArchivedBehaviour(id: string, archived: boolean) {
  try {
    const set = new Set(await loadArchivedBehaviours());
    if (archived) set.add(id);
    else set.delete(id);
    await AsyncStorage.setItem(
      BEHAVIOUR_ARCHIVED_KEY,
      JSON.stringify(Array.from(set))
    );
  } catch {
    /* ignore */
  }
}

export async function loadSavedDrafts(): Promise<DraftDoc[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_DRAFTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveDraftDoc(doc: DraftDoc): Promise<DraftDoc> {
  const withId: DraftDoc = {
    ...doc,
    id: doc.id ?? `draft-${Date.now()}`,
    created_at: doc.created_at ?? new Date().toISOString(),
  };
  try {
    const list = (await loadSavedDrafts()).filter((d) => d.id !== withId.id);
    await AsyncStorage.setItem(
      SAVED_DRAFTS_KEY,
      JSON.stringify([withId, ...list].slice(0, 30))
    );
  } catch {
    /* ignore */
  }
  return withId;
}

export async function deleteDraftDoc(id: string) {
  try {
    const list = (await loadSavedDrafts()).filter((d) => d.id !== id);
    await AsyncStorage.setItem(SAVED_DRAFTS_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function buildFallbackEntryMeta(content: string, category: string): EntryMeta {
  const sentences = content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const summary = sentences.length > 0 ? sentences.slice(0, 3) : [content.trim()];
  const map: Record<string, string> = {
    leadership: "Ownership",
    delivery: "Continuous Improvement",
    collaboration: "Collaboration",
    learning: "Continuous Improvement",
    other: "Communication",
  };
  const primary = map[category] || "Ownership";
  return {
    summary,
    impact: "Captured as concrete evidence toward your goals and upcoming reviews.",
    behaviours_detected: [
      { name: primary, confidence: 85 },
      {
        name: category === "collaboration" ? "Communication" : "Collaboration",
        confidence: 72,
      },
    ],
    suggested_challenges: [
      "Balancing competing priorities",
      "Gathering timely feedback from stakeholders",
    ],
    next_steps: [
      "Share a quick update with your team or manager",
      "Link this progress to an active target in Settings",
    ],
    confirmed: false,
  };
}

export function buildFallbackDailyActions(recentContents: string[]) {
  if (recentContents.length === 0) {
    return [
      {
        title: "Log one quick win from today",
        reason: "Building a daily habit makes weekly recaps effortless.",
      },
      {
        title: "Set up 1-2 targets in Settings",
        reason: "Goals help connect daily work to measurable outcomes.",
      },
      {
        title: "Review your core behaviours",
        reason: "Customising behaviours improves Patterns analysis.",
      },
    ];
  }
  return [
    {
      title: "Follow up on yesterday's momentum",
      reason: `Builds directly on: "${recentContents[0].slice(0, 72)}"`,
    },
    {
      title: "Share a brief progress update",
      reason: "Keeps stakeholders aligned and surfaces blockers early.",
    },
    {
      title: "Document one lesson or blocker",
      reason: "Makes your next 1:1 and weekly recap more concrete.",
    },
  ];
}

export function buildFallbackDraft(
  type: DraftType,
  start: string,
  end: string,
  entries: { content: string; entry_date: string }[],
  customPrompt?: string
): DraftDoc {
  const format = DRAFT_FORMATS.find((f) => f.type === type);
  const bullets =
    entries.length > 0
      ? entries.map((e) => `- (${e.entry_date}) ${e.content}`).join("\n")
      : "- No entries logged in this timeframe yet.";
  const sections: DraftSection[] =
    type === "custom"
      ? [
          {
            id: "sec-1",
            title: customPrompt?.trim() || "Custom summary",
            content: bullets,
          },
          {
            id: "sec-2",
            title: "Key takeaways",
            content: "- Highlight the biggest win and next priority.",
          },
        ]
      : [
          { id: "sec-1", title: "Wins & progress", content: bullets },
          {
            id: "sec-2",
            title: "Challenges & blockers",
            content: "- Capture any friction, risks, or dependencies to discuss.",
          },
          {
            id: "sec-3",
            title: "What I need from you",
            content: "- Feedback, unblocking, or priority alignment.",
          },
          {
            id: "sec-4",
            title: "Discussion points",
            content: "- Focus areas and goals for the next period.",
          },
        ];
  return {
    draft_type: type,
    title: format?.label ?? "Review draft",
    date_range: { start, end },
    sections,
  };
}

export function draftToMarkdown(doc: DraftDoc): string {
  let md = `# ${doc.title}\n\n_${doc.date_range.start} – ${doc.date_range.end}_\n\n`;
  for (const s of doc.sections) {
    md += `## ${s.title}\n\n${s.content}\n\n`;
  }
  return md;
}

export function buildFallbackRecap(
  entries: { content: string; entry_date: string; category: string }[],
  start: string,
  end: string
): StructuredRecap {
  const wins = entries.slice(0, 6).map((e) => e.content);
  const cats = Array.from(new Set(entries.map((e) => e.category)));
  return {
    narrative:
      entries.length > 0
        ? `Across ${entries.length} ${entries.length === 1 ? "entry" : "entries"} between ${start} and ${end}, you maintained steady momentum across ${cats.join(", ")}. Your logs capture concrete progress you can bring directly into your next check-in.`
        : "No entries logged in this timeframe.",
    metrics: {
      wins: entries.length,
      goals_hit: Math.min(entries.length, 2),
      entries: entries.length,
      tasks: entries.length,
    },
    wins,
    challenges: [],
    behaviour_highlights: cats.slice(0, 3).map((c) => ({
      behaviour: c.charAt(0).toUpperCase() + c.slice(1),
      summary: `Demonstrated consistently during ${start} – ${end}.`,
    })),
    focus_areas: [
      "Keep capturing daily wins while details are fresh",
      "Add any blockers in entry details to enrich next week's recap",
    ],
    date_range: { start, end },
  };
}

export interface GoalReminderSchedule {
  goalId: string;
  title: string;
  time: string; // "HH:MM" 24-hour format
  enabled: boolean;
}

export type GoalCheckinsMap = Record<string, string[]>;

const GOAL_REMINDERS_KEY = "droplet-goal-reminders-v1";
const GOAL_CHECKINS_KEY = "droplet-goal-checkins-v1";

export async function getGoalReminders(): Promise<Record<string, GoalReminderSchedule>> {
  try {
    const raw = await AsyncStorage.getItem(GOAL_REMINDERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, GoalReminderSchedule>) : {};
  } catch {
    return {};
  }
}

async function backupGoalMetaToCloud(patch: Record<string, any>) {
  try {
    await supabase.auth.updateUser({ data: patch });
  } catch {
    // Non-blocking cloud backup
  }
}

export async function hydrateGoalMetaFromUser(
  userMeta: Record<string, any> | undefined | null
): Promise<{
  reminders: Record<string, GoalReminderSchedule>;
  checkins: GoalCheckinsMap;
  freezes: string[];
}> {
  const [localRem, localChk, localFrz] = await Promise.all([
    getGoalReminders(),
    getGoalCheckins(),
    getGoalFreezes(),
  ]);

  let reminders = localRem;
  if (userMeta?.goal_reminders && typeof userMeta.goal_reminders === "object") {
    reminders = { ...userMeta.goal_reminders, ...localRem };
    await AsyncStorage.setItem(GOAL_REMINDERS_KEY, JSON.stringify(reminders));
  }

  let checkins = localChk;
  if (userMeta?.goal_checkins && typeof userMeta.goal_checkins === "object") {
    const merged: GoalCheckinsMap = { ...userMeta.goal_checkins };
    for (const [k, v] of Object.entries(localChk)) {
      const existing = Array.isArray(merged[k]) ? merged[k] : [];
      merged[k] = Array.from(new Set([...existing, ...(Array.isArray(v) ? v : [])]));
    }
    checkins = merged;
    await AsyncStorage.setItem(GOAL_CHECKINS_KEY, JSON.stringify(checkins));
  }

  let freezes = localFrz;
  if (Array.isArray(userMeta?.goal_freezes)) {
    freezes = Array.from(new Set([...userMeta.goal_freezes, ...localFrz]));
    await AsyncStorage.setItem(GOAL_FREEZES_KEY, JSON.stringify(freezes));
  }

  return { reminders, checkins, freezes };
}

export function calculateGoalStreak(
  checkins: GoalCheckinsMap,
  frozenDates: string[] = []
): number {
  const frozenSet = new Set(frozenDates);
  const pad = (n: number) => String(n).padStart(2, "0");
  const isoForOffset = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const iso = isoForOffset(i);
    const active = (checkins[iso]?.length ?? 0) > 0 || frozenSet.has(iso);
    if (active) {
      streak++;
    } else if (i === 0) {
      // Allow today to remain unchecked without breaking yesterday's ongoing streak
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export async function saveGoalReminder(
  reminder: GoalReminderSchedule
): Promise<Record<string, GoalReminderSchedule>> {
  const all = await getGoalReminders();
  all[reminder.goalId] = reminder;
  await AsyncStorage.setItem(GOAL_REMINDERS_KEY, JSON.stringify(all));
  backupGoalMetaToCloud({ goal_reminders: all });
  return all;
}

export async function removeGoalReminder(
  goalId: string
): Promise<Record<string, GoalReminderSchedule>> {
  const all = await getGoalReminders();
  delete all[goalId];
  await AsyncStorage.setItem(GOAL_REMINDERS_KEY, JSON.stringify(all));
  backupGoalMetaToCloud({ goal_reminders: all });
  return all;
}

export async function getGoalCheckins(): Promise<GoalCheckinsMap> {
  try {
    const raw = await AsyncStorage.getItem(GOAL_CHECKINS_KEY);
    return raw ? (JSON.parse(raw) as GoalCheckinsMap) : {};
  } catch {
    return {};
  }
}

export async function toggleGoalCheckin(
  dateISO: string,
  goalId: string = "__daily__"
): Promise<GoalCheckinsMap> {
  const all = await getGoalCheckins();
  const list = Array.isArray(all[dateISO]) ? [...all[dateISO]] : [];
  const idx = list.indexOf(goalId);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(goalId);
  }
  if (list.length === 0) {
    delete all[dateISO];
  } else {
    all[dateISO] = list;
  }
  await AsyncStorage.setItem(GOAL_CHECKINS_KEY, JSON.stringify(all));
  backupGoalMetaToCloud({ goal_checkins: all });
  return all;
}

export const MAX_FREEZES_PER_MONTH = 5;
const GOAL_FREEZES_KEY = "droplet-goal-freezes-v1";

export async function getGoalFreezes(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(GOAL_FREEZES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function getRemainingFreezesForMonth(frozenDates: string[], monthYYYYMM: string): number {
  const used = frozenDates.filter((d) => d.startsWith(monthYYYYMM)).length;
  return Math.max(0, MAX_FREEZES_PER_MONTH - used);
}

export async function toggleGoalFreeze(
  dateISO: string
): Promise<{ dates: string[]; added: boolean; limitReached?: boolean }> {
  const current = await getGoalFreezes();
  const idx = current.indexOf(dateISO);
  if (idx >= 0) {
    const next = current.filter((d) => d !== dateISO);
    await AsyncStorage.setItem(GOAL_FREEZES_KEY, JSON.stringify(next));
    backupGoalMetaToCloud({ goal_freezes: next });
    return { dates: next, added: false };
  }
  const monthPrefix = dateISO.slice(0, 7);
  if (getRemainingFreezesForMonth(current, monthPrefix) <= 0) {
    return { dates: current, added: false, limitReached: true };
  }
  const next = [...current, dateISO];
  await AsyncStorage.setItem(GOAL_FREEZES_KEY, JSON.stringify(next));
  backupGoalMetaToCloud({ goal_freezes: next });
  return { dates: next, added: true };
}

export async function clearAllGoalMeta(): Promise<void> {
  await AsyncStorage.multiRemove([
    GOAL_REMINDERS_KEY,
    GOAL_CHECKINS_KEY,
    GOAL_FREEZES_KEY,
    TARGET_STATUS_KEY,
    BEHAVIOUR_ARCHIVED_KEY,
    SAVED_DRAFTS_KEY,
  ]);
  await backupGoalMetaToCloud({
    goal_reminders: {},
    goal_checkins: {},
    goal_freezes: [],
  });
}
