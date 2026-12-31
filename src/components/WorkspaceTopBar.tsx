import { Link } from "@tanstack/react-router";
import { Briefcase, LayoutGrid, Moon, Sparkles, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

interface Props {
  activeMode: "personal" | "professional";
}

export function WorkspaceTopBar({ activeMode }: Props) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Link
        to="/app"
        className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground tap"
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span>Droplet Home</span>
      </Link>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          title={isDark ? "Switch to light theme" : "Switch to dark theme"}
          className="glass-panel inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground tap"
        >
          {isDark ? <Sun className="h-3.5 w-3.5 text-primary" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
        </button>

        <div
          role="group"
          aria-label="Workspace mode"
          className="glass-panel inline-flex items-center rounded-full p-0.5"
        >
          <Link
            to="/app/personal"
            aria-current={activeMode === "personal" ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all tap ${
              activeMode === "personal"
                ? "bg-gradient-brand text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>Personal</span>
          </Link>
          <Link
            to="/app/professional"
            aria-current={activeMode === "professional" ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all tap ${
              activeMode === "professional"
                ? "bg-gradient-brand text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Briefcase className="h-3 w-3" />
            <span>Professional</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
