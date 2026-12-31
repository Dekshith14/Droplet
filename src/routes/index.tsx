import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Mic,
  Check,
  Download,
  Globe,
  Smartphone,
  Sparkles,
  FileEdit,
  BarChart3,
  Flame,
  Droplets,
  Dumbbell,
  Timer,
  SlidersHorizontal,
  Bell,
  CalendarDays,
  BookOpen,
  Sun,
  Briefcase,
  LayoutGrid,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import { format } from "date-fns";
import { LATEST_RELEASE, LATEST_ANDROID_APK_URL, RELEASES } from "@/lib/releases";
import { AmbientLightLayer, PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { AnatomyBody } from "@/components/personal/AnatomyBody";
import { WaterGlass } from "@/components/personal/WaterGlass";
import { MUSCLE_LABELS, type MuscleId } from "@/lib/bodyAnatomy";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Droplet — Personal Wellness, Habits & Work Intelligence" },
      {
        name: "description",
        content:
          "Start on Droplet Homepage and choose Personal (habits, pouring water glass, interactive workout anatomy, focus timer, offline NLP planner & streaks) or Professional (voice-to-evidence wins, recaps, patterns & review drafts) — synced across Web and Android.",
      },
    ],
  }),
});

function LayeredGlassShowcase() {
  const [mode, setMode] = useState<"personal" | "professional">("personal");
  const [heroWaterMl, setHeroWaterMl] = useState(1250);
  const [heroPour, setHeroPour] = useState(0);
  const miniHeatmap = [0, 2, 3, 2, 4, 3, 4];
  const cellColors = [
    "bg-muted",
    "bg-orange-200 dark:bg-orange-950",
    "bg-orange-300 dark:bg-orange-800",
    "bg-orange-500",
    "bg-orange-600 dark:bg-orange-400",
  ];

  function pourHeroWater() {
    setHeroWaterMl((w) => (w >= 2500 ? 500 : w + 250));
    setHeroPour((p) => p + 1);
  }

  return (
    <div className="relative mx-auto w-full max-w-[490px] pt-8 pb-8 sm:px-4">
      <div
        className="pointer-events-none absolute -inset-4 rounded-[32px] blur-3xl opacity-70"
        style={{
          background:
            "radial-gradient(circle at 60% 40%, var(--ambient-primary), var(--ambient-secondary) 55%, transparent 80%)",
        }}
        aria-hidden="true"
      />

      {/* Plane 1: Back glass layer — Personal Streak & Heatmap */}
      <div className="glass-panel relative ml-auto mb-[-30px] mr-2 w-[86%] rounded-2xl p-4 sm:mr-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="type-micro text-foreground">21d personal streak</p>
              <p className="type-micro text-muted-foreground">5 freezes left this month</p>
            </div>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            {miniHeatmap.map((lvl, idx) => (
              <span
                key={idx}
                className={`h-3 w-3 rounded-[3px] ${cellColors[lvl]}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Plane 2: Elevated primary glass layer — Interactive Dual-Mode Switcher */}
      <div className="glass-elevated relative z-10 mt-4 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="type-micro text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
          <div className="glass-panel inline-flex items-center rounded-full p-0.5">
            <button
              type="button"
              onClick={() => setMode("personal")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-all tap ${
                mode === "personal"
                  ? "bg-gradient-brand text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Personal
            </button>
            <button
              type="button"
              onClick={() => setMode("professional")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-all tap ${
                mode === "professional"
                  ? "bg-gradient-brand text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Briefcase className="h-3 w-3" />
              Professional
            </button>
          </div>
        </div>

        {mode === "personal" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs text-muted-foreground flex items-center justify-between gap-2">
              <span className="truncate">&quot;gym chest at 7, 250 ml water, deep focus 25m&quot;</span>
              <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary shrink-0">
                NLP parsed
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div className="glass-panel flex items-center gap-2.5 rounded-2xl p-3">
                <AnatomyBody activeMuscles={["chest", "deltoids", "triceps"]} className="h-28 w-14 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Workout</p>
                  <p className="font-serif text-base font-semibold text-foreground truncate">Push Day</p>
                  <p className="text-[10px] text-primary font-medium mt-0.5">3 muscles lit</p>
                </div>
              </div>

              <div className="glass-panel flex items-center gap-2.5 rounded-2xl p-3">
                <WaterGlass
                  fraction={heroWaterMl / 2500}
                  pourSignal={heroPour}
                  onPourClick={pourHeroWater}
                  className="h-28 w-16 shrink-0"
                  title="Tap glass to pour +250 ml"
                />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Tap glass</p>
                  <p className="font-serif text-base font-semibold text-foreground tabular-nums">
                    {heroWaterMl >= 1000 ? `${(heroWaterMl / 1000).toFixed(2)} L` : `${heroWaterMl} ml`}
                  </p>
                  <button
                    type="button"
                    onClick={pourHeroWater}
                    className="mt-1 rounded-lg bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary hover:bg-primary/20 tap"
                  >
                    +250 ml
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-center justify-between gap-2">
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 type-micro text-primary">
                <Mic className="h-3 w-3" />
                Voice · 0:34
              </span>
              <span className="type-micro text-muted-foreground">Evidence log</span>
            </div>

            <div className="mt-4 space-y-3.5 font-serif text-[18px] leading-snug text-foreground">
              <p>Profiled slow Postgres queries and cut p95 latency from 480ms to 145ms.</p>
              <p>
                Synthesized 14 support tickets into{" "}
                <span className="inline-block whitespace-nowrap rounded-lg bg-primary/12 px-2 py-0.5 text-primary">
                  3 onboarding fixes
                </span>
                .
              </p>
              <p>Paired with Maya to unblock the release pipeline.</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-border/60 pt-4">
              {[
                { label: "Ownership", pct: "90%" },
                { label: "Collaboration", pct: "85%" },
              ].map((b) => (
                <span
                  key={b.label}
                  className="glass-panel inline-flex items-center gap-2 rounded-xl px-3 py-1.5 type-micro text-foreground"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span>{b.label}</span>
                  <span className="text-muted-foreground">{b.pct}</span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Plane 3: Foreground docked glass extraction pill */}
      <div className="glass-card relative z-20 -mt-4 ml-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 sm:ml-6">
        <LayoutGrid className="h-3.5 w-3.5 text-primary" />
        <span className="type-micro text-foreground">
          Droplet Homepage · Personal &amp; Professional · Offline Sync
        </span>
      </div>
    </div>
  );
}

function InteractivePersonalPlayground() {
  const [muscles, setMuscles] = useState<MuscleId[]>(["chest", "deltoids", "quadriceps"]);
  const [waterMl, setWaterMl] = useState(1500);
  const [pourSignal, setPourSignal] = useState(0);
  const [celebrateSignal, setCelebrateSignal] = useState(0);
  const [focusMins, setFocusMins] = useState<25 | 50 | 90>(25);
  const [focusActive, setFocusActive] = useState(false);

  function toggleMuscle(m: MuscleId) {
    setMuscles((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  }

  function addWater(ml: number) {
    setWaterMl((cur) => {
      const next = Math.min(2500, cur + ml);
      if (cur < 2500 && next >= 2500) setCelebrateSignal((c) => c + 1);
      return next;
    });
    setPourSignal((p) => p + 1);
  }

  const focusCirc = 2 * Math.PI * 44;

  return (
    <div className="glass-elevated rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 type-micro font-semibold text-primary">
            <Sparkles className="h-3 w-3" /> Personal Space
          </span>
          <h3 className="type-h2 mt-3 text-foreground">
            Interactive Wellness &amp; Life Planner
          </h3>
          <p className="mt-1 type-meta text-muted-foreground">
            Try the widgets below — flip &amp; tap muscles, pour water, or pick a focus timer.
          </p>
        </div>
        <span className="glass-panel rounded-full px-3 py-1 type-micro text-muted-foreground">
          Try live
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {/* 1) Interactive Anatomy Body */}
        <div className="glass-card flex flex-col items-center justify-between rounded-2xl p-4">
          <div className="flex w-full items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Dumbbell className="h-3.5 w-3.5 text-primary" /> Workout Body
            </span>
            <span className="text-[11px] font-medium text-primary">{muscles.length} lit</span>
          </div>
          <AnatomyBody
            interactive
            showToggle
            activeMuscles={muscles}
            onToggleMuscle={toggleMuscle}
            className="h-44 w-24"
          />
          <p className="mt-2 text-center text-[11px] text-muted-foreground line-clamp-1">
            {muscles.length > 0
              ? muscles.map((m) => MUSCLE_LABELS[m]).join(" · ")
              : "Tap muscles to target"}
          </p>
        </div>

        {/* 2) Interactive Pouring Water Glass */}
        <div className="glass-card flex flex-col items-center justify-between rounded-2xl p-4">
          <div className="flex w-full items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Droplets className="h-3.5 w-3.5 text-primary" /> Pouring Glass
            </span>
            <span className="text-[11px] font-semibold text-primary tabular-nums">
              {Math.round((waterMl / 2500) * 100)}%
            </span>
          </div>
          <WaterGlass
            fraction={waterMl / 2500}
            pourSignal={pourSignal}
            celebrateSignal={celebrateSignal}
            onPourClick={() => addWater(250)}
            className="h-44 w-28"
            title="Tap to pour +250 ml"
          />
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => addWater(250)}
              className="rounded-xl bg-gradient-brand px-2.5 py-1 text-[11px] font-semibold text-primary-foreground tap"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => addWater(500)}
              className="rounded-xl border border-border bg-background/70 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-primary/40 tap"
            >
              +500 ml
            </button>
            <button
              type="button"
              onClick={() => {
                setWaterMl(500);
                setPourSignal((p) => p + 1);
              }}
              aria-label="Reset demo glass"
              className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-background/70 text-muted-foreground hover:text-foreground tap"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* 3) Focus Pomodoro Dial */}
        <div className="glass-card flex flex-col items-center justify-between rounded-2xl p-4">
          <div className="flex w-full items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Timer className="h-3.5 w-3.5 text-primary" /> Focus Ring
            </span>
            <span className="text-[11px] text-muted-foreground">Pomodoro</span>
          </div>

          <button
            type="button"
            onClick={() => setFocusActive((a) => !a)}
            className="relative flex h-32 w-32 items-center justify-center tap"
          >
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 overflow-visible">
              <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="5" className="text-muted/80" />
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={focusCirc}
                strokeDashoffset={focusActive ? focusCirc * 0.28 : 0}
                style={{
                  filter: "drop-shadow(0 0 8px rgba(234, 88, 12, 0.55))",
                  transition: "stroke-dashoffset 0.45s ease",
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="flex items-center gap-1">
                {focusActive ? (
                  <Pause className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-primary text-primary" />
                )}
                <span className="text-2xl font-bold text-foreground tabular-nums">{focusMins}</span>
              </div>
              <span className="text-[10px] font-medium text-primary">
                {focusActive ? "Running" : "Tap to start"}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            {([25, 50, 90] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setFocusMins(m);
                  setFocusActive(false);
                }}
                className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors tap ${
                  focusMins === m
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Additional Personal Planner Capabilities */}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          {
            icon: Sparkles,
            title: "Offline single-sentence NLP capture",
            desc: 'Type or speak "gym at 8, 500 ml water, call Sam tomorrow" — parsed locally without internet.',
          },
          {
            icon: Flame,
            title: "Daily goal heatmap, streaks & 5 freezes",
            desc: "Personal streak consistency graph with 5 monthly grace days & synced Android Home widget.",
          },
          {
            icon: Bell,
            title: "Multi-stage personal goal reminders",
            desc: "Alerts at -10m, -5m, -2m, -1m & goal time via native Android AlarmManager + Web notifications.",
          },
          {
            icon: CalendarDays,
            title: "Week / Month plan, Journal & .ics export",
            desc: "Aligned 7-day selector, recurring rules, mood journal, and one-click calendar (.ics) + JSON backup.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glass-panel flex items-start gap-3 rounded-2xl p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="type-meta font-semibold text-foreground">{title}</p>
              <p className="mt-0.5 type-micro text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepCard({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="glass-panel rounded-2xl p-6 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/25">
      <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-xl bg-primary/12 type-micro font-semibold text-primary">
        {n}
      </div>
      <h3 className="type-h3 text-foreground">{title}</h3>
      <p className="mt-2 type-meta text-muted-foreground">{body}</p>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader active="home" floating />

      {/* Full-Bleed Hero */}
      <section className="relative flex min-h-[100dvh] w-full flex-col justify-center overflow-hidden border-b border-border/60 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <AmbientLightLayer variant="hero" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-8 lg:grid-cols-12 lg:gap-8">
          <div className="animate-hero-enter lg:col-span-7">
            <Link
              to="/whats-new"
              className="glass-panel mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 type-micro text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="inline-block h-2 w-2 rounded-full bg-primary" />
              <span>{LATEST_RELEASE.version} · Personal Planner &amp; Professional Evidence</span>
              <ArrowRight className="h-3 w-3" />
            </Link>

            <h1 className="type-display max-w-[16ch] text-foreground">
              One calm home for{" "}
              <span className="italic text-primary">life</span> and{" "}
              <span className="italic text-primary">work</span>
            </h1>

            <p className="type-lead mt-6 max-w-[48ch] text-muted-foreground">
              Launch into Personal (habits, streaks, reminders, pouring hydration glass, workout
              anatomy, focus timer &amp; planner) or Professional (voice-to-evidence wins, AI
              recaps, behaviour radar &amp; review drafts) — synced across Web and Android.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/app">
                <Button
                  size="lg"
                  className="group h-12 rounded-2xl px-8 text-base font-medium shadow-elegant tap"
                >
                  <Globe className="mr-2 h-4 w-4" />
                  Open web app
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <a href={LATEST_ANDROID_APK_URL} download>
                <Button
                  size="lg"
                  variant="ghost"
                  className="glass-card h-12 rounded-2xl px-6 text-base font-medium text-foreground hover:bg-card/90 tap"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Android App
                </Button>
              </a>
              <a
                href="#workspaces"
                className="inline-flex h-12 items-center gap-1.5 px-2 type-meta font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <span>Explore both spaces</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 type-micro text-muted-foreground">
              <span className="whitespace-nowrap">Latest {LATEST_RELEASE.version}</span>
              <span className="whitespace-nowrap">Updated {LATEST_RELEASE.date}</span>
              {LATEST_RELEASE.apkSize && (
                <span className="whitespace-nowrap">{LATEST_RELEASE.apkSize}</span>
              )}
            </div>
          </div>

          <div className="animate-hero-enter lg:col-span-5" style={{ animationDelay: "90ms" }}>
            <LayeredGlassShowcase />
          </div>
        </div>
      </section>

      {/* Two Workspaces: Interactive Personal Playground + Professional Intelligence */}
      <section id="workspaces" className="relative scroll-mt-24 py-24">
        <AmbientLightLayer variant="subtle" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 space-y-14">
          <div className="max-w-3xl">
            <p className="type-micro text-primary">Two Focused Workspaces</p>
            <h2 className="type-h1 mt-2 text-foreground">
              Built for personal momentum and career clarity
            </h2>
            <p className="type-lead mt-4 text-muted-foreground">
              Choose Personal or Professional from the Droplet Homepage anytime — both share one
              unified Sunkissed Orange system, instant Light/Dark themes, and customizable layouts.
            </p>
          </div>

          {/* Personal Interactive Showcase */}
          <InteractivePersonalPlayground />

          {/* Professional Showcase + Platform Capabilities */}
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Professional Space Card */}
            <div className="glass-elevated rounded-3xl p-6 sm:p-8 lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 type-micro font-semibold text-primary">
                    <Briefcase className="h-3 w-3" /> Professional Space
                  </span>
                  <h3 className="type-h2 mt-3 text-foreground">
                    Evidence-backed reviews without the scramble
                  </h3>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { icon: Sparkles, title: "AI Recaps", desc: "Weekly & 4/8-week deltas" },
                  { icon: BarChart3, title: "Patterns", desc: "Radar & behaviour signals" },
                  { icon: FileEdit, title: "Drafts", desc: "1:1, sprint & self-review" },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="glass-panel rounded-2xl p-4">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="type-meta font-semibold text-foreground">{title}</p>
                    <p className="mt-1 type-micro text-muted-foreground">{desc}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Voice recording (Whisper) & quick daily win text log",
                  "Auto-structured Impact, Behaviours %, & Challenges",
                  "1-Click Slack & Email check-in formatting",
                  "Quarter PDF (embedded charts) & Full-Year Markdown exports",
                ].map((item) => (
                  <div key={item} className="glass-panel flex items-start gap-2.5 rounded-2xl p-3.5 type-micro text-foreground/90">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Unified Platform Features Card */}
            <div className="glass-card rounded-3xl p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between space-y-5">
              <div>
                <span className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 type-micro text-muted-foreground">
                  Across Web &amp; Android
                </span>
                <h3 className="type-h2 mt-3 text-foreground">
                  Arrange every panel your way
                </h3>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: LayoutGrid,
                    title: "Droplet Homepage + Segmented Switcher",
                    desc: "Open to Personal or Professional directly, and flip modes in one tap at top-right.",
                  },
                  {
                    icon: SlidersHorizontal,
                    title: "Drag-and-Drop & Mobile Sizing",
                    desc: "Reorder widgets & sections, pick 2-Column, 4-Across, or Stacked on Web and Half/Full rows on Android.",
                  },
                  {
                    icon: Sun,
                    title: "Light & Dark Switcher Everywhere",
                    desc: "Instant Sunkissed Ivory and Obsidian Dark switching from any workspace screen.",
                  },
                  {
                    icon: BookOpen,
                    title: "Offline Queue + Supabase Cloud Sync",
                    desc: "Keep logging with zero connectivity on Android or Web; syncs seamlessly once online.",
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="glass-panel flex items-start gap-3 rounded-2xl p-3.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="type-meta font-semibold text-foreground">{title}</p>
                      <p className="mt-0.5 type-micro text-muted-foreground leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Choose Your Platform */}
      <section id="download" className="relative scroll-mt-24 overflow-hidden border-t border-border/60 py-24">
        <AmbientLightLayer variant="subtle" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="type-micro text-primary">Get Droplet</p>
            <h2 className="type-h1 mt-2 text-foreground">
              Install the app or start on the web
            </h2>
            <p className="type-lead mt-4 text-muted-foreground">
              Your Personal planner, wellness logs, work entries, targets, and drafts stay in sync
              across Android and browser.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {/* Android Flagship Card */}
            <div className="glass-elevated flex flex-col justify-between rounded-3xl p-8">
              <div>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
                    <Smartphone className="h-6 w-6" />
                  </div>
                  <span className="glass-panel rounded-full px-3 py-1 type-micro text-primary">
                    {LATEST_RELEASE.version} · Flagship APK
                  </span>
                </div>
                <h3 className="type-h2 text-foreground">Android App</h3>
                <p className="mt-2 type-body text-muted-foreground">
                  Native Personal &amp; Professional workspaces with interactive wellness widgets,
                  offline capture, native reminders, and home screen widget.
                </p>
                <ul className="mt-6 space-y-3 type-meta text-foreground/90">
                  {[
                    "Personal & Professional chooser with interactive Workout body & Water glass",
                    "Offline session cache, NLP quick capture & auto-syncing queue",
                    "Native AlarmManager reminders (-10m to 0m) & Home Screen streak widget",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 space-y-3">
                <a href={LATEST_ANDROID_APK_URL} download className="block">
                  <Button size="lg" className="h-12 w-full rounded-2xl font-medium shadow-elegant tap">
                    <Download className="mr-2 h-4 w-4" />
                    Download APK ({LATEST_RELEASE.version})
                  </Button>
                </a>
                <p className="text-center type-micro text-muted-foreground">
                  Android 7.0+ · {LATEST_RELEASE.apkSize ?? "Direct APK install"}
                </p>
              </div>
            </div>

            {/* Web App Card */}
            <div className="glass-card flex flex-col justify-between rounded-3xl p-8">
              <div>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div className="glass-panel flex h-12 w-12 items-center justify-center rounded-2xl text-foreground">
                    <Globe className="h-6 w-6" />
                  </div>
                  <span className="glass-panel rounded-full px-3 py-1 type-micro text-muted-foreground">
                    No install required
                  </span>
                </div>
                <h3 className="type-h2 text-foreground">Web App</h3>
                <p className="mt-2 type-body text-muted-foreground">
                  Run both Personal Planner and Professional Evidence in any desktop or mobile
                  browser with full drag-and-drop layout customization.
                </p>
                <ul className="mt-6 space-y-3 type-meta text-foreground/90">
                  {[
                    "Drag-and-drop dashboard ordering (2 Columns, 4 Across, Stacked)",
                    "Personal Week/Month planner, Goals, Journal & .ics / JSON exports",
                    "Full Review Drafts wizard with Slack, Email, PDF & Markdown exports",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Link to="/signup" className="flex-1">
                  <Button
                    size="lg"
                    className="h-12 w-full rounded-2xl bg-foreground font-medium text-background hover:bg-foreground/90 tap"
                  >
                    Create account
                  </Button>
                </Link>
                <Link to="/login" className="flex-1">
                  <Button
                    size="lg"
                    variant="outline"
                    className="glass-panel h-12 w-full rounded-2xl font-medium tap"
                  >
                    Log in
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="process" className="relative scroll-mt-24 border-t border-border/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="type-micro text-primary">How it flows</p>
            <h2 className="type-h1 mt-2 text-foreground">
              Every routine and win in three steps
            </h2>
            <p className="type-lead mt-4 text-muted-foreground">
              Whether logging a personal workout and 500 ml of water or capturing a release win at
              work, Droplet keeps both effortless.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <StepCard
              n={1}
              title="Choose Personal or Professional"
              body="Open Droplet Homepage and step into Personal wellness & planning or Professional work capture with one tap."
            />
            <StepCard
              n={2}
              title="Capture in seconds"
              body="Use offline single-sentence NLP, tap-to-pour widgets and interactive muscles in Personal, or voice/text entries in Professional."
            />
            <StepCard
              n={3}
              title="Review, export & stay consistent"
              body="Keep personal streaks alive with 5 monthly freezes and reminders, and generate AI recaps, PDFs, or 1:1 drafts at work."
            />
          </div>
        </div>
      </section>

      {/* Latest Releases Preview */}
      <section className="relative border-t border-border/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="type-micro text-primary">Releases & Updates</p>
              <h2 className="type-h1 mt-2 text-foreground">
                Built and shipped in the open
              </h2>
            </div>
            <Link to="/whats-new">
              <Button variant="outline" className="glass-panel h-10 rounded-xl px-5 font-medium tap">
                View all releases
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {RELEASES.slice(0, 3).map((r) => (
              <Link
                key={r.version}
                to="/whats-new"
                className="glass-panel group rounded-2xl p-6 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-primary/12 px-3 py-0.5 type-micro text-primary">
                    {r.version}
                  </span>
                  <span className="type-micro text-muted-foreground">{r.date}</span>
                </div>
                <h3 className="type-h3 mt-4 text-foreground group-hover:text-primary transition-colors">
                  {r.title}
                </h3>
                <p className="mt-2 line-clamp-3 type-meta text-muted-foreground">{r.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.platforms.map((p) => (
                    <span
                      key={p}
                      className="rounded-lg bg-muted/80 px-2.5 py-0.5 type-micro text-muted-foreground"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
