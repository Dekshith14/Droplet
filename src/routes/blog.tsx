import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/blog")({
  component: Blog,
  head: () => ({
    meta: [
      { title: "Blog — Droplet" },
      { name: "description", content: "Writing on performance reviews, self-assessments, and career growth." },
      { property: "og:title", content: "Blog — Droplet" },
      { property: "og:description", content: "Writing on performance reviews, self-assessments, and career growth." },
    ],
  }),
});

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="inline-block h-2.5 w-2.5 rounded-full bg-foreground" />
      <span className="font-serif text-2xl font-bold tracking-tight">Droplet</span>
      <span className="ml-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium tracking-wider text-muted-foreground">BETA</span>
    </Link>
  );
}

const POSTS = [
  {
    category: "Performance Reviews",
    title: "How to Write a Self-Review: Examples & Template (2026)",
    excerpt:
      "Self-reviews don't have to be painful. This guide walks you through preparation, structure, writing tips, and 10 real accomplishment examples — so you can write a review that actually reflects your impact.",
    date: "Mar 14, 2026",
    read: "10 min read",
  },
  {
    category: "Performance Reviews",
    title: "Performance Review Template: What to Include (with Examples)",
    excerpt:
      "Complete performance review template with real examples. Learn what to include in your self-assessment, manager review, and 360 feedback. Free downloadable template included.",
    date: "Mar 17, 2026",
    read: "12 min read",
  },
  {
    category: "Productivity",
    title: "50 Work Accomplishments to Track (with Examples by Role)",
    excerpt:
      "Comprehensive list of 50 work accomplishments you should be tracking for performance reviews. Includes examples for engineers, PMs, designers, managers, and more. Never forget your wins again.",
    date: "Mar 19, 2026",
    read: "14 min read",
  },
];

function Blog() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm md:flex">
            <Link to="/how-it-works" className="text-muted-foreground hover:text-foreground">How it works</Link>
            <Link to="/blog" className="text-foreground">Blog</Link>
            <Link to="/whats-new" className="text-muted-foreground hover:text-foreground">What's New</Link>
            <Link to="/login"><Button size="sm" variant="outline" className="rounded-full border-foreground/20 px-5">Login</Button></Link>
          </nav>
          <Link to="/signup" className="md:hidden">
            <Button size="sm" className="rounded-full bg-foreground px-4 text-background">Get started</Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-24">
        <div className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-foreground" />
          Blog
        </div>
        <h1 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          All articles
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          Practical writing on performance reviews, self-assessments, and career growth.
        </p>

        <div className="mt-12 grid gap-6">
          {POSTS.map((p) => (
            <article key={p.title} className="group rounded-3xl border border-border bg-card p-7 shadow-soft transition hover:shadow-elegant sm:p-9">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{p.category}</p>
              <h2 className="mt-3 font-serif text-2xl font-semibold leading-tight sm:text-3xl">{p.title}</h2>
              <p className="mt-3 text-base text-muted-foreground">{p.excerpt}</p>
              <p className="mt-5 text-xs text-muted-foreground">{p.date} · {p.read}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <Logo className="h-5 w-5" />
            <span className="font-serif text-lg font-bold">Droplet</span>
            <span className="text-xs text-muted-foreground">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/how-it-works" className="hover:text-foreground">How it works</Link>
            <Link to="/blog" className="hover:text-foreground">Blog</Link>
            <Link to="/whats-new" className="hover:text-foreground">What's New</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
