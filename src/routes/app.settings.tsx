import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Target,
  Plus,
  Trash2,
  Sun,
  Moon,
  LogOut,
  LifeBuoy,
  Mail,
  ArrowRight,
  Lightbulb,
  KeyRound,
  Users,
  Mic,
  Type as TypeIcon,
  Info,
  ChevronDown,
  ChevronUp,
  User,
  MoreHorizontal,
  CheckCircle2,
  Archive,
  Pencil,
  Ban,
  Bell,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_BEHAVIOURS,
  TARGET_STATUS_META,
  type TargetStatus,
  type GoalReminderSchedule,
  loadArchivedBehaviours,
  loadTargetStatuses,
  saveTargetStatus,
  toggleArchivedBehaviour,
  getGoalReminders,
  saveGoalReminder,
  removeGoalReminder,
} from "@/lib/dropletMeta";
import {
  requestWebNotificationPermission,
  sendTestWebNotification,
} from "@/lib/notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
  validateSearch: (s: Record<string, unknown>): { tab?: string } => ({
    tab: typeof s.tab === "string" ? s.tab : undefined,
  }),
  head: () => ({ meta: [{ title: "Settings — Droplet" }] }),
});

const TABS = ["Targets", "Behaviours", "Team", "Preferences", "Profile", "Help"] as const;
type Tab = typeof TABS[number];

