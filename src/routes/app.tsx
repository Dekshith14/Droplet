import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { Clock, RotateCcw, Activity, Settings, Mic } from "lucide-react";
import QuickLogForm from "@/features/dashboard/QuickLogForm";
import { checkAndFireDueWebReminders } from "@/lib/notifications";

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
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Logo className="h-12 w-12 animate-pulse" />
      </div>
    );
  }

  const isActive = (to: string) => location.pathname === to;
  const isHome = location.pathname === "/app";

  return (
    <div className="relative min-h-screen bg-background pb-24">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      {/* Bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-2 py-2 sm:px-6">
          {/* Left two */}
          <div className="flex flex-1 items-center justify-around">
            {NAV.slice(0, 2).map(n => {
              const Icon = n.icon;
              const active = isActive(n.to);
              return (
                <Link key={n.id} to={n.to}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-medium tap ${active ? "text-foreground" : "text-muted-foreground"}`}>
                  <Icon className="h-4 w-4" />{n.label}
                </Link>
              );
            })}
          </div>

          {/* Center floating record button */}
          <button
            onClick={() => { if (isHome) setQuickOpen(true); else nav({ to: "/app" }); }}
            aria-label="Record"
            className="relative -mt-8 flex h-14 w-14 items-center justify-center rounded-full border-4 border-background bg-card shadow-elegant tap"
          >
            <span className="h-3 w-3 rounded-full bg-foreground" />
          </button>

          <div className="flex flex-1 items-center justify-around">
            {NAV.slice(2).map(n => {
              const Icon = n.icon;
              const active = isActive(n.to);
              return (
                <Link key={n.id} to={n.to}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-medium tap ${active ? "text-foreground" : "text-muted-foreground"}`}>
                  <Icon className="h-4 w-4" />{n.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Quick text entry drawer */}
      <Drawer open={quickOpen} onOpenChange={setQuickOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="font-serif text-2xl">Quick entry</DrawerTitle>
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

// Trigger for opening the quick entry drawer from the home page
export function useOpenQuickEntry() {
  // Simple event-bus pattern via custom DOM event
  return () => window.dispatchEvent(new CustomEvent("droplet:quick-entry"));
}
