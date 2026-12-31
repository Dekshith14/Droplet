import { useEffect, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { toast } from "sonner";
import { todayISO, uid, type PersonalPlannerState } from "@/lib/personalPlanner";

interface Props {
  state: PersonalPlannerState;
  update: (updater: (prev: PersonalPlannerState) => PersonalPlannerState) => void;
  onOpenFocus?: () => void;
  compact?: boolean;
}

export function playFocusChime() {
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
  } catch {
    /* ignore */
  }
}

export function FocusRingCard({ state, update, onOpenFocus, compact = false }: Props) {
  const presets = state.profile.focusLengths;
  const [selectedMin, setSelectedMin] = useState<number>(presets[0] || 25);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const active = state.focus.active;

  const isRunning = Boolean(active && active.pausedRemainingSec == null);

  useEffect(() => {
    if (!isRunning || !active) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNowMs(n);
      const totalSec = active.durationMin * 60;
      const elapsedSec = Math.floor((n - active.startedAt) / 1000);
      if (elapsedSec >= totalSec) {
        window.clearInterval(id);
        playFocusChime();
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
        toast.success(`Focus complete · +${completedMin} min`);
      }
    }, 500);
    return () => window.clearInterval(id);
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
  const radius = 52;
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
          label: "Focus session",
          pausedRemainingSec: null,
        },
      },
    }));
  }

  function togglePause() {
    if (!active) return;
    if (active.pausedRemainingSec != null) {
      // Resume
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
      // Pause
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
    const elapsedMin = Math.max(
      1,
      Math.round((active.durationMin * 60 - remainingSec) / 60)
    );
    update((prev) => ({
      ...prev,
      focus: {
        active: null,
        sessions:
          elapsedMin >= 1
            ? [
                {
                  id: uid(),
                  date: todayISO(),
                  minutes: elapsedMin,
                  label: active.label || "Focus session",
                  completedAt: new Date().toISOString(),
                },
                ...prev.focus.sessions,
              ]
            : prev.focus.sessions,
      },
    }));
    toast.success(`Logged ${elapsedMin} min focus`);
  }

  return (
    <div
      className={`glass-card flex flex-col items-center justify-between rounded-3xl ${
        compact ? "p-4" : "p-6"
      }`}
    >
      {/* Glowing Ring Dial */}
      <div className={`relative flex items-center justify-center ${compact ? "h-28 w-28" : "h-40 w-40"}`}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90 overflow-visible">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="5.5"
            className="text-muted/80"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - frac)}
            style={{
              opacity: active && active.pausedRemainingSec != null ? 0.5 : 1,
              filter: "drop-shadow(0 0 8px rgba(234, 88, 12, 0.55))",
              transition: "stroke-dashoffset 0.35s ease",
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {active ? (
            <button
              type="button"
              onClick={togglePause}
              className="flex flex-col items-center tap"
              title={isRunning ? "Pause" : "Resume"}
            >
              <span className={`font-bold text-foreground tabular-nums ${compact ? "text-xl" : "text-3xl"}`}>
                {mm}:{ss}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-primary">
                {isRunning ? "Running" : "Paused"}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={startSession}
                aria-label={`Start ${selectedMin} minute focus`}
                className="flex items-center gap-1 text-foreground transition-transform hover:scale-105 tap"
              >
                <Play className="h-3.5 w-3.5 fill-primary text-primary" />
                <span className={`font-semibold tabular-nums ${compact ? "text-2xl" : "text-3xl"}`}>
                  {selectedMin}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenFocus}
                className="mt-0.5 text-[11px] font-medium text-muted-foreground hover:text-primary"
              >
                Focus
              </button>
            </>
          )}
        </div>
      </div>

      {/* Controls / Presets */}
      {active ? (
        <div className="mt-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePause}
            aria-label={isRunning ? "Pause" : "Resume"}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background text-foreground hover:bg-muted tap"
          >
            {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={finishSession}
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-primary px-3 text-[11px] font-semibold text-primary-foreground hover:opacity-90 tap"
          >
            <Square className="h-2.5 w-2.5 fill-current" /> Finish
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-1.5">
          {presets.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMin(m)}
              className={`min-w-[38px] rounded-xl px-2.5 py-1 text-xs font-medium tabular-nums transition-colors tap ${
                selectedMin === m
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-border bg-background/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
