import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarDays,
  Droplets,
  Sparkles,
  Target,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { usePersonalPlanner } from "@/hooks/usePersonalPlanner";
import { todayISO } from "@/lib/personalPlanner";
import { PersonalTodayView } from "@/features/personal/PersonalTodayView";
import { PersonalPlanView } from "@/features/personal/PersonalPlanView";
import { PersonalGoalsHabitsView } from "@/features/personal/PersonalGoalsHabitsView";
import { PersonalWellnessView } from "@/features/personal/PersonalWellnessView";
import { PersonalJournalView } from "@/features/personal/PersonalJournalView";

export const Route = createFileRoute("/app/personal")({
  component: PersonalWorkspacePage,
  head: () => ({ meta: [{ title: "Personal — Droplet" }] }),
});

type PersonalTab = "today" | "plan" | "goals" | "wellness" | "journal";
type WellnessSubTab = "water" | "workouts" | "focus";

const PERSONAL_TABS: { id: PersonalTab; label: string; icon: typeof Sparkles }[] = [
  { id: "today", label: "Today", icon: Sparkles },
  { id: "plan", label: "Plan", icon: CalendarDays },
  { id: "goals", label: "Goals", icon: Target },
  { id: "wellness", label: "Wellness", icon: Droplets },
  { id: "journal", label: "Journal", icon: BookOpen },
];

function PersonalWorkspacePage() {
  const { user } = useAuth();
  const { state, update, syncStatus, syncNow } = usePersonalPlanner();
  const [tab, setTab] = useState<PersonalTab>("today");
  const [wellnessTab, setWellnessTab] = useState<WellnessSubTab>("water");
  const [selectedDate, setSelectedDate] = useState(() => todayISO());

  const handle =
    state.profile.name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";

  function openWellness(sub: WellnessSubTab) {
    setWellnessTab(sub);
    setTab("wellness");
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Top Switcher Bar */}
      <WorkspaceTopBar activeMode="personal" />

      {/* Header */}
      <header className="space-y-1">
        <p className="text-xs font-medium text-primary">Personal space</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
          {tab === "today" && (
            <>
              Hey, <span className="capitalize">{handle}</span>
            </>
          )}
          {tab === "plan" && "Schedule & Plan"}
          {tab === "goals" && "Goals & Habits"}
          {tab === "wellness" && "Wellness & Focus"}
          {tab === "journal" && "Journal & Backup"}
        </h1>
      </header>

      {/* Active Personal View */}
      {tab === "today" && (
        <PersonalTodayView
          state={state}
          update={update}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onJumpTab={setTab}
          onOpenWellness={openWellness}
        />
      )}
      {tab === "plan" && (
        <PersonalPlanView
          state={state}
          update={update}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      )}
      {tab === "goals" && <PersonalGoalsHabitsView state={state} update={update} />}
      {tab === "wellness" && (
        <PersonalWellnessView
          state={state}
          update={update}
          activeSubTab={wellnessTab}
          onChangeSubTab={setWellnessTab}
        />
      )}
      {tab === "journal" && (
        <PersonalJournalView
          state={state}
          update={update}
          syncStatus={syncStatus}
          onSyncNow={syncNow}
        />
      )}

      {/* Floating Glass Dock for Personal Space */}
      <nav
        aria-label="Personal navigation"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-30 px-4"
      >
        <div className="pointer-events-auto glass-nav mx-auto flex h-16 max-w-md items-center justify-between gap-1 rounded-2xl p-2">
          {PERSONAL_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] transition-colors tap ${
                  active
                    ? "bg-muted/90 font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.75} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
