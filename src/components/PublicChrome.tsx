import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Globe, Menu, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { LATEST_RELEASE } from "@/lib/releases";
import { useTheme } from "@/lib/theme";

export function AmbientLightLayer({
  variant = "hero",
}: {
  variant?: "hero" | "subtle";
}) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Warm overhead directional ambient pool */}
      <div
        className="absolute -top-40 left-1/2 h-[560px] w-[960px] -translate-x-1/2 rounded-full blur-[110px]"
        style={{
          background:
            variant === "hero"
              ? "radial-gradient(closest-side, var(--ambient-primary), var(--ambient-secondary) 55%, transparent 100%)"
              : "radial-gradient(closest-side, var(--ambient-secondary), transparent 100%)",
        }}
      />

      {/* Secondary warm corner glow to refract through layered glass */}
      <div
        className={
          variant === "hero"
            ? "absolute top-24 right-[-8%] h-[440px] w-[520px] rounded-full blur-[100px]"
            : "absolute -top-24 right-0 h-[320px] w-[420px] rounded-full blur-[96px]"
        }
        style={{
          background:
            "radial-gradient(closest-side, var(--ambient-ember), var(--ambient-primary) 45%, transparent 100%)",
        }}
      />

      {variant === "hero" && (
        <div
          className="absolute bottom-[-12%] left-[-8%] h-[380px] w-[460px] rounded-full blur-[110px]"
          style={{
            background:
              "radial-gradient(closest-side, var(--ambient-secondary), transparent 100%)",
          }}
        />
      )}
    </div>
  );
}

export function BrandMark({ showVersion = true }: { showVersion?: boolean }) {
  return (
    <Link
      to="/"
      className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Logo className="h-8 w-8 shrink-0" />
      <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
        Droplet
      </span>
      {showVersion && (
        <span className="glass-panel hidden sm:inline-flex ml-1 rounded-full px-2 py-0.5 type-micro text-muted-foreground">
          {LATEST_RELEASE.version}
        </span>
      )}
    </Link>
  );
}

export function PublicHeader({
  active,
  floating = false,
}: {
  active?: "home" | "how-it-works" | "whats-new" | "blog";
  floating?: boolean;
}) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className={`${
        floating ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-40 px-4 pt-4 sm:px-8`}
    >
      <div className="glass-nav mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 rounded-2xl px-4 sm:px-6">
        <BrandMark />

        <nav className="hidden items-center gap-8 type-meta md:flex">
          <a
            href="/#workspaces"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Workspaces
          </a>
          <a
            href="/#download"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Download
          </a>
          <Link
            to="/how-it-works"
            className={`transition-colors ${
              active === "how-it-works"
                ? "font-semibold text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            How it works
          </Link>
          <Link
            to="/whats-new"
            className={`transition-colors ${
              active === "whats-new"
                ? "font-semibold text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Releases
          </Link>
          <Link
            to="/login"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Log in
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="glass-panel flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground tap"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link to="/app">
            <Button size="sm" className="h-10 rounded-xl px-4 sm:px-6 font-medium">
              <Globe className="mr-2 h-4 w-4 hidden sm:inline" />
              <span className="sm:hidden">Open app</span>
              <span className="hidden sm:inline">Open web app</span>
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="glass-panel flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground md:hidden tap"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="glass-elevated mx-auto mt-2 max-w-7xl rounded-2xl p-4 md:hidden">
          <nav className="flex flex-col gap-2 type-meta">
            <a
              href="/#workspaces"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-2.5 text-foreground hover:bg-muted/60"
            >
              Workspaces
            </a>
            <a
              href="/#download"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-2.5 text-foreground hover:bg-muted/60"
            >
              Download APK ({LATEST_RELEASE.version})
            </a>
            <Link
              to="/how-it-works"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-2.5 text-foreground hover:bg-muted/60"
            >
              How it works
            </Link>
            <Link
              to="/whats-new"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-2.5 text-foreground hover:bg-muted/60"
            >
              Releases
            </Link>
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-2.5 text-foreground hover:bg-muted/60"
            >
              Log in
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="relative border-t border-border/60 py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-2">
          <Logo className="h-6 w-6" />
          <span className="font-serif text-lg font-semibold">Droplet</span>
          <span className="type-micro text-muted-foreground">
            {LATEST_RELEASE.version} · © {new Date().getFullYear()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-6 type-meta text-muted-foreground">
          <a href="/#download" className="transition-colors hover:text-foreground">
            Download
          </a>
          <Link to="/whats-new" className="transition-colors hover:text-foreground">
            Releases
          </Link>
          <Link to="/how-it-works" className="transition-colors hover:text-foreground">
            How it works
          </Link>
          <Link to="/blog" className="transition-colors hover:text-foreground">
            Blog
          </Link>
          <Link to="/login" className="transition-colors hover:text-foreground">
            Log in
          </Link>
          <Link to="/signup" className="transition-colors hover:text-foreground">
            Sign up
          </Link>
        </div>
      </div>
    </footer>
  );
}
