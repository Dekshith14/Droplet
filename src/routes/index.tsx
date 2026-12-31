import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Mic,
  Type,
  Check,
  Download,
  Globe,
  Smartphone,
  Sparkles,
  FileEdit,
  BarChart3,
  Flame,
} from "lucide-react";
import { format } from "date-fns";
import { LATEST_RELEASE, LATEST_ANDROID_APK_URL, RELEASES } from "@/lib/releases";
import { AmbientLightLayer, PublicFooter, PublicHeader } from "@/components/PublicChrome";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Droplet — Work Performance Intelligence" },
      {
        name: "description",
        content:
          "Capture your work as you go. Use Droplet on the web or install the Android app to turn daily wins into review-ready evidence.",
      },
    ],
  }),
});

function LayeredGlassShowcase() {
  const miniHeatmap = [0, 2, 3, 2, 4, 3, 4];
  const cellColors = [
    "bg-muted",
    "bg-orange-200 dark:bg-orange-950",
    "bg-orange-300 dark:bg-orange-800",
    "bg-orange-500",
    "bg-orange-600 dark:bg-orange-400",
  ];

  return (
    <div className="relative mx-auto w-full max-w-[480px] pt-8 pb-8 sm:px-4">
      {/* Local ambient glow refracted through glass layers */}
      <div
        className="pointer-events-none absolute -inset-4 rounded-[32px] blur-3xl opacity-70"
        style={{
          background:
            "radial-gradient(circle at 60% 40%, var(--ambient-primary), var(--ambient-secondary) 55%, transparent 80%)",
        }}
        aria-hidden="true"
      />

      {/* Plane 1: Back glass layer — Consistency Streak Card */}
      <div className="glass-panel relative ml-auto mb-[-32px] mr-2 w-[84%] rounded-2xl p-4 sm:mr-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="type-micro text-foreground">21d active streak</p>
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

      {/* Plane 2: Elevated primary glass layer — Daily Win Entry */}
      <div className="glass-elevated relative z-10 mt-4 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <p className="type-micro text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
          <span className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 type-micro text-primary">
            <Mic className="h-3 w-3" />
            Voice · 0:34
          </span>
        </div>

        <div className="mt-6 space-y-4 font-serif text-[19px] leading-snug text-foreground">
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

        <div className="mt-6 flex flex-wrap gap-2 border-t border-border/60 pt-4">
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
      </div>

      {/* Plane 3: Foreground docked glass extraction pill */}
      <div className="glass-card relative z-20 -mt-4 ml-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 sm:ml-6">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="type-micro text-foreground">Structured automatically · Synced offline</span>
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
              <span>{LATEST_RELEASE.version} · Personal &amp; Professional Workspaces</span>
              <ArrowRight className="h-3 w-3" />
            </Link>

            <h1 className="type-display max-w-[16ch] text-foreground">
              Your performance review shouldn&apos;t rely on{" "}
              <span className="italic text-primary">vibes</span>
            </h1>

            <p className="type-lead mt-6 max-w-[46ch] text-muted-foreground">
              Capture daily wins by voice or text. Droplet turns them into structured evidence,
              weekly recaps, and review-ready drafts — synced across Web and Android.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/app">
                <Button
                  size="lg"
                  className="group h-12 rounded-2xl px-8 text-base font-medium shadow-elegant tap"
                >
                  <Globe className="mr-2 h-4 w-4" />
                  Use web app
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

      {/* Choose Your Platform */}
      <section id="download" className="relative scroll-mt-24 overflow-hidden py-24">
        <AmbientLightLayer variant="subtle" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="type-micro text-primary">Get Droplet</p>
            <h2 className="type-h1 mt-2 text-foreground">
              Install the app or start on the web
            </h2>
            <p className="type-lead mt-4 text-muted-foreground">
              Your entries, targets, recaps, and drafts sync seamlessly between the Android app
              and the browser.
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
                  Native experience with offline viewing & entry queue, persistent native goal
                  reminders, and home screen consistency widget.
                </p>
                <ul className="mt-6 space-y-3 type-meta text-foreground/90">
                  {[
                    "Offline session cache & auto-syncing quick log",
                    "100% native AlarmManager goal reminders (-10m to 0m)",
                    "Home Screen streak widget & 5 monthly streak freezes",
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
                  Run Droplet right in any desktop or mobile browser. Ideal for reviewing weekly
                  recaps, writing drafts, and exporting reports.
                </p>
                <ul className="mt-6 space-y-3 type-meta text-foreground/90">
                  {[
                    "Works instantly on desktop, Mac, iOS & Android",
                    "Full Drafts wizard (1:1, self-assessment, custom)",
                    "One-click Slack, Email, PDF & Markdown exports",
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
              Capture what matters in seconds
            </h2>
            <p className="type-lead mt-4 text-muted-foreground">
              At the end of the day, drop one quick note. One sentence, a few bullets, or a short
              voice memo.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2 lg:items-start">
            <div className="grid gap-4">
              <StepCard
                n={1}
                title="Speak or type"
                body="Voice notes or quick text. Add blockers or backdate missed days anytime."
              />
              <StepCard
                n={2}
                title="Structured automatically"
                body="Entries turn into clear What I did bullets, Impact statements, and detected behaviours."
              />
              <StepCard
                n={3}
                title="Generate drafts & recaps"
                body="Weekly recaps, multi-week milestone reports, and review-ready 1:1 or self-assessment drafts."
              />
            </div>

            <div className="glass-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <p className="type-micro text-muted-foreground">Live workflow</p>
                <div className="glass-panel inline-flex rounded-full p-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1 type-micro text-foreground shadow-soft">
                    <Mic className="h-3.5 w-3.5 text-primary" /> Voice
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 type-micro text-muted-foreground">
                    <Type className="h-3.5 w-3.5" /> Text
                  </span>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {[
                  { icon: Sparkles, title: "AI Recap", desc: "Wins, deltas & focus" },
                  { icon: BarChart3, title: "Patterns", desc: "Radar & signal map" },
                  { icon: FileEdit, title: "Drafts", desc: "5 review templates" },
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

              <div className="glass-panel mt-6 rounded-2xl p-4 sm:p-6">
                <p className="type-micro text-muted-foreground">Behaviour Highlights</p>
                <div className="mt-4 space-y-3 type-meta">
                  {[
                    ["Ownership", "90%"],
                    ["Collaboration", "85%"],
                    ["Continuous Improvement", "80%"],
                  ].map(([label, pct]) => (
                    <div key={label} className="flex items-center justify-between gap-4">
                      <span className="text-foreground">{label}</span>
                      <span className="rounded-full bg-primary/12 px-3 py-1 type-micro text-primary">
                        {pct}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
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
