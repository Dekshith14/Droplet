import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";
import { Droplets, Dumbbell, Plus, Timer, Trash2, Undo2 } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { AmbientHeroGlow, getGlassElevatedStyle, getGlassPanelStyle, useTabScrollPadding } from "@/components/ui";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { AnatomyBody } from "@/components/personal/AnatomyBody";
import { FocusRingCard } from "@/components/personal/FocusRing";
import { WaterGlass } from "@/components/personal/WaterGlass";
import {
  MUSCLE_LABELS,
  TRAINABLE_MUSCLES,
  mapMuscleNameToIds,
  type MuscleId,
} from "@/lib/bodyAnatomy";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import {
  addDaysISO,
  formatShortDate,
  formatWater,
  getWaterTotalMl,
  todayISO,
  uid,
  type WorkoutKind,
} from "@/lib/personalPlanner";

export default function PersonalWellnessScreen() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = useTabScrollPadding();
  const { state, update } = usePersonalPlanner();
  const params = useLocalSearchParams<{ tab?: string }>();
  const today = todayISO();
  const accent = isDark ? "#f97316" : "#ea580c";

  const [tab, setTab] = useState<"water" | "workouts" | "focus">(
    params.tab === "workouts" || params.tab === "focus" ? params.tab : "water"
  );
  const [customMl, setCustomMl] = useState("");
  const [pourSignal, setPourSignal] = useState(0);
  const [celebrateSignal, setCelebrateSignal] = useState(0);

  const [woTitle, setWoTitle] = useState("");
  const [woKind, setWoKind] = useState<WorkoutKind>("strength");
  const [woMuscles, setWoMuscles] = useState<string[]>([]);
  const [woExName, setWoExName] = useState("");
  const [woWeight, setWoWeight] = useState("");
  const [woReps, setWoReps] = useState("");
  const [focusLabel, setFocusLabel] = useState("");

  useEffect(() => {
    if (params.tab === "water" || params.tab === "workouts" || params.tab === "focus") {
      setTab(params.tab);
    }
  }, [params.tab]);

  const waterMl = getWaterTotalMl(state.water, today);
  const waterTarget = state.profile.waterTargetMl;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(250, waterTarget)) * 100));
  const last14Water = useMemo(
    () => Array.from({ length: 14 }, (_, i) => getWaterTotalMl(state.water, addDaysISO(today, i - 13))),
    [state.water, today]
  );

  const activeMuscleIds = useMemo(() => {
    const ids = new Set<MuscleId>();
    for (const mg of woMuscles) {
      for (const m of mapMuscleNameToIds(mg)) ids.add(m);
    }
    return Array.from(ids);
  }, [woMuscles]);

  function toggleMuscleId(m: MuscleId) {
    const lbl = MUSCLE_LABELS[m];
    setWoMuscles((prev) =>
      prev.includes(lbl) ? prev.filter((x) => x !== lbl) : [...prev, lbl]
    );
  }

  function addWater(ml: number) {
    if (ml <= 0) return;
    const before = waterMl;
    update((prev) => ({
      ...prev,
      water: {
        ...prev.water,
        [today]: [...(prev.water[today] ?? []), { id: uid(), ml, at: new Date().toISOString() }],
      },
    }));
    setPourSignal((s) => s + 1);
    if (before < waterTarget && before + ml >= waterTarget) {
      setCelebrateSignal((s) => s + 1);
    }
    Toast.show({ type: "success", text1: `+${formatWater(ml, state.profile.unit)} water` });
  }

  function logWorkout() {
    if (!woTitle.trim() && !woExName.trim()) return;
    const title = woTitle.trim() || woExName.trim();
    update((prev) => ({
      ...prev,
      workouts: [
        {
          id: uid(),
          date: today,
          title,
          kind: woKind,
          muscleGroups: woMuscles.length ? woMuscles : [woKind === "cardio" ? "Cardio" : "Full Body"],
          exercises: woExName.trim()
            ? [
                {
                  id: uid(),
                  name: woExName.trim(),
                  sets: [
                    {
                      id: uid(),
                      weight: woWeight ? Number(woWeight) : undefined,
                      reps: woReps ? Number(woReps) : undefined,
                    },
                  ],
                },
              ]
            : [],
        },
        ...prev.workouts,
      ],
    }));
    setWoTitle("");
    setWoExName("");
    setWoWeight("");
    setWoReps("");
    setWoMuscles([]);
    Toast.show({ type: "success", text1: `Logged "${title}"` });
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
        <Text className="text-[28px] font-serif font-bold text-foreground mb-4">Wellness & Focus</Text>

        {/* Sub-tabs */}
        <View className="mb-5 flex-row rounded-2xl border border-border bg-muted p-1">
          {(
            [
              { id: "water", label: "Water", icon: Droplets },
              { id: "workouts", label: "Workouts", icon: Dumbbell },
              { id: "focus", label: "Focus", icon: Timer },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={active ? { backgroundColor: isDark ? "#1c1917" : "#ffffff" } : undefined}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
              >
                <Icon size={14} color={active ? accent : "#78716c"} />
                <Text className={`text-[12px] ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Water */}
        {tab === "water" && (
          <View className="gap-4">
            <View style={getGlassElevatedStyle(isDark)} className="items-center rounded-3xl p-6">
              <WaterGlass
                fraction={waterPct / 100}
                pourSignal={pourSignal}
                celebrateSignal={celebrateSignal}
                onPourClick={() => addWater(state.profile.waterGlassMl)}
                width={132}
                height={196}
              />

              <View className="mt-3 items-center">
                <Text style={{ fontVariant: ["tabular-nums"] }} className="text-[26px] font-bold text-foreground">
                  {formatWater(waterMl, state.profile.unit)}
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  of {formatWater(waterTarget, state.profile.unit)} · {waterPct}% · Tap glass to pour{" "}
                  {formatWater(state.profile.waterGlassMl, state.profile.unit)}
                </Text>
              </View>

              <View className="mt-5 flex-row flex-wrap justify-center gap-2">
                {state.profile.waterQuickSizesMl.map((sz) => (
                  <Pressable
                    key={sz}
                    onPress={() => addWater(sz)}
                    className="flex-row items-center gap-1 rounded-2xl bg-primary px-3.5 py-2 active:opacity-80"
                  >
                    <Plus size={13} color="#ffffff" />
                    <Text className="text-[12px] font-semibold text-white">
                      {formatWater(sz, state.profile.unit)}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => {
                    if ((state.water[today] ?? []).length === 0) return;
                    update((prev) => ({
                      ...prev,
                      water: { ...prev.water, [today]: (prev.water[today] ?? []).slice(0, -1) },
                    }));
                  }}
                  disabled={(state.water[today] ?? []).length === 0}
                  style={{ opacity: (state.water[today] ?? []).length === 0 ? 0.35 : 1 }}
                  className="flex-row items-center gap-1 rounded-2xl border border-border px-3 py-2"
                >
                  <Undo2 size={13} color={isDark ? "#fafaf9" : "#1c1917"} />
                  <Text className="text-[12px] text-foreground">Undo</Text>
                </Pressable>
              </View>

              <View className="mt-4 flex-row w-full gap-2">
                <TextInput
                  value={customMl}
                  onChangeText={setCustomMl}
                  keyboardType="numeric"
                  placeholder="Custom ml"
                  placeholderTextColor="#8a837b"
                  className="h-9 flex-1 rounded-xl border border-border bg-background px-3 text-[12px] text-foreground"
                />
                <Pressable
                  onPress={() => {
                    const v = Number(customMl);
                    if (v > 0) {
                      addWater(v);
                      setCustomMl("");
                    }
                  }}
                  className="h-9 items-center justify-center rounded-xl bg-muted px-4"
                >
                  <Text className="text-[12px] font-medium text-foreground">Add</Text>
                </Pressable>
              </View>
            </View>

            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
              <Text className="mb-3 text-[12px] font-semibold text-muted-foreground">Last 14 days</Text>
              <View className="flex-row items-end gap-1" style={{ height: 72 }}>
                {last14Water.map((ml, i) => {
                  const h = Math.max(4, Math.min(72, Math.round((ml / Math.max(250, waterTarget)) * 72)));
                  return (
                    <View key={i} className="flex-1 justify-end bg-muted rounded-t" style={{ height: 72 }}>
                      <View style={{ height: h, backgroundColor: ml > 0 ? accent : "transparent" }} className="w-full rounded-t" />
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* Workouts */}
        {tab === "workouts" && (
          <View className="gap-4">
            <View style={getGlassElevatedStyle(isDark)} className="items-center rounded-3xl p-5">
              <Text className="mb-2 text-[12px] font-medium text-muted-foreground">
                Tap muscles on the body to target
              </Text>
              <AnatomyBody
                interactive
                showToggle
                activeMuscles={activeMuscleIds}
                onToggleMuscle={toggleMuscleId}
                height={230}
              />
              <View className="mt-3 flex-row flex-wrap justify-center gap-1.5">
                {TRAINABLE_MUSCLES.map((m) => {
                  const lbl = MUSCLE_LABELS[m];
                  const sel = woMuscles.includes(lbl);
                  return (
                    <Pressable
                      key={m}
                      onPress={() => toggleMuscleId(m)}
                      style={{
                        backgroundColor: sel ? "rgba(234,88,12,0.16)" : "transparent",
                        borderColor: sel ? accent : isDark ? "#3f3a36" : "#e7dfd5",
                        borderWidth: 1,
                      }}
                      className="rounded-full px-2.5 py-1"
                    >
                      <Text style={{ color: sel ? accent : isDark ? "#a8a29e" : "#78716c" }} className="text-[11px] font-medium">
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4 gap-3">
              <TextInput
                value={woTitle}
                onChangeText={setWoTitle}
                placeholder="Workout title (e.g. Push Day)"
                placeholderTextColor="#8a837b"
                className="h-10 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground"
              />
              <View className="flex-row gap-2">
                {(["strength", "cardio", "mobility"] as const).map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setWoKind(k)}
                    style={{
                      backgroundColor: woKind === k ? accent : isDark ? "#262220" : "#f5efe6",
                    }}
                    className="rounded-full px-3 py-1.5"
                  >
                    <Text
                      style={{ color: woKind === k ? "#ffffff" : isDark ? "#a8a29e" : "#78716c" }}
                      className="text-[11px] font-medium capitalize"
                    >
                      {k}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-row gap-2">
                <TextInput
                  value={woExName}
                  onChangeText={setWoExName}
                  placeholder="Exercise"
                  placeholderTextColor="#8a837b"
                  className="h-9 flex-1 rounded-xl border border-border bg-background px-2.5 text-[12px] text-foreground"
                />
                <TextInput
                  value={woWeight}
                  onChangeText={setWoWeight}
                  keyboardType="numeric"
                  placeholder={state.profile.weightUnit}
                  placeholderTextColor="#8a837b"
                  className="h-9 w-16 rounded-xl border border-border bg-background px-2 text-[12px] text-foreground"
                />
                <TextInput
                  value={woReps}
                  onChangeText={setWoReps}
                  keyboardType="numeric"
                  placeholder="Reps"
                  placeholderTextColor="#8a837b"
                  className="h-9 w-16 rounded-xl border border-border bg-background px-2 text-[12px] text-foreground"
                />
              </View>
              <Pressable onPress={logWorkout} className="h-10 items-center justify-center rounded-xl bg-primary">
                <Text className="text-[13px] font-semibold text-white">Log workout</Text>
              </Pressable>
            </View>

            {state.workouts.length === 0 ? (
              <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-5 items-center">
                <Text className="text-[12px] text-muted-foreground">No workouts logged yet.</Text>
              </View>
            ) : (
              state.workouts.map((w) => (
                <View key={w.id} style={getGlassPanelStyle(isDark)} className="flex-row items-start justify-between rounded-2xl p-4">
                  <View className="flex-1 pr-2">
                    <Text className="text-[14px] font-semibold text-foreground">{w.title}</Text>
                    <Text className="text-[11px] text-muted-foreground">
                      {formatShortDate(w.date)} · {w.kind} · {w.muscleGroups.join(", ")}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => update((prev) => ({ ...prev, workouts: prev.workouts.filter((x) => x.id !== w.id) }))}
                    className="p-1"
                  >
                    <Trash2 size={15} color="#78716c" />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        )}

        {/* Focus Timer */}
        {tab === "focus" && (
          <View className="gap-4">
            <FocusRingCard state={state} update={update} sessionLabel={focusLabel} />

            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
              <TextInput
                value={focusLabel}
                onChangeText={setFocusLabel}
                placeholder="What are you focusing on?"
                placeholderTextColor="#8a837b"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-center text-[12px] text-foreground"
              />
            </View>

            {state.focus.sessions.length > 0 && (
              <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4 gap-2">
                <Text className="text-[12px] font-semibold text-muted-foreground">Recent sessions</Text>
                {state.focus.sessions.slice(0, 6).map((s) => (
                  <View key={s.id} className="flex-row items-center justify-between py-1">
                    <Text className="text-[13px] font-medium text-foreground flex-1 pr-2" numberOfLines={1}>
                      {s.label || "Focus session"}
                    </Text>
                    <Text className="text-[11px] font-semibold text-primary">
                      {s.minutes}m · {formatShortDate(s.date)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
