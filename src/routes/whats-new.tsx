import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { RELEASES } from "@/lib/releases";
import { AmbientLightLayer, PublicFooter, PublicHeader } from "@/components/PublicChrome";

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

const CHANGE_BADGE: Record<string, string> = {
  Added: "bg-primary/12 text-primary border-primary/20",
  Improved: "bg-muted text-foreground border-border",
  Fixed: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
};

function WhatsNew() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <AmbientLightLayer variant="subtle" />
      <PublicHeader active="whats-new" />

      <section className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-8 md:py-24">
        <p className="type-micro text-primary">Releases & Updates</p>
        <h1 className="type-display mt-3 text-foreground">
          Every update, tracked in one place
        </h1>
        <p className="type-lead mt-4 max-w-xl text-muted-foreground">
          Download the latest Android APK or explore what shipped across the Droplet web app and
          backend.
        </p>

        <ol className="mt-12 space-y-6">
          {RELEASES.map((r, idx) => (
            <li
              key={r.version}
              className={`${idx === 0 ? "glass-elevated" : "glass-card"} rounded-3xl p-6 sm:p-8`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary/12 px-3 py-0.5 type-micro font-semibold text-primary">
                      {r.version}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-foreground px-3 py-0.5 type-micro text-background">
                        Latest
                      </span>
                    )}
                    <span className="type-micro text-muted-foreground">{r.date}</span>
                    {r.apkSize && (
                      <span className="type-micro text-muted-foreground">· {r.apkSize}</span>
                    )}
                  </div>
                  <h2 className="type-h2 mt-4 text-foreground">{r.title}</h2>
                  <p className="mt-2 max-w-2xl type-meta text-muted-foreground">{r.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.platforms.map((p) => (
                      <span
                        key={p}
                        className="glass-panel rounded-lg px-2.5 py-0.5 type-micro text-muted-foreground"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {r.apkUrl && (
                  <a href={r.apkUrl} download className="shrink-0">
                    <Button size="sm" className="h-10 rounded-xl px-4 font-medium shadow-elegant tap">
                      <Download className="mr-2 h-4 w-4" />
                      Download APK
                    </Button>
                  </a>
                )}
              </div>

              <ul className="mt-6 space-y-3 type-meta">
                {r.changes.map((c, ci) => (
                  <li key={ci} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 shrink-0 rounded-lg border px-2 py-0.5 type-micro ${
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

      <PublicFooter />
    </div>
  );
}
