import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { Download, Globe } from "lucide-react";
import { RELEASES, LATEST_RELEASE } from "@/lib/releases";

export const Route = createFileRoute("/whats-new")({
  component: WhatsNew,
  head: () => ({
    meta: [
      { title: "Releases & Updates — Droplet" },
      {
        name: "description",
        content: "Version history, Android APK releases, and web updates shipped to Droplet.",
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

const CHANGE_BADGE: Record<string, string> = {
  Added: "bg-accent text-primary border-primary/20",
  Improved: "bg-muted text-foreground border-border",
  Fixed: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

function WhatsNew() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm md:flex">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              Home
            </Link>
            <Link to="/how-it-works" className="text-muted-foreground hover:text-foreground">
              How it works
            </Link>
            <Link to="/whats-new" className="font-medium text-foreground">
              Releases
            </Link>
            <Link to="/app">
              <Button size="sm" className="rounded-full px-5">
                <Globe className="mr-1.5 h-3.5 w-3.5" />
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

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-20">
        <div className="mb-4 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
          Releases & Updates
        </div>
        <h1 className="font-serif text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl">
          Every update, tracked in one place
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
          Download the latest Android APK or see what shipped across the Droplet web app and
          backend.
        </p>

        <ol className="mt-12 space-y-6">
          {RELEASES.map((r, idx) => (
            <li
              key={r.version}
              className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-primary">
                      {r.version}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-foreground px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-background">
                        Latest
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">{r.date}</span>
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-bold leading-tight sm:text-3xl">
                    {r.title}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{r.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.platforms.map((p) => (
                      <span
                        key={p}
                        className="rounded-md bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {r.apkUrl && (
                  <a href={r.apkUrl} download className="shrink-0">
                    <Button size="sm" className="rounded-full">
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Download APK
                    </Button>
                  </a>
                )}
              </div>

              <ul className="mt-5 space-y-3 text-sm">
                {r.changes.map((c, ci) => (
                  <li key={ci} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        CHANGE_BADGE[c.type] ?? CHANGE_BADGE.Improved
                      }`}
                    >
                      {c.type}
                    </span>
                    <span className="leading-relaxed text-foreground/90">{c.text}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-border/70 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo className="h-6 w-6" />
            <span className="font-serif text-lg font-bold">Droplet</span>
            <span className="text-xs text-muted-foreground">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <Link to="/how-it-works" className="hover:text-foreground">How it works</Link>
            <Link to="/app" className="hover:text-foreground">Web app</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
