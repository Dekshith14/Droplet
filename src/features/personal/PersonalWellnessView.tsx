import { useMemo, useState } from "react";
import { Droplets, Dumbbell, Plus, Timer, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { WaterGlass } from "@/components/personal/WaterGlass";
import { AnatomyBody } from "@/components/personal/AnatomyBody";
import { FocusRingCard } from "@/components/personal/FocusRing";
import {
  MUSCLE_LABELS,
  TRAINABLE_MUSCLES,
  type MuscleId,
} from "@/lib/bodyAnatomy";
import {
  addDaysISO,
  formatShortDate,
  formatWater,
  getWaterTotalMl,
  todayISO,
  uid,
  type PersonalPlannerState,
  type WorkoutKind,
} from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  activeSubTab?: "water" | "workouts" | "focus";
  onChangeSubTab?: (tab: "water" | "workouts" | "focus") => void;
}

export function PersonalWellnessView({
  state,
  update,
  activeSubTab,
  onChangeSubTab,
}: Props) {
  const today = todayISO();
  const [internalTab, setInternalTab] = useState<"water" | "workouts" | "focus">("water");
  const tab = activeSubTab ?? internalTab;
  const setTab = (next: "water" | "workouts" | "focus") => {
    if (onChangeSubTab) onChangeSubTab(next);
    else setInternalTab(next);
  };

  // Water state
  const [customMl, setCustomMl] = useState("");
  const [pourSignal, setPourSignal] = useState(0);
  const [celebrateSignal, setCelebrateSignal] = useState(0);
  const todayWaterMl = getWaterTotalMl(state.water, today);
  const waterTarget = state.profile.waterTargetMl;
  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(250, waterTarget)) * 100));
  const last14Water = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const iso = addDaysISO(today, i - 13);
        return { iso, ml: getWaterTotalMl(state.water, iso) };
      }),
    [state.water, today]
  );

  // Workout state
  const [woTitle, setWoTitle] = useState("");
  const [woKind, setWoKind] = useState<WorkoutKind>("strength");
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleId[]>([]);
  const [woExName, setWoExName] = useState("");
  const [woWeight, setWoWeight] = useState("");
  const [woReps, setWoReps] = useState("");
  const [woDist, setWoDist] = useState("");
  const [woTime, setWoTime] = useState("");

  function toggleMuscle(m: MuscleId) {
    setSelectedMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  }

  function addWater(ml: number) {
    if (ml <= 0 || ml > 10000) return;
    const before = todayWaterMl;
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

  function logWorkout(e: React.FormEvent) {
    e.preventDefault();
    if (!woTitle.trim() && !woExName.trim() && selectedMuscles.length === 0) return;
    const muscleLabels = selectedMuscles.map((id) => MUSCLE_LABELS[id]);
    const title =
      woTitle.trim() ||
      woExName.trim() ||
      (muscleLabels.length ? `${muscleLabels.slice(0, 2).join(" + ")} Session` : "Workout");

    update((prev) => ({
      ...prev,
      workouts: [
        {
          id: uid(),
          date: today,
          title,
          kind: woKind,
          muscleGroups: muscleLabels.length ? muscleLabels : [woKind === "cardio" ? "Cardio" : "Full Body"],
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
                      distance: woDist ? Number(woDist) : undefined,
                      timeMin: woTime ? Number(woTime) : undefined,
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
    setWoDist("");
    setWoTime("");
    setSelectedMuscles([]);
    toast.success(`Logged "${title}"`);
  }

  const focusTodayMin = state.focus.sessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.minutes, 0);

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-2xl border border-border bg-muted/60 p-1">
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
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-medium transition-colors tap ${
                active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── WATER ──────────────────────────────────────────────── */}
      {tab === "water" && (
        <div className="space-y-5">
          <div className="glass-elevated flex flex-col items-center rounded-3xl p-6 text-center">
            <WaterGlass
              fraction={todayWaterMl / Math.max(250, waterTarget)}
              pourSignal={pourSignal}
              celebrateSignal={celebrateSignal}
              onPourClick={() => addWater(state.profile.waterGlassMl)}
              className="h-56 w-40"
              title={`Tap glass to pour ${formatWater(state.profile.waterGlassMl, state.profile.unit)}`}
            />

            <p className="mt-2 font-serif text-3xl font-semibold text-foreground tabular-nums">
              {formatWater(todayWaterMl, state.profile.unit)}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              of {formatWater(waterTarget, state.profile.unit)} · {waterPct}% · tap the glass to pour
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {state.profile.waterQuickSizesMl.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => addWater(sz)}
                  className="inline-flex items-center gap-1 rounded-2xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-elegant hover:opacity-90 tap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {formatWater(sz, state.profile.unit)}
                </button>
              ))}
              <button
                type="button"
                onClick={undoWater}
                disabled={(state.water[today] ?? []).length === 0}
                className="inline-flex items-center gap-1 rounded-2xl border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground disabled:opacity-40 tap"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            </div>

            <div className="mt-4 flex w-full max-w-xs items-center gap-2">
              <input
                type="number"
                value={customMl}
                onChange={(e) => setCustomMl(e.target.value)}
                placeholder="Custom ml"
                className="h-9 flex-1 rounded-xl border border-border bg-background px-3 text-xs focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const v = Number(customMl);
                  if (v > 0) {
                    addWater(v);
                    setCustomMl("");
                  }
                }}
                className="h-9 rounded-xl bg-muted px-3 text-xs font-medium hover:bg-muted/80"
              >
                Add
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
              <label className="flex items-center gap-1.5">
                Target (ml):
                <input
                  type="number"
                  value={state.profile.waterTargetMl}
                  onChange={(e) =>
                    update((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        waterTargetMl: Math.max(500, Math.min(10000, Number(e.target.value) || 2500)),
                      },
                    }))
                  }
                  className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-foreground"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  update((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, unit: prev.profile.unit === "ml" ? "oz" : "ml" },
                  }))
                }
                className="rounded-lg border border-border px-2.5 py-1 font-medium text-foreground"
              >
                Unit: {state.profile.unit}
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <h3 className="mb-3 text-xs font-semibold text-muted-foreground">Last 14 days</h3>
            <div className="flex h-24 items-end gap-1.5">
              {last14Water.map((d) => {
                const pct = Math.min(100, Math.round((d.ml / Math.max(250, waterTarget)) * 100));
                return (
                  <div key={d.iso} className="flex flex-1 flex-col items-center gap-1" title={`${d.iso}: ${d.ml}ml`}>
                    <div className="flex h-20 w-full items-end overflow-hidden rounded-t-md bg-muted/60">
                      <div
                        className="w-full rounded-t-md bg-primary transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── WORKOUTS (Interactive Anatomical Body Figure) ───────── */}
      {tab === "workouts" && (
        <div className="space-y-5">
          <div className="glass-elevated grid items-center gap-6 rounded-3xl p-5 sm:grid-cols-12">
            <div className="flex flex-col items-center sm:col-span-5">
              <AnatomyBody
                activeMuscles={selectedMuscles}
                onToggleMuscle={toggleMuscle}
                interactive
                showToggle
                className="h-72 w-40"
              />
              <p className="mt-3 text-[11px] text-muted-foreground">
                Tap muscles on the body to select
              </p>
            </div>

            <form onSubmit={logWorkout} className="space-y-3 sm:col-span-7">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={woTitle}
                  onChange={(e) => setWoTitle(e.target.value)}
                  placeholder="Workout title (e.g. Push Day)"
                  className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
                <select
                  value={woKind}
                  onChange={(e) => setWoKind(e.target.value as WorkoutKind)}
                  className="rounded-xl border border-border bg-background px-2.5 text-xs"
                >
                  <option value="strength">Strength</option>
                  <option value="cardio">Cardio</option>
                  <option value="mobility">Mobility</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TRAINABLE_MUSCLES.map((m) => {
                  const selected = selectedMuscles.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMuscle(m)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors tap ${
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {MUSCLE_LABELS[m]}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={woExName}
                  onChange={(e) => setWoExName(e.target.value)}
                  placeholder="Exercise (optional)"
                  className="col-span-2 h-9 rounded-xl border border-border bg-background px-3 text-xs"
                />
                {woKind === "cardio" ? (
                  <>
                    <input
                      type="number"
                      step="0.1"
                      value={woDist}
                      onChange={(e) => setWoDist(e.target.value)}
                      placeholder={`Dist (${state.profile.distUnit})`}
                      className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                    />
                    <input
                      type="number"
                      value={woTime}
                      onChange={(e) => setWoTime(e.target.value)}
                      placeholder="Minutes"
                      className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                    />
                  </>
                ) : (
                  <>
                    <input
                      type="number"
                      step="0.5"
                      value={woWeight}
                      onChange={(e) => setWoWeight(e.target.value)}
                      placeholder={`Wt (${state.profile.weightUnit})`}
                      className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                    />
                    <input
                      type="number"
                      value={woReps}
                      onChange={(e) => setWoReps(e.target.value)}
                      placeholder="Reps"
                      className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                    />
                  </>
                )}
              </div>

              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-gradient-brand px-4 text-xs font-semibold text-primary-foreground shadow-elegant hover:opacity-90 tap"
              >
                Log workout
              </button>
            </form>
          </div>

          {state.workouts.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-xs text-muted-foreground">
              No workouts logged yet. Tap muscles on the figure or type &ldquo;bench 85 x 5&rdquo; in Today!
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.workouts.map((w) => (
                <div key={w.id} className="glass-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{w.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatShortDate(w.date)} · {w.kind} · {w.muscleGroups.join(", ")}
                      </p>
                      {w.exercises.map((ex) => (
                        <p key={ex.id} className="mt-1 text-xs text-foreground">
                          {ex.name}:{" "}
                          {ex.sets
                            .map((s) =>
                              s.distance
                                ? `${s.distance} ${state.profile.distUnit}${s.timeMin ? ` in ${s.timeMin}m` : ""}`
                                : `${s.weight ?? 0} ${state.profile.weightUnit} × ${s.reps ?? 0}`
                            )
                            .join(", ")}
                        </p>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        update((prev) => ({
                          ...prev,
                          workouts: prev.workouts.filter((x) => x.id !== w.id),
                        }))
                      }
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── FOCUS TIMER ────────────────────────────────────────── */}
      {tab === "focus" && (
        <div className="space-y-5">
          <FocusRingCard state={state} update={update} />

          <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
            <span className="text-muted-foreground">Focus logged today</span>
            <span className="font-semibold text-primary tabular-nums">{focusTodayMin} min</span>
          </div>

          {state.focus.sessions.length > 0 && (
            <div className="glass-panel space-y-2 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-muted-foreground">Recent sessions</h3>
              {state.focus.sessions.slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{s.label || "Focus session"}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatShortDate(s.date)} · {s.minutes}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
