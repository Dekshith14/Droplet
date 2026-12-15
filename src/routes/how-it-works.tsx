import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  component: HowItWorks,
  head: () => ({
    meta: [
      { title: "How Droplet Works" },
      { name: "description", content: "From a quick voice note to a polished, evidence-backed performance review — in eight steps." },
      { property: "og:title", content: "How Droplet Works" },
      { property: "og:description", content: "From a quick voice note to a polished, evidence-backed performance review — in eight steps." },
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

const STEPS = [
  {
    n: 1,
    title: "Start in seconds, not spreadsheets",
    body: "Olivia signs up and adds her goals and team framework. No templates. No forms. No overthinking. Droplet is ready the moment she is.",
    caption: "Goals + behaviours are the foundation — everything else is automatic.",
  },
  {
    n: 2,
    title: "Just say what you did",
    body: "Olivia records a short voice note after her work. Droplet turns it into structured, high-quality evidence instantly.",
    caption: "Voice or text — capture in seconds.",
  },
  {
    n: 3,
    title: "No tagging. No admin.",
    body: "Droplet automatically maps updates to goals, behaviours, and themes. Olivia doesn't organise anything — it just happens.",
    caption: "AI categorises and connects your work.",
  },
  {
    n: 4,
    title: "See your week clearly",
    body: "Olivia gets a weekly recap showing what she worked on, where she made impact, and which behaviours she demonstrated.",
    caption: "No more 'what did I do this week?'",
  },
  {
    n: 5,
    title: "Understand how you work",
    body: "Droplet identifies patterns in Olivia's behaviour — strengths, growth areas, and gaps.",
    caption: "Not opinions. Evidence.",
  },
  {
    n: 6,
    title: "See yourself in context",
    body: "Olivia compares her performance with her team to understand where she stands and where to improve.",
    caption: "Individual + team clarity.",
  },
  {
    n: 7,
    title: "Pick the draft you need",
    body: "1:1 with her manager? Weekly async update? Sprint recap? Self-assessment? Olivia chooses the draft type that fits the moment — or writes her own custom prompt.",
    caption: "Five templates. One tap. Tailored to the conversation.",
  },
  {
    n: 8,
    title: "Your review writes itself",
    body: "Droplet generates a structured, polished draft aligned to goals and backed by real examples — ready to share or refine.",
    caption: "From updates to review-ready in seconds.",
  },
];

function HowItWorks() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm md:flex">
            <Link to="/how-it-works" className="text-foreground">How it works</Link>
            <Link to="/blog" className="text-muted-foreground hover:text-foreground">Blog</Link>
            <Link to="/whats-new" className="text-muted-foreground hover:text-foreground">What's New</Link>
            <Link to="/login"><Button size="sm" variant="outline" className="rounded-full border-foreground/20 px-5">Login</Button></Link>
          </nav>
          <Link to="/signup" className="md:hidden">
            <Button size="sm" className="rounded-full bg-foreground px-4 text-background">Get started</Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-24">
        <div className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-foreground" />
          How it works
        </div>
        <h1 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          From a daily droplet to a review that writes itself.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          Follow Olivia through a normal week. Eight small moments turn into months of clear, structured evidence — without any extra work.
        </p>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 md:pb-28">
        <ol className="space-y-6">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-3xl border border-border bg-card p-7 shadow-soft sm:p-9">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Step {s.n}</p>
              <h2 className="mt-2 font-serif text-2xl font-semibold leading-tight sm:text-3xl">{s.title}</h2>
              <p className="mt-4 text-base text-muted-foreground">{s.body}</p>
              <p className="mt-4 border-l-2 border-foreground/30 pl-3 text-sm font-medium italic text-foreground/80">{s.caption}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-border/60">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 md:py-28">
          <h2 className="font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Stop relying on memory
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Capture your work as it happens. Turn it into evidence automatically. Walk into every review prepared.
          </p>
          <div className="mt-8 flex justify-center">
            <Link to="/signup">
              <Button size="lg" className="group rounded-full bg-foreground px-7 text-background hover:bg-foreground/90">
                Get early access
                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Want to dig deeper? Browse our <Link to="/blog" className="underline underline-offset-4 hover:text-foreground">writing on performance reviews and career growth</Link>, or see <Link to="/whats-new" className="underline underline-offset-4 hover:text-foreground">what we shipped recently</Link>.
          </p>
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
