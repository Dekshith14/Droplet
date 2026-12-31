import { useEffect, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable, Switch } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { Bell, Check, ChevronDown, ChevronUp, Flame, Plus, Target, Trash2 } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { AmbientHeroGlow, getGlassPanelStyle, useTabScrollPadding } from "@/components/ui";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import { addDaysISO, getHabitStreak, todayISO, uid } from "@/lib/personalPlanner";
import {
  hydrateGoalMetaFromUser,
  removeGoalReminder,
  saveGoalReminder,
  type GoalReminderSchedule,
} from "@/lib/dropletMeta";
import {
  cancelGoalReminders,
  scheduleGoalReminders,
  sendTestNotification,
  syncAllGoalReminders,
} from "@/lib/notifications";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const PRESET_TIMES = ["07:00", "09:00", "18:00", "19:00", "20:00", "21:00"];

export default function PersonalGoalsScreen() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = useTabScrollPadding();
  const { state, update } = usePersonalPlanner();
  const today = todayISO();
  const accent = isDark ? "#f97316" : "#ea580c";

  const [habitName, setHabitName] = useState("");
  const [habitDays, setHabitDays] = useState<number[]>([]);

  const [goalTitle, setGoalTitle] = useState("");
  const [goalTargetN, setGoalTargetN] = useState("");
  const [goalTargetUnit, setGoalTargetUnit] = useState("");
  const [openGoalId, setOpenGoalId] = useState<string | null>(null);
  const [stepDraft, setStepDraft] = useState<Record<string, string>>({});

  // Daily Reminders (moved from Professional)
  const [reminders, setReminders] = useState<Record<string, GoalReminderSchedule>>({});
  const [remTitle, setRemTitle] = useState("Daily goal check-in");
  const [remTime, setRemTime] = useState("19:00");

  useEffect(() => {
    hydrateGoalMetaFromUser(user?.user_metadata).then(({ reminders: r }) => {
      setReminders(r);
      syncAllGoalReminders(r).catch(() => {});
    });
  }, [user?.id, user?.user_metadata]);

  async function savePersonalReminder() {
    const cleanTime = /^\d{2}:\d{2}$/.test(remTime.trim()) ? remTime.trim() : "19:00";
    const schedule: GoalReminderSchedule = {
      goalId: uid(),
      title: remTitle.trim() || "Daily goal check-in",
      time: cleanTime,
      enabled: true,
    };
    const updated = await saveGoalReminder(schedule);
    setReminders(updated);
    const ok = await scheduleGoalReminders(schedule);
    Toast.show({
      type: ok ? "success" : "error",
      text1: ok ? `Reminder set for ${cleanTime}` : "Enable notifications in Android settings",
    });
  }

  async function toggleReminder(r: GoalReminderSchedule) {
    const next = { ...r, enabled: !r.enabled };
    setReminders(await saveGoalReminder(next));
    await scheduleGoalReminders(next);
  }

  async function deleteReminder(goalId: string) {
    await cancelGoalReminders(goalId);
    setReminders(await removeGoalReminder(goalId));
    Toast.show({ type: "success", text1: "Reminder removed" });
  }

  const last7 = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
  const reminderList = Object.values(reminders);

  function addHabit() {
    if (!habitName.trim()) return;
    update((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        { id: uid(), name: habitName.trim(), days: [...habitDays].sort(), created: today, log: {} },
      ],
    }));
    setHabitName("");
    setHabitDays([]);
    Toast.show({ type: "success", text1: "Habit added" });
  }

  function toggleHabit(habitId: string, dateISO = today) {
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

  function addGoal() {
    if (!goalTitle.trim()) return;
    const n = Number(goalTargetN);
    update((prev) => ({
      ...prev,
      goals: [
        {
          id: uid(),
          title: goalTitle.trim(),
          why: "",
          month: null,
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
    setGoalTargetN("");
    setGoalTargetUnit("");
    Toast.show({ type: "success", text1: "Goal created" });
  }

  function addGoalStep(goalId: string) {
    const txt = (stepDraft[goalId] ?? "").trim();
    if (!txt) return;
    update((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, steps: [...g.steps, { id: uid(), text: txt, done: false }] } : g
      ),
    }));
    setStepDraft((p) => ({ ...p, [goalId]: "" }));
  }

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={260} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <WorkspaceTopBar activeMode="personal" />
        <Text className="text-[28px] font-serif font-bold text-foreground mb-5">Goals & Habits</Text>

        {/* Daily Reminders Section (moved from Professional) */}
        <View className="mb-2 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Bell size={18} color={accent} />
            <Text className="text-[19px] font-serif font-semibold text-foreground">Reminders</Text>
          </View>
          <Pressable
            onPress={async () => {
              const ok = await sendTestNotification();
              Toast.show({
                type: ok ? "success" : "error",
                text1: ok ? "Test notification sent (2s)" : "Permission needed in Android settings",
              });
            }}
            className="rounded-full border border-primary-border bg-primary-soft px-3 py-1"
          >
            <Text className="text-[11px] font-semibold text-primary">Test alert</Text>
          </Pressable>
        </View>

        <View style={getGlassPanelStyle(isDark)} className="mb-4 rounded-2xl p-3.5 gap-2.5">
          <View className="flex-row gap-2">
            <TextInput
              value={remTitle}
              onChangeText={setRemTitle}
              placeholder="Reminder label"
              placeholderTextColor="#8a837b"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground"
            />
            <Pressable
              onPress={savePersonalReminder}
              className="h-10 items-center justify-center rounded-xl bg-primary px-3.5"
            >
              <Text className="text-[12px] font-semibold text-white">Set {remTime}</Text>
            </Pressable>
          </View>
          <View className="flex-row flex-wrap gap-1.5">
            {PRESET_TIMES.map((preset) => {
              const active = remTime === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => setRemTime(preset)}
                  className={`rounded-lg border px-2.5 py-1 ${
                    active ? "border-primary bg-primary" : "border-border bg-muted/60"
                  }`}
                >
                  <Text className={`text-[11px] tabular-nums ${active ? "font-semibold text-white" : "text-foreground"}`}>
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text className="text-[11px] text-muted-foreground">
            Alerts 10m, 5m, 2m, 1m before & at reminder time
          </Text>
        </View>

        {reminderList.length > 0 && (
          <View className="mb-6 gap-2">
            {reminderList.map((r) => (
              <View
                key={r.goalId}
                style={getGlassPanelStyle(isDark)}
                className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-[13px] font-medium text-foreground" numberOfLines={1}>
                    {r.title}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground tabular-nums">
                    Daily at {r.time}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Switch
                    value={r.enabled}
                    onValueChange={() => toggleReminder(r)}
                    trackColor={{ false: "#cbd5e1", true: "#ea580c" }}
                    thumbColor="#ffffff"
                  />
                  <Pressable onPress={() => deleteReminder(r.goalId)} className="p-1.5">
                    <Trash2 size={15} color="#78716c" />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Habits Section */}
        <View className="mb-2 flex-row items-center gap-2">
          <Flame size={18} color={accent} />
          <Text className="text-[19px] font-serif font-semibold text-foreground">Habits</Text>
        </View>

        <View style={getGlassPanelStyle(isDark)} className="mb-3 rounded-2xl p-3.5">
          <View className="flex-row gap-2">
            <TextInput
              value={habitName}
              onChangeText={setHabitName}
              onSubmitEditing={addHabit}
              placeholder="New habit (e.g. Meditate)"
              placeholderTextColor="#8a837b"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground"
            />
            <Pressable onPress={addHabit} className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <Plus size={18} color="#ffffff" />
            </Pressable>
          </View>
          <View className="mt-2.5 flex-row items-center gap-1.5">
            {DOW.map((lbl, idx) => {
              const sel = habitDays.includes(idx);
              return (
                <Pressable
                  key={idx}
                  onPress={() =>
                    setHabitDays((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]))
                  }
                  style={{
                    backgroundColor: sel ? accent : isDark ? "#262220" : "#f5efe6",
                  }}
                  className="h-7 w-7 items-center justify-center rounded-lg"
                >
                  <Text style={{ color: sel ? "#ffffff" : isDark ? "#a8a29e" : "#78716c" }} className="text-[11px] font-semibold">
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
            <Text className="ml-1 text-[11px] text-muted-foreground">
              {habitDays.length === 0 ? "Daily" : "Custom"}
            </Text>
          </View>
        </View>

        {state.habits.length === 0 ? (
          <View style={getGlassPanelStyle(isDark)} className="mb-6 rounded-2xl p-5 items-center">
            <Text className="text-[12px] text-muted-foreground">No habits yet — add one above.</Text>
          </View>
        ) : (
          <View className="mb-6 gap-2.5">
            {state.habits.map((h) => {
              const doneToday = Boolean(h.log?.[today]);
              const streak = getHabitStreak(h, today);
              return (
                <View key={h.id} style={getGlassPanelStyle(isDark)} className="flex-row items-center gap-3 rounded-2xl p-3.5">
                  <Pressable
                    onPress={() => toggleHabit(h.id)}
                    style={{
                      backgroundColor: doneToday ? accent : "transparent",
                      borderColor: accent,
                      borderWidth: 1.5,
                    }}
                    className="h-9 w-9 items-center justify-center rounded-xl"
                  >
                    <Check size={16} color={doneToday ? "#ffffff" : accent} strokeWidth={2.5} />
                  </Pressable>
                  <View className="flex-1">
                    <Text className="text-[14px] font-medium text-foreground" numberOfLines={1}>
                      {h.name}
                    </Text>
                    <View className="mt-1.5 flex-row items-center gap-1">
                      {last7.map((d) => (
                        <Pressable
                          key={d}
                          onPress={() => toggleHabit(h.id, d)}
                          style={{
                            backgroundColor: h.log?.[d] ? accent : isDark ? "#2e2824" : "#efe5d8",
                          }}
                          className="h-2.5 w-2.5 rounded-sm"
                        />
                      ))}
                      <Text className="ml-2 text-[11px] font-semibold text-primary">
                        {streak}d streak
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => update((prev) => ({ ...prev, habits: prev.habits.filter((x) => x.id !== h.id) }))}
                    className="p-1.5"
                  >
                    <Trash2 size={15} color="#78716c" />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {/* Goals Section */}
        <View className="mb-2 flex-row items-center gap-2">
          <Target size={18} color={accent} />
          <Text className="text-[19px] font-serif font-semibold text-foreground">Goals</Text>
        </View>

        <View style={getGlassPanelStyle(isDark)} className="mb-3 rounded-2xl p-3.5 gap-2.5">
          <TextInput
            value={goalTitle}
            onChangeText={setGoalTitle}
            placeholder="Goal title (e.g. Read 24 books)"
            placeholderTextColor="#8a837b"
            className="h-10 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground"
          />
          <View className="flex-row gap-2">
            <TextInput
              value={goalTargetN}
              onChangeText={setGoalTargetN}
              keyboardType="numeric"
              placeholder="Target #"
              placeholderTextColor="#8a837b"
              className="h-9 w-24 rounded-xl border border-border bg-background px-3 text-[12px] text-foreground"
            />
            <TextInput
              value={goalTargetUnit}
              onChangeText={setGoalTargetUnit}
              placeholder="Unit (books, km)"
              placeholderTextColor="#8a837b"
              className="h-9 flex-1 rounded-xl border border-border bg-background px-3 text-[12px] text-foreground"
            />
            <Pressable onPress={addGoal} className="h-9 items-center justify-center rounded-xl bg-primary px-4">
              <Text className="text-[12px] font-semibold text-white">Add</Text>
            </Pressable>
          </View>
        </View>

        {state.goals.length === 0 ? (
          <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-5 items-center">
            <Text className="text-[12px] text-muted-foreground">No goals yet — define your next milestone.</Text>
          </View>
        ) : (
          <View className="gap-3">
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
                <View key={g.id} style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
                  <View className="flex-row items-start gap-2.5">
                    <Pressable
                      onPress={() =>
                        update((prev) => ({
                          ...prev,
                          goals: prev.goals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)),
                        }))
                      }
                      style={{
                        backgroundColor: g.done ? accent : "transparent",
                        borderColor: g.done ? accent : "#a8a29e",
                        borderWidth: 1.5,
                      }}
                      className="mt-0.5 h-5 w-5 items-center justify-center rounded-md"
                    >
                      {g.done && <Check size={12} color="#ffffff" />}
                    </Pressable>
                    <View className="flex-1">
                      <Text className={`text-[14px] font-semibold ${g.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {g.title}
                      </Text>
                      <View className="mt-2.5 flex-row items-center gap-2">
                        <View className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <View style={{ width: `${pct}%`, backgroundColor: accent }} className="h-full rounded-full" />
                        </View>
                        <Text className="text-[11px] font-medium text-muted-foreground">
                          {g.target ? `${g.target.have}/${g.target.n} ${g.target.unit}` : `${pct}%`}
                        </Text>
                      </View>
                      {g.target && (
                        <View className="mt-2 flex-row gap-2">
                          <Pressable
                            onPress={() =>
                              update((prev) => ({
                                ...prev,
                                goals: prev.goals.map((x) =>
                                  x.id === g.id && x.target
                                    ? { ...x, target: { ...x.target, have: Math.max(0, x.target.have - 1) } }
                                    : x
                                ),
                              }))
                            }
                            className="rounded-lg border border-border px-3 py-1"
                          >
                            <Text className="text-[11px] font-medium text-foreground">-1</Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              update((prev) => ({
                                ...prev,
                                goals: prev.goals.map((x) =>
                                  x.id === g.id && x.target
                                    ? { ...x, target: { ...x.target, have: x.target.have + 1 } }
                                    : x
                                ),
                              }))
                            }
                            className="rounded-lg bg-primary px-3 py-1"
                          >
                            <Text className="text-[11px] font-semibold text-white">+1 {g.target.unit}</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                    <Pressable onPress={() => setOpenGoalId(expanded ? null : g.id)} className="p-1">
                      {expanded ? (
                        <ChevronUp size={18} color="#78716c" />
                      ) : (
                        <ChevronDown size={18} color="#78716c" />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => update((prev) => ({ ...prev, goals: prev.goals.filter((x) => x.id !== g.id) }))}
                      className="p-1"
                    >
                      <Trash2 size={15} color="#78716c" />
                    </Pressable>
                  </View>

                  {expanded && (
                    <View className="mt-3 border-t border-border pt-3 pl-7 gap-2">
                      {g.steps.map((s) => (
                        <Pressable
                          key={s.id}
                          onPress={() =>
                            update((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) =>
                                x.id === g.id
                                  ? {
                                      ...x,
                                      steps: x.steps.map((st) =>
                                        st.id === s.id ? { ...st, done: !st.done } : st
                                      ),
                                    }
                                  : x
                              ),
                            }))
                          }
                          className="flex-row items-center gap-2"
                        >
                          <View
                            style={{
                              backgroundColor: s.done ? accent : "transparent",
                              borderColor: s.done ? accent : "#a8a29e",
                              borderWidth: 1.5,
                            }}
                            className="h-4 w-4 items-center justify-center rounded"
                          >
                            {s.done && <Check size={10} color="#ffffff" />}
                          </View>
                          <Text className={`text-[12px] ${s.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {s.text}
                          </Text>
                        </Pressable>
                      ))}
                      <View className="flex-row gap-2 pt-1">
                        <TextInput
                          value={stepDraft[g.id] ?? ""}
                          onChangeText={(txt) => setStepDraft((p) => ({ ...p, [g.id]: txt }))}
                          placeholder="Add step…"
                          placeholderTextColor="#8a837b"
                          className="h-8 flex-1 rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground"
                        />
                        <Pressable
                          onPress={() => addGoalStep(g.id)}
                          className="h-8 items-center justify-center rounded-lg bg-muted px-3"
                        >
                          <Text className="text-[12px] font-medium text-foreground">Add</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
