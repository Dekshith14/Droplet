import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { AmbientLightLayer } from "@/components/PublicChrome";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { Clock, RotateCcw, Activity, Settings, Plus } from "lucide-react";
import QuickLogForm from "@/features/dashboard/QuickLogForm";
import { checkAndFireDueWebReminders } from "@/lib/notifications";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";

export const Route = createFileRoute("/app")({
  component: AppShell,
  head: () => ({ meta: [{ title: "Droplet" }] }),
});

const NAV = [
  { id: "timeline", label: "Timeline", icon: Clock, to: "/app/timeline" },
  { id: "recap", label: "Recaps", icon: RotateCcw, to: "/app/recap" },
  { id: "behaviours", label: "Patterns", icon: Activity, to: "/app/behaviours" },
  { id: "settings", label: "Settings", icon: Settings, to: "/app/settings" },
] as const;

function AppShell() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) nav({ to: "/login", replace: true });
  }, [loading, nav, user]);

  useEffect(() => {
    if (!user) return;
    checkAndFireDueWebReminders();
    const id = window.setInterval(() => checkAndFireDueWebReminders(), 20000);
    return () => window.clearInterval(id);
  }, [user]);

  if (loading || !user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background">
        <AmbientLightLayer variant="subtle" />
        <Logo className="relative z-10 h-12 w-12" />
      </div>
    );
  }

  const pathname = location.pathname.replace(/\/+$/, "") || "/app";
  const isChooser = pathname === "/app";
  const isPersonal = pathname.startsWith("/app/personal");
  const isProHome = pathname === "/app/professional";
  const isActive = (to: string) => pathname === to;

  return (
    <div
      className={`relative min-h-screen overflow-x-clip bg-background ${
        isChooser ? "pb-8" : "pb-28"
      }`}
    >
      <AmbientLightLayer variant="subtle" />

      {/* Compact top workspace & theme switcher inside Professional routes */}
      {!isChooser && !isPersonal && (
        <div className="relative z-20 mx-auto w-full max-w-2xl px-4 pt-5 sm:px-6">
          <WorkspaceTopBar activeMode="professional" />
        </div>
      )}

      <main
        className={`relative z-10 mx-auto w-full px-4 sm:px-6 ${
          isChooser
            ? "max-w-4xl py-6"
            : isPersonal
            ? "max-w-3xl py-6"
            : "max-w-2xl py-6 sm:py-8"
        }`}
      >
        <Outlet />
      </main>

      {/* Floating Layered Glass Bottom Navigation Dock (Professional space only) */}
      {!isChooser && !isPersonal && (
        <nav
          aria-label="Primary navigation"
          className="pointer-events-none fixed inset-x-0 bottom-4 z-30 px-4"
        >
          <div className="pointer-events-auto glass-nav mx-auto flex h-16 max-w-md items-center justify-between rounded-2xl p-2">
            <div className="flex flex-1 items-center justify-around gap-1">
              {NAV.slice(0, 2).map((n) => {
                const Icon = n.icon;
                const active = isActive(n.to);
                return (
                  <Link
                    key={n.id}
                    to={n.to}
                    className={`flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 type-micro transition-colors tap ${
                      active
                        ? "bg-muted/90 text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={active ? 2.1 : 1.75} />
                    <span>{n.label}</span>
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                if (isProHome) setQuickOpen(true);
                else nav({ to: "/app/professional" });
              }}
              aria-label={isProHome ? "Quick entry" : "Professional home"}
              className="mx-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-elegant tap"
            >
              <Plus className="h-5 w-5" strokeWidth={2.2} />
            </button>

            <div className="flex flex-1 items-center justify-around gap-1">
              {NAV.slice(2).map((n) => {
                const Icon = n.icon;
                const active = isActive(n.to);
                return (
                  <Link
                    key={n.id}
                    to={n.to}
                    className={`flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 type-micro transition-colors tap ${
                      active
                        ? "bg-muted/90 text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={active ? 2.1 : 1.75} />
                    <span>{n.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}

      {/* Quick text entry drawer */}
      <Drawer open={quickOpen} onOpenChange={setQuickOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="type-h2">Quick entry</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-4">
            <QuickLogForm onSaved={() => setQuickOpen(false)} />
          </div>
          <DrawerFooter />
        </DrawerContent>
      </Drawer>
    </div>
  );
}

export function useOpenQuickEntry() {
  return () => window.dispatchEvent(new CustomEvent("droplet:quick-entry"));
}
