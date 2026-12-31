import { createFileRoute } from "@tanstack/react-router";
import { AmbientLightLayer, PublicFooter, PublicHeader } from "@/components/PublicChrome";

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
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <AmbientLightLayer variant="subtle" />
      <PublicHeader active="blog" />

      <section className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-8 md:py-24">
        <p className="type-micro text-primary">Journal</p>
        <h1 className="type-display mt-3 text-foreground">All articles</h1>
        <p className="type-lead mt-4 max-w-xl text-muted-foreground">
          Practical writing on performance reviews, self-assessments, and career growth.
        </p>

        <div className="mt-12 grid gap-6">
          {POSTS.map((p) => (
            <article
              key={p.title}
              className="glass-card group rounded-3xl p-6 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/25 sm:p-8"
            >
              <p className="type-micro text-primary">{p.category}</p>
              <h2 className="type-h2 mt-3 text-foreground">{p.title}</h2>
              <p className="mt-3 type-body text-muted-foreground">{p.excerpt}</p>
              <p className="mt-6 type-micro text-muted-foreground">
                {p.date} · {p.read}
              </p>
            </article>
          ))}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
