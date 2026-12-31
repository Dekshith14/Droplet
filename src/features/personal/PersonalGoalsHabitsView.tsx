import { useEffect, useState } from "react";
import { Bell, Check, ChevronDown, ChevronUp, Flame, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { Switch } from "@/components/ui/switch";
import {
  getGoalReminders,
  hydrateGoalMetaFromUser,
  removeGoalReminder,
  saveGoalReminder,
  type GoalReminderSchedule,
} from "@/lib/dropletMeta";
import { requestWebNotificationPermission, sendTestWebNotification } from "@/lib/notifications";
import {
  addDaysISO,
  getHabitStreak,
  isHabitDueOn,
  todayISO,
  uid,
  type PersonalPlannerState,
} from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
}

const DOW_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function PersonalGoalsHabitsView({ state, update }: Props) {
  const { user } = useAuth();
  const today = todayISO();
  const [habitName, setHabitName] = useState("");
  const [habitDays, setHabitDays] = useState<number[]>([]);

  const [goalTitle, setGoalTitle] = useState("");
  const [goalWhy, setGoalWhy] = useState("");
  const [goalMonth, setGoalMonth] = useState<string>("");
  const [goalTargetN, setGoalTargetN] = useState("");
  const [goalTargetUnit, setGoalTargetUnit] = useState("");
  const [openGoalId, setOpenGoalId] = useState<string | null>(null);
  const [stepDraft, setStepDraft] = useState<Record<string, string>>({});

  // Daily goal & habit reminders (moved from Professional)
  const [reminders, setReminders] = useState<Record<string, GoalReminderSchedule>>(() => getGoalReminders());
  const [newRemTitle, setNewRemTitle] = useState("Daily goal check-in");
  const [newRemTime, setNewRemTime] = useState("19:00");

  useEffect(() => {
    if (!user?.user_metadata) return;
    const { reminders: r } = hydrateGoalMetaFromUser(user.user_metadata);
    setReminders(r);
  }, [user?.id, user?.user_metadata]);

  async function savePersonalReminder(e: React.FormEvent) {
    e.preventDefault();
    const title = newRemTitle.trim() || "Daily goal check-in";
    const time = /^\d{2}:\d{2}$/.test(newRemTime) ? newRemTime : "19:00";
    const schedule: GoalReminderSchedule = {
      goalId: uid(),
      title,
      time,
      enabled: true,
    };
    setReminders(saveGoalReminder(schedule));
    const granted = await requestWebNotificationPermission();
    toast.success(
      granted
        ? `Reminder set for ${time} (10m/5m/2m/1m & at time)`
        : `Reminder saved for ${time} — allow browser notifications to alert`
    );
  }

  function toggleReminder(r: GoalReminderSchedule) {
    setReminders(saveGoalReminder({ ...r, enabled: !r.enabled }));
  }

  function deleteReminder(goalId: string) {
    setReminders(removeGoalReminder(goalId));
    toast.success("Reminder removed");
  }

  function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!habitName.trim()) return;
    update((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: uid(),
          name: habitName.trim(),
          days: [...habitDays].sort(),
          created: today,
          log: {},
        },
      ],
    }));
    setHabitName("");
    setHabitDays([]);
    toast.success("Habit added");
  }

  function toggleHabitToday(habitId: string, dateISO = today) {
    update((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const log = { ...(h.log ?? {}) };
        if (log[dateISO]) delete log[dateISO];
        else log[dateISO] = 1;
        return { ...h, log };
      }),
    }));
  }

  function addGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const n = Number(goalTargetN);
    update((prev) => ({
      ...prev,
      goals: [
        {
          id: uid(),
          title: goalTitle.trim(),
          why: goalWhy.trim(),
          month: goalMonth ? Number(goalMonth) : null,
          done: false,
          created: today,
          steps: [],
          target: n > 0 ? { n, unit: goalTargetUnit.trim() || "units", have: 0 } : null,
          marks: {},
        },
        ...prev.goals,
      ],
    }));
    setGoalTitle("");
    setGoalWhy("");
    setGoalMonth("");
    setGoalTargetN("");
    setGoalTargetUnit("");
    toast.success("Goal created");
  }

  function addGoalStep(goalId: string) {
    const txt = (stepDraft[goalId] ?? "").trim();
    if (!txt) return;
    update((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, steps: [...g.steps, { id: uid(), text: txt, done: false }] }
          : g
      ),
    }));
    setStepDraft((p) => ({ ...p, [goalId]: "" }));
  }

  const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
  const reminderList = Object.values(reminders);

  return (
    <div className="space-y-8">
      {/* ── DAILY REMINDERS (Moved from Professional) ────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/14 text-primary">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-foreground">Reminders</h2>
              <p className="text-xs text-muted-foreground">
                Alerts 10m, 5m, 2m, 1m before & at start time
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              const ok = await sendTestWebNotification();
              if (ok) toast.success("Test notification triggered");
              else toast.error("Enable notifications in your browser settings");
            }}
            className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-primary hover:border-primary/40 tap"
          >
            <Bell className="h-3.5 w-3.5" /> Test alert
          </button>
        </div>

        <form onSubmit={savePersonalReminder} className="glass-panel flex flex-wrap items-center gap-2 rounded-2xl p-3.5">
          <input
            type="text"
            value={newRemTitle}
            onChange={(e) => setNewRemTitle(e.target.value)}
            placeholder="Reminder label (e.g. Evening workout)"
            className="h-9 min-w-[160px] flex-1 rounded-xl border border-border bg-background px-3 text-xs focus:border-primary focus:outline-none"
          />
          <input
            type="time"
            value={newRemTime}
            onChange={(e) => setNewRemTime(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-2.5 text-xs tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:opacity-90 tap"
          >
            <Plus className="h-3.5 w-3.5" /> Set reminder
          </button>
        </form>

        {reminderList.length > 0 && (
          <div className="space-y-2">
            {reminderList.map((r) => (
              <div
                key={r.goalId}
                className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{r.title}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Daily at {r.time} · 10m / 5m / 2m / 1m heads-up
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={r.enabled} onCheckedChange={() => toggleReminder(r)} />
                  <button
                    type="button"
                    onClick={() => deleteReminder(r.goalId)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── HABITS ──────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/14 text-primary">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-foreground">Habits</h2>
            <p className="text-xs text-muted-foreground">Daily rituals & streaks</p>
          </div>
        </div>

        <form onSubmit={addHabit} className="glass-panel space-y-3 rounded-2xl p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={habitName}
              onChange={(e) => setHabitName(e.target.value)}
              placeholder="New habit (e.g. Read 20 pages, Meditate)"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1 rounded-xl bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 tap"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] text-muted-foreground">Days:</span>
            {DOW_LABELS.map((lbl, idx) => {
              const selected = habitDays.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setHabitDays((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  className={`h-7 w-7 rounded-lg text-[11px] font-medium transition-colors ${
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
            <span className="ml-2 text-[11px] text-muted-foreground">
              {habitDays.length === 0 ? "Every day" : "Selected days"}
            </span>
          </div>
        </form>

        {state.habits.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 text-center text-xs text-muted-foreground">
            No habits yet — add your first daily habit above.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.habits.map((h) => {
              const doneToday = Boolean(h.log?.[today]);
              const due = isHabitDueOn(h, today);
              const streak = getHabitStreak(h, today);
              return (
                <div
                  key={h.id}
                  className="glass-card flex items-center justify-between gap-3 rounded-2xl p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleHabitToday(h.id)}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors tap ${
                      doneToday
                        ? "border-primary bg-primary text-primary-foreground"
                        : due
                        ? "border-primary/45 bg-primary/8 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{h.name}</p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {last7.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleHabitToday(h.id, d)}
                          title={d}
                          className={`h-2.5 w-2.5 rounded-sm transition-colors ${
                            h.log?.[d] ? "bg-primary" : "bg-muted"
                          }`}
                        />
                      ))}
                      <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary tabular-nums">
                        <Flame className="h-3 w-3" />
                        {streak}d
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      update((prev) => ({
                        ...prev,
                        habits: prev.habits.filter((x) => x.id !== h.id),
                      }))
                    }
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── GOALS ───────────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/14 text-primary">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-foreground">Goals</h2>
            <p className="text-xs text-muted-foreground">Milestones, targets & step checklists</p>
          </div>
        </div>

        <form onSubmit={addGoal} className="glass-panel space-y-3 rounded-2xl p-4">
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Goal title (e.g. Run a half marathon, Read 24 books)"
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
          />
          <input
            type="text"
            value={goalWhy}
            onChange={(e) => setGoalWhy(e.target.value)}
            placeholder="Why does this matter? (optional)"
            className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs focus:border-primary focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={goalMonth}
              onChange={(e) => setGoalMonth(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5"
            >
              <option value="">Any month</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={goalTargetN}
              onChange={(e) => setGoalTargetN(e.target.value)}
              placeholder="Target #"
              className="w-24 rounded-lg border border-border bg-background px-2.5 py-1.5"
            />
            <input
              type="text"
              value={goalTargetUnit}
              onChange={(e) => setGoalTargetUnit(e.target.value)}
              placeholder="Unit (books, km)"
              className="w-32 rounded-lg border border-border bg-background px-2.5 py-1.5"
            />
            <button
              type="submit"
              className="ml-auto inline-flex h-8 items-center gap-1 rounded-xl bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 tap"
            >
              <Plus className="h-3.5 w-3.5" /> Add goal
            </button>
          </div>
        </form>

        {state.goals.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 text-center text-xs text-muted-foreground">
            No goals yet — define a milestone and break it into small steps.
          </div>
        ) : (
          <div className="space-y-3">
            {state.goals.map((g) => {
              const stepsDone = g.steps.filter((s) => s.done).length;
              const pct = g.target
                ? Math.min(100, Math.round((g.target.have / g.target.n) * 100))
                : g.steps.length > 0
                ? Math.round((stepsDone / g.steps.length) * 100)
                : g.done
                ? 100
                : 0;
              const expanded = openGoalId === g.id;
              return (
                <div key={g.id} className="glass-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        update((prev) => ({
                          ...prev,
                          goals: prev.goals.map((x) =>
                            x.id === g.id ? { ...x, done: !x.done } : x
                          ),
                        }))
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        g.done
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border"
                      }`}
                    >
                      {g.done && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            g.done ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {g.title}
                        </p>
                        {g.month && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            {MONTHS[g.month - 1]}
                          </span>
                        )}
                      </div>
                      {g.why && <p className="mt-0.5 text-xs text-muted-foreground">{g.why}</p>}

                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                          {g.target ? `${g.target.have}/${g.target.n} ${g.target.unit}` : `${pct}%`}
                        </span>
                      </div>

                      {g.target && (
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              update((prev) => ({
                                ...prev,
                                goals: prev.goals.map((x) =>
                                  x.id === g.id && x.target
                                    ? {
                                        ...x,
                                        target: {
                                          ...x.target,
                                          have: Math.max(0, x.target.have - 1),
                                        },
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="rounded-lg border border-border px-2.5 py-0.5 text-xs font-medium hover:bg-muted"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              update((prev) => ({
                                ...prev,
                                goals: prev.goals.map((x) =>
                                  x.id === g.id && x.target
                                    ? {
                                        ...x,
                                        target: {
                                          ...x.target,
                                          have: x.target.have + 1,
                                        },
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="rounded-lg bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground hover:opacity-90"
                          >
                            +1 {g.target.unit}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setOpenGoalId(expanded ? null : g.id)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                      >
                        {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          update((prev) => ({
                            ...prev,
                            goals: prev.goals.filter((x) => x.id !== g.id),
                          }))
                        }
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-3 space-y-2 border-t border-border/60 pt-3 pl-8">
                      {g.steps.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            update((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) =>
                                x.id === g.id
                                  ? {
                                      ...x,
                                      steps: x.steps.map((st) =>
                                        st.id === s.id
                                          ? { ...st, done: !st.done, doneAt: !st.done ? today : null }
                                          : st
                                      ),
                                    }
                                  : x
                              ),
                            }))
                          }
                          className="flex w-full items-center gap-2 text-left text-xs"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              s.done
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border"
                            }`}
                          >
                            {s.done && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span className={s.done ? "line-through text-muted-foreground" : "text-foreground"}>
                            {s.text}
                          </span>
                        </button>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={stepDraft[g.id] ?? ""}
                          onChange={(e) => setStepDraft((p) => ({ ...p, [g.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addGoalStep(g.id);
                            }
                          }}
                          placeholder="Add milestone step…"
                          className="h-8 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addGoalStep(g.id)}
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
}