function SettingsPage() {
  const search = useSearch({ from: "/app/settings" }) as { tab?: string };
  const initial: Tab =
    (TABS.find(t => t.toLowerCase() === (search.tab ?? "").toLowerCase()) as Tab) ??
    (search.tab === "tips" ? "Help" : "Targets");
  const [tab, setTab] = useState<Tab>(initial);

  useEffect(() => {
    if (search.tab) {
      const match = TABS.find(t => t.toLowerCase() === search.tab!.toLowerCase());
      if (match) setTab(match);
      else if (search.tab === "tips") setTab("Help");
    }
  }, [search.tab]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold sm:text-4xl">Settings</h1>

      <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:justify-center sm:px-0">
        <div className="inline-flex rounded-full bg-card/60 p-1 shadow-soft">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium tap transition ${
                tab === t ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "Targets" && <TargetsTab />}
      {tab === "Behaviours" && <BehavioursTab />}
      {tab === "Team" && <TeamTab />}
      {tab === "Preferences" && <PreferencesTab />}
      {tab === "Profile" && <ProfileTab />}
      {tab === "Help" && <HelpTab />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TARGETS                                                            */
/* ------------------------------------------------------------------ */

const TARGET_TYPES = [
  { value: "annual_goal", label: "Annual Goal" },
  { value: "okr", label: "OKR" },
  { value: "rock", label: "Rock" },
  { value: "kpi", label: "KPI" },
  { value: "quarterly_goal", label: "Quarterly Goal" },
  { value: "project", label: "Project" },
  { value: "skill", label: "Skill" },
  { value: "other", label: "Other" },
];

function TargetsTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"type" | "voice">("type");
  const [type, setType] = useState("annual_goal");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [editingTarget, setEditingTarget] = useState<any | null>(null);
  const [statuses, setStatuses] = useState<Record<string, TargetStatus>>(() => loadTargetStatuses());
  const [reminders, setReminders] = useState<Record<string, GoalReminderSchedule>>(() => getGoalReminders());
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("19:00");

  function setStatus(id: string, status: TargetStatus) {
    saveTargetStatus(id, status);
    setStatuses(loadTargetStatuses());
    toast.success(`Target marked as ${TARGET_STATUS_META[status].label.toLowerCase()}`);
  }

  const { data, isLoading } = useQuery({
    queryKey: ["targets", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("targets")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const reset = () => {
    setTitle(""); setDescription(""); setTimeframe(""); setType("annual_goal"); setMode("type");
    setReminderEnabled(true); setReminderTime("19:00");
  };

  const add = useMutation({
    mutationFn: async () => {
      let targetId = editingTarget?.id as string | undefined;
      if (editingTarget) {
        const { error } = await supabase
          .from("targets")
          .update({
            type: type as any,
            title: title.trim(),
            description: description.trim() || null,
            timeframe: timeframe.trim() || null,
          })
          .eq("id", editingTarget.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from("targets")
          .insert({
            user_id: user!.id,
            type: type as any,
            title: title.trim(),
            description: description.trim() || null,
            timeframe: timeframe.trim() || null,
          })
          .select("id")
          .single();
        if (error) throw error;
        targetId = inserted?.id;
      }
      if (targetId) {
        const cleanTime = /^\d{2}:\d{2}$/.test(reminderTime.trim()) ? reminderTime.trim() : "19:00";
        const schedule: GoalReminderSchedule = {
          goalId: targetId,
          title: title.trim(),
          time: cleanTime,
          enabled: reminderEnabled,
        };
        setReminders(saveGoalReminder(schedule));
        if (reminderEnabled) {
          await requestWebNotificationPermission();
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["targets"] });
      setOpen(false);
      setEditingTarget(null);
      reset();
      toast.success(editingTarget ? "Target updated" : "Target added");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("targets").delete().eq("id", id);
      if (error) throw error;
      setReminders(removeGoalReminder(id));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["targets"] });
      toast.success("Removed");
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Your Targets</p>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full bg-foreground text-background hover:bg-foreground/90">
              <Plus className="mr-1 h-4 w-4" /> Add target
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Add Target</DialogTitle>
            </DialogHeader>

            {/* Type / Voice toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
              <button
                type="button"
                onClick={() => setMode("type")}
                className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-medium transition ${
                  mode === "type" ? "bg-background shadow-soft" : "text-muted-foreground"
                }`}
              >
                <TypeIcon className="h-4 w-4" /> Type
              </button>
              <button
                type="button"
                onClick={() => setMode("voice")}
                className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-medium transition ${
                  mode === "voice" ? "bg-background shadow-soft" : "text-muted-foreground"
                }`}
              >
                <Mic className="h-4 w-4" /> Voice
              </button>
            </div>

            <form onSubmit={e => { e.preventDefault(); if (title.trim()) add.mutate(); }} className="space-y-4">
              {mode === "voice" ? (
                <div className="flex flex-col items-center justify-center gap-3 py-6">
                  <button
                    type="button"
                    onClick={() => { setMode("type"); toast.info("Voice coming soon — type your target below."); }}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-foreground text-background shadow-soft tap"
                    aria-label="Record"
                  >
                    <Mic className="h-6 w-6" />
                  </button>
                  <p className="text-sm text-muted-foreground">Tap to describe your target</p>
                </div>
              ) : (
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g., Increase revenue by 20%"
                    className="mt-1.5"
                    required
                  />
                </div>
              )}

              <div>
                <Label>Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TARGET_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="desc">Description</Label>
                <Textarea
                  id="desc"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Add more details about this target…"
                  className="mt-1.5 min-h-[90px]"
                />
              </div>

              <div>
                <Label htmlFor="tf">Timeframe (optional)</Label>
                <Input
                  id="tf"
                  value={timeframe}
                  onChange={e => setTimeframe(e.target.value)}
                  placeholder="e.g., Q1 2026, FY 2026"
                  className="mt-1.5"
                />
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Daily goal reminder</p>
                    <p className="text-xs text-muted-foreground">
                      Alerts 10m, 5m, 2m, 1m before & at start time
                    </p>
                  </div>
                  <Switch checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
                </div>
                {reminderEnabled && (
                  <div className="flex items-center gap-2 pt-1">
                    <Label htmlFor="rem-time" className="text-xs text-muted-foreground">Time</Label>
                    <Input
                      id="rem-time"
                      type="time"
                      value={reminderTime}
                      onChange={e => setReminderTime(e.target.value)}
                      className="w-32 h-9 tabular-nums"
                    />
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!title.trim() || add.isPending}
                  className="rounded-full bg-foreground text-background hover:bg-foreground/90"
                >
                  Add Target
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && <Skeleton className="h-40 rounded-2xl" />}

      {!isLoading && (data?.length ?? 0) === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Target className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-3 text-sm">Track progress toward your targets by adding them here.</p>
          <p className="text-xs text-muted-foreground">You can type or speak, whatever feels easier.</p>
          <Button onClick={() => setOpen(true)} className="mt-4 rounded-full bg-foreground text-background hover:bg-foreground/90">
            Add Your First Target
          </Button>
        </div>
      )}

      <div className="space-y-2">
        {data?.map(t => {
          const st: TargetStatus = statuses[t.id] ?? "active";
          const stMeta = TARGET_STATUS_META[st];
          return (
            <div key={t.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                    {TARGET_TYPES.find(x => x.value === t.type)?.label ?? t.type}
                  </span>
                  {st !== "active" && (
                    <span className={`rounded-full px-2 py-0.5 font-medium ${stMeta.className}`}>
                      {stMeta.label}
                    </span>
                  )}
                  {t.timeframe && <span className="text-muted-foreground">{t.timeframe}</span>}
                </div>
                <p className="mt-2 text-sm font-medium">{t.title}</p>
                {t.description && <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full p-2 text-muted-foreground hover:bg-muted" aria-label="Target actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setEditingTarget(t);
                      setTitle(t.title);
                      setType(t.type);
                      setDescription(t.description ?? "");
                      setTimeframe(t.timeframe ?? "");
                      const rem = reminders[t.id];
                      setReminderEnabled(rem ? rem.enabled : false);
                      setReminderTime(rem?.time ?? "19:00");
                      setOpen(true);
                    }}
                  >
                    <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatus(t.id, "completed")}>
                    <CheckCircle2 className="mr-2 h-3.5 w-3.5" /> Mark as Completed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatus(t.id, "archived")}>
                    <Archive className="mr-2 h-3.5 w-3.5" /> Archive
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatus(t.id, "cancelled")}>
                    <Ban className="mr-2 h-3.5 w-3.5" /> Cancel
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onClick={() => del.mutate(t.id)}>
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* BEHAVIOURS                                                         */
/* ------------------------------------------------------------------ */

function BehavioursTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [name, setName] = useState("");
  const [good, setGood] = useState("");
  const [expected, setExpected] = useState("");
  const [leading, setLeading] = useState("");
  const [excelling, setExcelling] = useState("");
  const [bad, setBad] = useState("");
  const [selectedDef, setSelectedDef] = useState<(typeof DEFAULT_BEHAVIOURS)[number] | null>(null);
  const [archivedIds, setArchivedIds] = useState<string[]>(() => loadArchivedBehaviours());

  const { data, isLoading } = useQuery({
    queryKey: ["behaviours", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("behaviours")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const reset = () => {
    setName(""); setGood(""); setExpected(""); setLeading(""); setExcelling(""); setBad(""); setAdvancedOpen(false);
  };

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("behaviours").insert({
        user_id: user!.id,
        name: name.trim(),
        good_description: good.trim() || null,
        expected_description: expected.trim() || null,
        leading_description: leading.trim() || null,
        excelling_description: excelling.trim() || null,
        bad_description: bad.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["behaviours"] });
      setOpen(false); reset();
      toast.success("Behaviour added");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("behaviours").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["behaviours"] });
      toast.success("Removed");
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Your Behaviours</p>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full bg-foreground text-background hover:bg-foreground/90">
              <Plus className="mr-1 h-4 w-4" /> Add behaviour
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">Add Behaviour</DialogTitle>
            </DialogHeader>

            <form onSubmit={e => { e.preventDefault(); if (name.trim()) add.mutate(); }} className="space-y-4">
              <div>
                <Label htmlFor="bname">Name</Label>
                <Input
                  id="bname"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., Ownership, Customer Focus"
                  className="mt-1.5"
                  required
                />
              </div>
              <div>
                <Label htmlFor="bgood">What good looks like</Label>
                <Textarea
                  id="bgood"
                  value={good}
                  onChange={e => setGood(e.target.value)}
                  placeholder="Describe the behaviour when demonstrated well…"
                  className="mt-1.5 min-h-[90px]"
                />
              </div>

              <button
                type="button"
                onClick={() => setAdvancedOpen(v => !v)}
                className="flex w-full items-center justify-between rounded-md border border-border bg-card/50 px-3 py-2 text-sm text-muted-foreground"
              >
                Advanced levels (optional)
                {advancedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {advancedOpen && (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="bexp">Expected</Label>
                    <Textarea id="bexp" value={expected} onChange={e => setExpected(e.target.value)} placeholder="What meeting expectations looks like…" className="mt-1.5 min-h-[80px]" />
                  </div>
                  <div>
                    <Label htmlFor="blead">Leading</Label>
                    <Textarea id="blead" value={leading} onChange={e => setLeading(e.target.value)} placeholder="What exceeding expectations looks like…" className="mt-1.5 min-h-[80px]" />
                  </div>
                  <div>
                    <Label htmlFor="bexc">Excelling</Label>
                    <Textarea id="bexc" value={excelling} onChange={e => setExcelling(e.target.value)} placeholder="What outstanding performance looks like…" className="mt-1.5 min-h-[80px]" />
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="bbad">What bad looks like</Label>
                <Textarea id="bbad" value={bad} onChange={e => setBad(e.target.value)} placeholder="What poor demonstration looks like…" className="mt-1.5 min-h-[80px]" />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancel</Button>
                <Button type="submit" disabled={!name.trim() || add.isPending} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
                  Add Behaviour
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <p className="text-xs text-muted-foreground">
        These are the behaviours Droplet looks for in your entries. Add your own to customise patterns analysis.
      </p>

      {/* Built-in defaults */}
      <div className="space-y-2">
        {DEFAULT_BEHAVIOURS.map(b => (
          <button
            key={b.name}
            type="button"
            onClick={() => setSelectedDef(b)}
            className="w-full rounded-2xl border border-border bg-card p-4 text-left shadow-soft transition hover:bg-muted/40"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{b.name}</p>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">Default</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{b.short}</p>
          </button>
        ))}
      </div>

      <Dialog open={!!selectedDef} onOpenChange={(o) => !o && setSelectedDef(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{selectedDef?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm leading-relaxed text-muted-foreground">{selectedDef?.definition}</p>
        </DialogContent>
      </Dialog>

      {isLoading && <Skeleton className="h-24 rounded-2xl" />}

      <div className="space-y-2">
        {data?.map(b => {
          const isArchived = archivedIds.includes(b.id);
          return (
            <div key={b.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{b.name}</p>
                  {isArchived && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">Archived</span>
                  )}
                </div>
                {b.good_description && <p className="mt-1 text-sm text-muted-foreground">{b.good_description}</p>}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full p-2 text-muted-foreground hover:bg-muted" aria-label="Behaviour actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      toggleArchivedBehaviour(b.id, !isArchived);
                      setArchivedIds(loadArchivedBehaviours());
                      toast.success(isArchived ? "Behaviour restored" : "Behaviour archived");
                    }}
                  >
                    <Archive className="mr-2 h-3.5 w-3.5" /> {isArchived ? "Unarchive" : "Archive"}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive" onClick={() => del.mutate(b.id)}>
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TEAM                                                               */
/* ------------------------------------------------------------------ */

function TeamTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");

  const { data: team } = useQuery({
    queryKey: ["team", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("teams")
        .select("*")
        .eq("owner_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("teams").insert({
        owner_id: user!.id,
        name: name.trim(),
        company: company.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team"] });
      setName(""); setCompany("");
      toast.success("Team created");
    },
    onError: (e: any) => toast.error(e.message ?? "Failed"),
  });

  if (team) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-serif text-lg font-bold">{team.name}</p>
            {team.company && <p className="text-sm text-muted-foreground">{team.company}</p>}
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Invite team members soon — coming in a follow-up.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
          <Users className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <p className="font-serif text-xl font-bold">Create a Team</p>
          <p className="text-sm text-muted-foreground">Set up a team workspace to share behaviour frameworks and insights.</p>
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (name.trim()) create.mutate(); }}
        className="mt-5 space-y-4"
      >
        <div>
          <Label htmlFor="tname">Team name</Label>
          <Input id="tname" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Product Team" className="mt-1.5" required />
        </div>
        <div>
          <Label htmlFor="tco">Company</Label>
          <Input id="tco" value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Acme Inc" className="mt-1.5" />
        </div>
        <Button
          type="submit"
          disabled={!name.trim() || create.isPending}
          className="rounded-md bg-muted-foreground/60 text-background hover:bg-foreground"
        >
          Create Team
        </Button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PREFERENCES                                                        */
/* ------------------------------------------------------------------ */

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "hi", label: "Hindi" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
];

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIMES = ["08:00", "09:00", "12:00", "15:00", "17:00", "18:00", "19:00", "20:00"];

function useProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const fallbackProfile = useMemo(
    () => ({
      id: "local-fallback",
      user_id: user?.id ?? "",
      display_name:
        (user?.user_metadata?.display_name as string | undefined) ||
        user?.email?.split("@")[0] ||
        null,
      job_title: (user?.user_metadata?.job_title as string | undefined) ?? null,
      company: (user?.user_metadata?.company as string | undefined) ?? null,
      input_language: "en",
      output_language: "en",
      recap_reminder_enabled: false,
      recap_reminder_day: "friday",
      recap_reminder_time: "18:00",
      created_at: "",
      updated_at: "",
    }),
    [user?.id, user?.email, user?.user_metadata]
  );

  const query = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) {
        console.warn("profiles SELECT error:", error.message);
        return fallbackProfile;
      }
      if (!data) {
        const { data: created, error: insertError } = await supabase
          .from("profiles")
          .insert({
            user_id: user!.id,
            display_name:
              (user?.user_metadata?.display_name as string | undefined) ?? null,
          })
          .select()
          .maybeSingle();
        if (insertError || !created) {
          console.warn("profiles INSERT error:", insertError?.message);
          return fallbackProfile;
        }
        return created;
      }
      return data;
    },
    enabled: !!user,
    retry: false,
  });

  const update = useMutation({
    mutationFn: async (patch: Partial<{
      display_name: string | null;
      job_title: string | null;
      company: string | null;
      input_language: string;
      output_language: string;
      recap_reminder_enabled: boolean;
      recap_reminder_day: string;
      recap_reminder_time: string;
    }>) => {
      // Persist name/job/company to auth metadata so it survives even if profiles RLS blocks writes
      if (
        patch.display_name !== undefined ||
        patch.job_title !== undefined ||
        patch.company !== undefined
      ) {
        await supabase.auth.updateUser({
          data: {
            ...(patch.display_name !== undefined ? { display_name: patch.display_name } : {}),
            ...(patch.job_title !== undefined ? { job_title: patch.job_title } : {}),
            ...(patch.company !== undefined ? { company: patch.company } : {}),
          },
        });
      }

      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user!.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("profiles")
          .update(patch)
          .eq("user_id", user!.id);
        if (error) console.warn("profiles UPDATE error:", error.message);
      } else {
        const { error } = await supabase
          .from("profiles")
          .insert({ user_id: user!.id, ...patch });
        if (error) console.warn("profiles INSERT error:", error.message);
      }
      return patch;
    },
    onSuccess: (patch) => {
      qc.setQueryData(["profile", user?.id], (old: any) => ({
        ...(old ?? fallbackProfile),
        ...patch,
      }));
    },
    onError: (e: any) => toast.error(e.message ?? "Failed to update profile"),
  });

  return { ...query, data: query.data ?? (user ? fallbackProfile : undefined), update };
}

function PreferencesTab() {
  const { theme, toggle } = useTheme();
  const { data: profile, isLoading, update } = useProfile();

  if (isLoading && !profile) return <Skeleton className="h-64 rounded-2xl" />;
  if (!profile) return null;

  const formatTime = (t: string) => {
    const [h, m] = t.split(":");
    const hh = parseInt(h, 10);
    const ampm = hh >= 12 ? "PM" : "AM";
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${m} ${ampm}`;
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <p className="font-serif text-lg font-bold">Your language</p>
        <p className="text-sm text-muted-foreground">The language you speak or write your entries in</p>
        <Select value={profile.input_language} onValueChange={(v) => update.mutate({ input_language: v })}>
          <SelectTrigger className="mt-3 w-full max-w-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <p className="font-serif text-lg font-bold">Output language</p>
        <p className="text-sm text-muted-foreground">Summaries, recaps and reviews will use this language</p>
        <Select value={profile.output_language} onValueChange={(v) => update.mutate({ output_language: v })}>
          <SelectTrigger className="mt-3 w-full max-w-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-lg font-bold">Weekly Recap Reminder</p>
            <p className="text-sm text-muted-foreground">Get reminded to generate your weekly recap</p>
          </div>
          <Switch
            checked={profile.recap_reminder_enabled}
            onCheckedChange={(v) => update.mutate({ recap_reminder_enabled: v })}
          />
        </div>
        {profile.recap_reminder_enabled && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Remind me on</span>
            <Select value={profile.recap_reminder_day} onValueChange={(v) => update.mutate({ recap_reminder_day: v })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DAYS.map(d => <SelectItem key={d} value={d}>{d[0].toUpperCase() + d.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground">at</span>
            <Select value={profile.recap_reminder_time} onValueChange={(v) => update.mutate({ recap_reminder_time: v })}>
              <SelectTrigger className="w-28"><SelectValue>{formatTime(profile.recap_reminder_time)}</SelectValue></SelectTrigger>
              <SelectContent>
                {TIMES.map(t => <SelectItem key={t} value={t}>{formatTime(t)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-serif text-lg font-bold">Appearance</p>
            <p className="text-sm text-muted-foreground">Choose light or dark mode.</p>
          </div>
          <Button variant="outline" size="sm" onClick={toggle} className="rounded-full">
            {theme === "dark" ? <><Sun className="mr-1 h-4 w-4" /> Light</> : <><Moon className="mr-1 h-4 w-4" /> Dark</>}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-serif text-lg font-bold">Goal notifications</p>
            <p className="text-sm text-muted-foreground">Test browser reminders for your scheduled goals.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={async () => {
              const ok = await sendTestWebNotification();
              if (ok) toast.success("Test notification triggered");
              else toast.error("Enable notifications in your browser settings");
            }}
          >
            <Bell className="mr-1.5 h-3.5 w-3.5" /> Test notification
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PROFILE                                                            */
/* ------------------------------------------------------------------ */

function ProfileTab() {
  const { user, signOut } = useAuth();
  const { data: profile, update } = useProfile();
  const [name, setName] = useState("");
  const [job, setJob] = useState("");
  const [co, setCo] = useState("");
  const [aiUsage, setAiUsage] = useState<number>(0);

  useEffect(() => {
    if (profile) {
      setName(profile.display_name ?? user?.email?.split("@")[0] ?? "");
      setJob(profile.job_title ?? "");
      setCo(profile.company ?? "");
    }
  }, [profile?.id, profile?.display_name, profile?.job_title, profile?.company, user?.email]);

  // AI usage = number of reviews generated this week
  useEffect(() => {
    if (!user) return;
    const since = new Date();
    since.setDate(since.getDate() - 7);
    supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since.toISOString())
      .then(({ count }) => setAiUsage(count ?? 0));
  }, [user]);

  const save = () => {
    update.mutate(
      { display_name: name.trim() || null, job_title: job.trim() || null, company: co.trim() || null },
      { onSuccess: () => toast.success("Profile saved") },
    );
  };

  const changePassword = async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email);
    if (error) toast.error(error.message);
    else toast.success("Password reset email sent");
  };

  const deleteData = async () => {
    if (!user) return;
    if (!confirm("This will permanently remove your entries, reviews, targets, behaviours and team. Continue?")) return;
    await Promise.all([
      supabase.from("entries").delete().eq("user_id", user.id),
      supabase.from("reviews").delete().eq("user_id", user.id),
      supabase.from("targets").delete().eq("user_id", user.id),
      supabase.from("behaviours").delete().eq("user_id", user.id),
      supabase.from("teams").delete().eq("owner_id", user.id),
    ]);
    toast.success("Your data has been removed");
  };

  const initial = (name || user?.email || "?")[0].toUpperCase();
  const usagePct = Math.min(100, (aiUsage / 10) * 100);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 bg-muted">
            <AvatarFallback className="bg-muted text-muted-foreground"><User className="h-5 w-5" /></AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-bold">{name || "—"}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              AI usage this week <Info className="h-3 w-3" />
            </span>
            <span className="text-muted-foreground">{aiUsage}/10</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${usagePct}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <Label htmlFor="pname">Name</Label>
          <Input id="pname" value={name} onChange={e => setName(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="pjob">Job title</Label>
          <Input id="pjob" value={job} onChange={e => setJob(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="pco">Company</Label>
          <Input id="pco" value={co} onChange={e => setCo(e.target.value)} className="mt-1.5" />
        </div>
        <Button onClick={save} className="rounded-md bg-foreground text-background hover:bg-foreground/90">
          Save Changes
        </Button>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <Button onClick={changePassword} variant="outline" className="w-full justify-start rounded-md">
          <KeyRound className="mr-2 h-4 w-4" /> Change password
        </Button>
        <Button onClick={signOut} variant="outline" className="w-full justify-start rounded-md">
          <LogOut className="mr-2 h-4 w-4" /> Sign Out
        </Button>
        <Button
          onClick={deleteData}
          variant="outline"
          className="w-full justify-start rounded-md border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="mr-2 h-4 w-4" /> Delete My Data
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HELP                                                               */
/* ------------------------------------------------------------------ */

const TIPS = [
  "Record a voice note at the end of each day — Droplet transcribes and summarises it for you.",
  "Set up your targets and Droplet will automatically map your entries to them.",
  "Generate a weekly recap to track your progress over time.",
  "When meeting with your manager, ask Droplet to prepare a 1:1 draft from your accumulated entries.",
  "When generating a review, you can use Droplet's recommendations or create your prompt to enquire the data in your own way.",
  "Add your team to see how your behaviours compare against the rest of the team.",
  "Prefer to record in another language, or get recaps in something other than English? Change it in Preferences.",
  "Missed a day? No problem — just change the date when recording to log it for the right day.",
];

function HelpTab() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
            <LifeBuoy className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-serif text-xl font-bold">Need a hand?</p>
            <p className="text-sm text-muted-foreground">We're here to help — questions, feedback, or anything else.</p>
          </div>
        </div>
        <a
          href="mailto:hello@droplet.app"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:bg-foreground/90"
        >
          <Mail className="h-4 w-4" /> Contact support
        </a>
      </div>

      <div>
        <p className="text-sm font-semibold">Quick Tips</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {TIPS.map((t, i) => (
            <div key={i} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Lightbulb className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Tip</p>
                  <p className="text-sm">{t}</p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
