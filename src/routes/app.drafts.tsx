import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileText, FolderOpen } from "lucide-react";
import { DRAFT_FORMATS } from "@/lib/dropletMeta";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/drafts")({
  component: DraftsPage,
  head: () => ({ meta: [{ title: "Prepare a draft — Droplet" }] }),
});

function DraftsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold sm:text-4xl">Prepare a draft</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a format and generate an editable draft from your entries.
          </p>
        </div>
        <Link to="/app/review" search={{ view: "saved" }}>
          <Button variant="outline" size="sm" className="rounded-full">
            <FolderOpen className="mr-1.5 h-4 w-4" /> Saved drafts
          </Button>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {DRAFT_FORMATS.map((f) => (
          <Link
            key={f.type}
            to="/app/review"
            search={{ type: f.type }}
            className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-soft transition hover:bg-muted/40"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="font-serif text-lg font-bold">{f.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{f.description}</p>
              </div>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}
