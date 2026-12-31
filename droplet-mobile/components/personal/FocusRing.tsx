import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Toast from "react-native-toast-message";
import { Pause, Play, Square } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { getGlassElevatedStyle, getGlassPanelStyle } from "@/components/ui";
import { todayISO, uid, type PersonalPlannerState } from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  onOpenFocus?: () => void;
  compact?: boolean;
  sessionLabel?: string;
}

export function FocusRingCard({
  state,
  update,
  onOpenFocus,
  compact = false,
  sessionLabel,
}: Props) {
  const { isDark } = useTheme();
  const presets = state.profile.focusLengths;
  const [selectedMin, setSelectedMin] = useState<number>(presets[0] || 25);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const active = state.focus.active;
  const isRunning = Boolean(active && active.pausedRemainingSec == null);
  const accent = isDark ? "#f97316" : "#ea580c";

  useEffect(() => {
    if (!isRunning || !active) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNowMs(n);
      const totalSec = active.durationMin * 60;
      const elapsedSec = Math.floor((n - active.startedAt) / 1000);
      if (elapsedSec >= totalSec) {
        clearInterval(id);
        const completedMin = active.durationMin;
        const lbl = active.label || "Focus session";
        update((prev) => ({
          ...prev,
          focus: {
            active: null,
            sessions: [
              {
                id: uid(),
                date: todayISO(),
                minutes: completedMin,
                label: lbl,
                completedAt: new Date().toISOString(),
              },
              ...prev.focus.sessions,
            ],
          },
        }));
        Toast.show({ type: "success", text1: `Focus complete · +${completedMin} min` });
      }
    }, 500);
    return () => clearInterval(id);
  }, [isRunning, active, update]);

  let remainingSec = selectedMin * 60;
  let frac = 1;
  if (active) {
    const totalSec = active.durationMin * 60;
    if (active.pausedRemainingSec != null) {
      remainingSec = active.pausedRemainingSec;
    } else {
      const elapsed = Math.floor((nowMs - active.startedAt) / 1000);
      remainingSec = Math.max(0, totalSec - elapsed);
    }
    frac = Math.max(0, Math.min(1, remainingSec / Math.max(1, totalSec)));
  }

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");

  const dialSize = compact ? 112 : 164;
  const center = dialSize / 2;
  const radius = compact ? 47 : 68;
  const circ = 2 * Math.PI * radius;

  function startSession() {
    setNowMs(Date.now());
    update((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        active: {
          startedAt: Date.now(),
          durationMin: selectedMin,
          label: sessionLabel?.trim() || "Focus session",
          pausedRemainingSec: null,
        },
      },
    }));
  }

  function togglePause() {
    if (!active) return;
    if (active.pausedRemainingSec != null) {
      const newStart = Date.now() - (active.durationMin * 60 - active.pausedRemainingSec) * 1000;
      setNowMs(Date.now());
      update((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          active: { ...active, startedAt: newStart, pausedRemainingSec: null },
        },
      }));
    } else {
      const elapsed = Math.floor((Date.now() - active.startedAt) / 1000);
      const left = Math.max(1, active.durationMin * 60 - elapsed);
      update((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          active: { ...active, pausedRemainingSec: left },
        },
      }));
    }
  }

  function finishSession() {
    if (!active) return;
    const elapsedMin = Math.max(1, Math.round((active.durationMin * 60 - remainingSec) / 60));
    update((prev) => ({
      ...prev,
      focus: {
        active: null,
        sessions: [
          {
            id: uid(),
            date: todayISO(),
            minutes: elapsedMin,
            label: active.label || "Focus session",
            completedAt: new Date().toISOString(),
          },
          ...prev.focus.sessions,
        ],
      },
    }));
    Toast.show({ type: "success", text1: `Logged ${elapsedMin} min focus` });
  }

  return (
    <View
      style={compact ? getGlassPanelStyle(isDark) : getGlassElevatedStyle(isDark)}
      className={`items-center justify-between rounded-3xl ${compact ? "p-3.5" : "p-6"}`}
    >
      {/* Glowing Ring Dial */}
      <View className="items-center justify-center" style={{ width: dialSize, height: dialSize }}>
        <Svg width={dialSize} height={dialSize}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={isDark ? "#2e2824" : "#efe5d8"}
            strokeWidth={compact ? 6 : 8}
            fill="none"
          />
          {/* Soft ambient glow halo */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#ff9100"
            strokeWidth={compact ? 11 : 14}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - frac)}
            strokeOpacity={active && active.pausedRemainingSec != null ? 0.1 : 0.22}
            rotation={-90}
            origin={`${center},${center}`}
          />
          {/* Crisp active arc */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={accent}
            strokeWidth={compact ? 6 : 8}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - frac)}
            strokeOpacity={active && active.pausedRemainingSec != null ? 0.5 : 1}
            rotation={-90}
            origin={`${center},${center}`}
          />
        </Svg>

        <View style={{ position: "absolute", alignItems: "center" }}>
          {active ? (
            <Pressable onPress={togglePause} className="items-center active:opacity-75">
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className={`font-bold text-foreground ${compact ? "text-[20px]" : "text-[30px]"}`}
              >
                {mm}:{ss}
              </Text>
              <Text className="text-[10px] font-semibold text-primary">
                {isRunning ? "Running" : "Paused"}
              </Text>
            </Pressable>
          ) : (
            <View className="items-center">
              <Pressable
                onPress={startSession}
                accessibilityLabel={`Start ${selectedMin} minute focus`}
                className="flex-row items-center gap-1 active:opacity-75"
              >
                <Play size={compact ? 12 : 16} color={accent} fill={accent} />
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className={`font-bold text-foreground ${compact ? "text-[22px]" : "text-[32px]"}`}
                >
                  {selectedMin}
                </Text>
              </Pressable>
              {onOpenFocus ? (
                <Pressable onPress={onOpenFocus} className="mt-0.5">
                  <Text className="text-[11px] font-medium text-muted-foreground">Focus</Text>
                </Pressable>
              ) : (
                <Text className="mt-0.5 text-[11px] font-medium text-muted-foreground">Focus</Text>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Presets / Active Controls */}
      {active ? (
        <View className="mt-3 flex-row items-center gap-1.5">
          <Pressable
            onPress={togglePause}
            className="h-8 w-8 items-center justify-center rounded-xl border border-border bg-background"
          >
            {isRunning ? (
              <Pause size={13} color={isDark ? "#fafaf9" : "#1c1917"} />
            ) : (
              <Play size={13} color={isDark ? "#fafaf9" : "#1c1917"} />
            )}
          </Pressable>
          <Pressable
            onPress={finishSession}
            className="h-8 flex-row items-center gap-1 rounded-xl bg-primary px-3"
          >
            <Square size={10} color="#ffffff" fill="#ffffff" />
            <Text className="text-[11px] font-semibold text-white">Finish</Text>
          </Pressable>
        </View>
      ) : (
        <View className="mt-3 flex-row items-center gap-1.5">
          {presets.map((m) => {
            const sel = selectedMin === m;
            return (
              <Pressable
                key={m}
                onPress={() => setSelectedMin(m)}
                style={
                  sel
                    ? { backgroundColor: accent }
                    : {
                        backgroundColor: isDark ? "rgba(28,25,23,0.8)" : "rgba(255,255,255,0.8)",
                        borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(28,25,23,0.1)",
                        borderWidth: 1,
                      }
                }
                className="min-w-[34px] items-center rounded-xl px-2.5 py-1"
              >
                <Text
                  style={{
                    color: sel ? "#ffffff" : isDark ? "#a8a29e" : "#78716c",
                    fontVariant: ["tabular-nums"],
                  }}
                  className="text-[11px] font-semibold"
                >
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
