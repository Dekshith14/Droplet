import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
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
} from "lucide-react";
import { format } from "date-fns";
import { LATEST_RELEASE, LATEST_ANDROID_APK_URL, RELEASES } from "@/lib/releases";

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

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <Logo className="h-7 w-7" />
      <span className="font-serif text-2xl font-bold tracking-tight">Droplet</span>
      <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium tracking-wider text-muted-foreground">
        {LATEST_RELEASE.version}
      </span>
    </Link>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
      {children}
    </div>
  );
}

function HeroCard() {
  return (
    <div className="relative mx-auto w-full max-w-md rotate-[2deg] rounded-3xl border border-border bg-card p-7 shadow-elegant sm:p-8">
      <span className="absolute -top-3 right-6 rounded-full bg-gradient-brand px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground shadow-soft">
        Today
      </span>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {format(new Date(), "EEEE, MMMM d")}
      </p>
      <div className="mt-5 space-y-4 font-serif text-lg leading-snug">
        <p>Profiled slow Postgres queries and cut p95 latency from 480ms to 145ms.</p>
        <p>
          Synthesized 14 support tickets into{" "}
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">
            3 onboarding fixes
          </span>
          .
        </p>
        <p>Paired with Maya to unblock the release pipeline.</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
        {[
          { label: "Ownership", pct: "90%" },
          { label: "Collaboration", pct: "85%" },
        ].map((b) => (
          <span
            key={b.label}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
          >
            <span>{b.label}</span>
            <span className="opacity-70">{b.pct}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function StepCard({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
      <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-full border border-primary/25 bg-accent text-sm font-semibold text-primary">
        {n}
      </div>
      <h3 className="font-serif text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm md:flex">
            <a href="#download" className="text-muted-foreground hover:text-foreground">
              Download
            </a>
            <Link to="/how-it-works" className="text-muted-foreground hover:text-foreground">
              How it works
            </Link>
            <Link to="/whats-new" className="text-muted-foreground hover:text-foreground">
              Releases
            </Link>
            <Link to="/login" className="text-muted-foreground hover:text-foreground">
              Log in
            </Link>
            <Link to="/app">
              <Button size="sm" className="rounded-full px-5">
                Open web app
              </Button>
            </Link>
          </nav>
          <Link to="/app" className="md:hidden">
            <Button size="sm" className="rounded-full px-4">
              Open app
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(234, 88, 12, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(234, 88, 12, 0.06) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24 lg:py-28">
          <div>
            <Eyebrow>Work Performance Intelligence</Eyebrow>
            <h1 className="font-serif text-5xl font-bold leading-[1.06] tracking-tight sm:text-6xl">
              Your performance review shouldn't rely on{" "}
              <span className="relative italic">
                vibes
                <span
                  className="absolute -bottom-1 left-0 right-0 -z-10 h-2.5 rounded bg-[#ffc400]/55"
                  aria-hidden="true"
                />
              </span>
            </h1>
            <p className="mt-6 max-w-md text-base text-muted-foreground sm:text-lg">
              Capture daily wins by voice or text. Droplet turns them into structured evidence,
              weekly recaps, and review-ready drafts — synced across Web and Android.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/app">
                <Button size="lg" className="group rounded-full px-7">
                  <Globe className="mr-2 h-4 w-4" />
                  Use web app
                  <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <a href={LATEST_ANDROID_APK_URL} download>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full border-border bg-card px-6 hover:bg-muted"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Android App
                </Button>
              </a>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-block h-2 w-2 rounded-full bg-primary" />
              <span>
                Latest release{" "}
                <Link to="/whats-new" className="font-semibold text-foreground underline">
                  {LATEST_RELEASE.version}
                </Link>{" "}
                · Updated {LATEST_RELEASE.date}
              </span>
            </p>
          </div>
          <div className="relative flex justify-center md:justify-end">
            <HeroCard />
          </div>
        </div>
      </section>

      {/* Choose Your Platform (Install App vs Web App) */}
      <section id="download" className="border-t border-border/70 bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
          <Eyebrow>Get Droplet</Eyebrow>
          <h2 className="max-w-2xl font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Install the app or start on the web
          </h2>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            Your entries, targets, recaps, and drafts sync instantly between the Android app and
            the browser.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Android App Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-primary/25 bg-card p-8 shadow-elegant">
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
                    <Smartphone className="h-6 w-6" />
                  </div>
                  <span className="rounded-full border border-primary/25 bg-accent px-3 py-1 text-xs font-semibold text-primary">
                    {LATEST_RELEASE.version}
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-bold">Android App</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Native experience with voice recording, Whisper transcription, offline-friendly
                  drafts, and smooth Android navigation.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    "One-tap voice capture & transcription",
                    "Home streak tracker & weekly strip",
                    "Full entry analysis, challenges & backdating",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 space-y-2">
                <a href={LATEST_ANDROID_APK_URL} download className="block">
                  <Button size="lg" className="w-full rounded-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download APK ({LATEST_RELEASE.version})
                  </Button>
                </a>
                <p className="text-center text-xs text-muted-foreground">
                  Android 7.0+ · Side-load APK directly on your device
                </p>
              </div>
            </div>

            {/* Web App Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-8 shadow-soft">
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-foreground">
                    <Globe className="h-6 w-6" />
                  </div>
                  <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    No install required
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-bold">Web App</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Run Droplet right in any desktop or mobile browser. Ideal for reviewing weekly
                  recaps, writing drafts, and exporting reports.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    "Works instantly on desktop, Mac, iOS & Android",
                    "Full Drafts wizard (1:1, self-assessment, custom)",
                    "Markdown & TXT exports ready to share",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 flex flex-col gap-2 sm:flex-row">
                <Link to="/signup" className="flex-1">
                  <Button size="lg" variant="default" className="w-full rounded-full bg-foreground text-background hover:bg-foreground/90">
                    Create account
                  </Button>
                </Link>
                <Link to="/login" className="flex-1">
                  <Button size="lg" variant="outline" className="w-full rounded-full">
                    Log in
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="process" className="border-t border-border/70 bg-background">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
          <Eyebrow>The Process</Eyebrow>
          <h2 className="max-w-2xl font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Capture what matters in seconds
          </h2>
          <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            At the end of the day, add a quick droplet. One sentence, a few bullets, or a short
            voice note.
          </p>

          <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:items-start">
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

            <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Live workflow
              </p>
              <div className="mt-3 inline-flex rounded-full bg-muted p-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-sm font-medium shadow-soft">
                  <Mic className="h-3.5 w-3.5 text-primary" /> Voice
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground">
                  <Type className="h-3.5 w-3.5" /> Text
                </span>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {[
                  { icon: Sparkles, title: "AI Recap", desc: "Wins, deltas & focus" },
                  { icon: BarChart3, title: "Patterns", desc: "Radar & signal map" },
                  { icon: FileEdit, title: "Drafts", desc: "5 review templates" },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="rounded-2xl border border-border bg-background p-4">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-2xl border border-border bg-background p-4">
                <p className="text-xs font-medium text-muted-foreground">Behaviour Highlights</p>
                <div className="mt-3 space-y-2 text-sm">
                  {[
                    ["Ownership", "90%"],
                    ["Collaboration", "85%"],
                    ["Continuous Improvement", "80%"],
                  ].map(([label, pct]) => (
                    <div key={label} className="flex items-center justify-between">
                      <span>{label}</span>
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">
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
      <section className="border-t border-border/70 bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Releases & Updates</Eyebrow>
              <h2 className="font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Built and shipped in the open
              </h2>
            </div>
            <Link to="/whats-new">
              <Button variant="outline" className="rounded-full">
                View all releases
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {RELEASES.slice(0, 3).map((r) => (
              <Link
                key={r.version}
                to="/whats-new"
                className="rounded-2xl border border-border bg-card p-6 shadow-soft transition hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {r.version}
                  </span>
                  <span className="text-xs text-muted-foreground">{r.date}</span>
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold leading-snug">{r.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{r.summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {r.platforms.map((p) => (
                    <span
                      key={p}
                      className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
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

      {/* Footer */}
      <footer className="border-t border-border/70 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo className="h-6 w-6" />
            <span className="font-serif text-lg font-bold">Droplet</span>
            <span className="text-xs text-muted-foreground">
              {LATEST_RELEASE.version} · © {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <a href="#download" className="hover:text-foreground">Download</a>
            <Link to="/whats-new" className="hover:text-foreground">Releases</Link>
            <Link to="/how-it-works" className="hover:text-foreground">How it works</Link>
            <Link to="/login" className="hover:text-foreground">Log in</Link>
            <Link to="/signup" className="hover:text-foreground">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
