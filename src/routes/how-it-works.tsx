import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { AmbientLightLayer, PublicFooter, PublicHeader } from "@/components/PublicChrome";

export const Route = createFileRoute("/how-it-works")({
  component: HowItWorks,
  head: () => ({
    meta: [
      { title: "How Droplet Works" },
      {
        name: "description",
        content: "From a quick voice note to a polished, evidence-backed performance review — in eight steps.",
      },
      { property: "og:title", content: "How Droplet Works" },
      {
        property: "og:description",
        content: "From a quick voice note to a polished, evidence-backed performance review — in eight steps.",
      },
    ],
  }),
});

const STEPS = [
  {
    n: 1,
    title: "Start in seconds, not spreadsheets",
    body: "Sign up and add your goals and team framework. No templates. No forms. No overthinking. Droplet is ready the moment you are.",
    caption: "Goals + behaviours are the foundation — everything else stays automatic.",
  },
  {
    n: 2,
    title: "Just say what you did",
    body: "Record a short voice note after your work. Droplet turns it into structured, high-quality evidence immediately.",
    caption: "Voice or text — capture in seconds.",
  },
  {
    n: 3,
    title: "No tagging. No admin.",
    body: "Droplet maps updates to goals, behaviours, and themes automatically. No manual organization required.",
    caption: "Structured categorisation and evidence extraction built in.",
  },
  {
    n: 4,
    title: "See your week clearly",
    body: "Get a weekly recap showing what you shipped, where you made impact, and which behaviours stood out.",
    caption: "No more wondering what you worked on two weeks ago.",
  },
  {
    n: 5,
    title: "Understand how you work",
    body: "Droplet identifies patterns in your behaviour — strengths, growth areas, and momentum shifts over time.",
    caption: "Not vague impressions. Grounded evidence.",
  },
  {
    n: 6,
    title: "See yourself in context",
    body: "Compare progress with your team to see where you stand and where to focus next.",
    caption: "Individual + team clarity.",
  },
  {
    n: 7,
    title: "Pick the draft you need",
    body: "1:1 with your manager? Weekly update? Sprint recap? Self-assessment? Choose the format that fits or write a custom prompt.",
    caption: "Five templates. Tailored to the conversation.",
  },
  {
    n: 8,
    title: "Your review writes itself",
    body: "Generate a structured draft aligned to your goals and backed by concrete examples — ready to copy to Slack, email, or PDF.",
    caption: "From daily wins to review-ready in seconds.",
  },
];

function HowItWorks() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <AmbientLightLayer variant="subtle" />
      <PublicHeader active="how-it-works" />

      <section className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-8 md:py-24">
        <p className="type-micro text-primary">How it works</p>
        <h1 className="type-display mt-3 text-foreground">
          From a daily droplet to a review that writes itself
        </h1>
        <p className="type-lead mt-4 max-w-xl text-muted-foreground">
          Eight small habits turn daily work moments into months of structured evidence — with
          zero extra admin.
        </p>

        <ol className="mt-12 space-y-6">
          {STEPS.map((s) => (
            <li key={s.n} className="glass-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/12 type-micro font-semibold text-primary">
                  {s.n}
                </span>
                <p className="type-micro text-muted-foreground">Step {s.n}</p>
              </div>
              <h2 className="type-h2 mt-4 text-foreground">{s.title}</h2>
              <p className="mt-3 type-body text-muted-foreground">{s.body}</p>
              <p className="mt-4 border-l-2 border-primary/40 pl-4 type-meta font-medium text-foreground/85">
                {s.caption}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative z-10 border-t border-border/60 py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-8">
          <h2 className="type-h1 text-foreground">Stop relying on memory</h2>
          <p className="type-lead mx-auto mt-4 max-w-xl text-muted-foreground">
            Capture your work as it happens. Turn it into evidence automatically. Walk into every
            review prepared.
          </p>
          <div className="mt-8 flex justify-center">
            <Link to="/signup">
              <Button size="lg" className="group h-12 rounded-2xl px-8 font-medium shadow-elegant tap">
                Get started free
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </div>
          <p className="mt-6 type-meta text-muted-foreground">
            Browse our{" "}
            <Link to="/blog" className="underline underline-offset-4 hover:text-foreground">
              articles on career growth
            </Link>
            , or inspect{" "}
            <Link to="/whats-new" className="underline underline-offset-4 hover:text-foreground">
              recent releases
            </Link>
            .
          </p>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
