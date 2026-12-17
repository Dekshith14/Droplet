import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Switch,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import {
  Users,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  X,
  CheckCircle2,
  Archive,
  Ban,
  ChevronDown,
  ChevronUp,
  KeyRound,
  LifeBuoy,
  Mail,
  Lightbulb,
  Bell,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import { ScreenHeader, CARD_SHADOW, useTabScrollPadding } from "@/components/ui";
import {
  DEFAULT_BEHAVIOURS,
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
  scheduleGoalReminders,
  cancelGoalReminders,
  sendTestNotification,
} from "@/lib/notifications";

const TABS = [
  "Targets",
  "Behaviours",
  "Team",
  "Preferences",
  "Profile",
  "Help",
] as const;
type Tab = (typeof TABS)[number];

const TARGET_TYPES = [
  { value: "annual_goal", label: "Annual goal" },
  { value: "okr", label: "OKR" },
  { value: "rock", label: "Rock" },
  { value: "kpi", label: "KPI" },
  { value: "quarterly_goal", label: "Quarterly goal" },
  { value: "project", label: "Project" },
  { value: "skill", label: "Skill" },
  { value: "other", label: "Other" },
];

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

const TIPS = [
  "Record a voice note at the end of each day — Droplet transcribes and structures it for you.",
  "Set up your targets and connect your daily wins to measurable outcomes.",
  "Generate a weekly recap to track your momentum over time.",
  "Use Prepare a draft to create a 1:1, self-assessment, or sprint update from your logs.",
  "Use the Custom draft option to ask your own questions across your entries.",
  "Add your team to share behaviour frameworks and insights.",
  "Change your input and output languages in Preferences for multilingual recaps.",
  "Missed a day? Open any entry and tap the date to backdate it.",
];

export default function SettingsScreen() {
  const [tab, setTab] = useState<Tab>("Targets");
  const { signOut } = useAuth();
  const scrollBottomPad = useTabScrollPadding();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <ScreenHeader title="Settings" />

      {/* Segmented horizontal tabs */}
      <View className="border-b border-border bg-background">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}
        >
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                className={`h-9 items-center justify-center rounded-xl border px-3.5 ${
                  active
                    ? "border-foreground bg-foreground"
                    : "border-border bg-card"
                }`}
              >
                <Text
                  className={`text-[13px] font-medium ${
                    active ? "text-background" : "text-secondary"
                  }`}
                >
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: scrollBottomPad,
        }}
        showsVerticalScrollIndicator={false}
      >
        {tab === "Targets" && <TargetsTab />}
        {tab === "Behaviours" && <BehavioursTab />}
        {tab === "Team" && <TeamTab />}
        {tab === "Preferences" && <PreferencesTab />}
        {tab === "Profile" && <ProfileTab />}
        {tab === "Help" && <HelpTab />}

        <Pressable
          onPress={() => {
            Alert.alert("Sign out", "Are you sure you want to sign out?", [
              { text: "Cancel", style: "cancel" },
              { text: "Sign out", style: "destructive", onPress: signOut },
            ]);
          }}
          className="mt-8 h-12 flex-row items-center justify-center gap-2 rounded-xl border border-destructive-border bg-destructive-soft active:opacity-85"
        >
          <LogOut size={16} color="#dc2626" strokeWidth={1.8} />
          <Text className="text-[14px] font-semibold text-destructive">
            Sign out
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* TARGETS                                                            */
/* ------------------------------------------------------------------ */

function TargetsTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [type, setType] = useState("annual_goal");
  const [statuses, setStatuses] = useState<Record<string, TargetStatus>>({});
  const [reminders, setReminders] = useState<Record<string, GoalReminderSchedule>>({});
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("19:00");

  useEffect(() => {
    loadTargetStatuses().then(setStatuses);
    getGoalReminders().then(setReminders);
  }, []);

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
    setEditing(null);
    setTitle("");
    setDescription("");
    setTimeframe("");
    setType("annual_goal");
    setReminderEnabled(true);
    setReminderTime("19:00");
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim(),
        type: type as any,
        description: description.trim() || null,
        timeframe: timeframe.trim() || null,
      };
      let targetId = editing?.id as string | undefined;
      if (editing) {
        const { error } = await supabase
          .from("targets")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from("targets")
          .insert({
            user_id: user!.id,
            ...payload,
          })
          .select("id")
          .single();
        if (error) throw error;
        targetId = inserted?.id;
      }
      if (targetId) {
        const cleanTime = /^\d{2}:\d{2}$/.test(reminderTime.trim())
          ? reminderTime.trim()
          : "19:00";
        const schedule: GoalReminderSchedule = {
          goalId: targetId,
          title: payload.title,
          time: cleanTime,
          enabled: reminderEnabled,
        };
        const updated = await saveGoalReminder(schedule);
        setReminders(updated);
        const ok = await scheduleGoalReminders(schedule);
        if (reminderEnabled && !ok) {
          Toast.show({
            type: "error",
            text1: "Notifications permission denied",
            text2: "Enable notifications for Droplet in Android settings.",
          });
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["targets"] });
      setOpen(false);
      reset();
      Toast.show({ type: "success", text1: editing ? "Target updated" : "Target added" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed" }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("targets").delete().eq("id", id);
      if (error) throw error;
      await cancelGoalReminders(id);
      setReminders(await removeGoalReminder(id));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["targets"] });
      Toast.show({ type: "success", text1: "Target removed" });
    },
  });

  async function changeStatus(id: string, status: TargetStatus) {
    await saveTargetStatus(id, status);
    setStatuses(await loadTargetStatuses());
    Toast.show({ type: "success", text1: `Marked as ${status}` });
  }

  return (
    <View className="gap-3">
      <View className="mb-1 flex-row items-center justify-between">
        <Text className="text-[18px] font-serif text-foreground">
          Your targets
        </Text>
        <Pressable
          onPress={() => {
            reset();
            setOpen(true);
          }}
          className="h-9 flex-row items-center gap-1.5 rounded-xl bg-primary px-3.5 active:opacity-85"
        >
          <Plus size={15} color="#ffffff" />
          <Text className="text-[13px] font-semibold text-white">Add</Text>
        </Pressable>
      </View>

      {isLoading && <ActivityIndicator color="#ea580c" className="py-6" />}

      {!isLoading && (data?.length ?? 0) === 0 && (
        <View className="items-center rounded-2xl border border-dashed border-border-strong bg-card px-6 py-8">
          <Text className="text-[14px] font-medium text-foreground">
            No targets yet
          </Text>
          <Text className="mt-1 text-center text-[12px] text-muted-foreground">
            Add goals or OKRs so recaps can connect your wins to outcomes.
          </Text>
        </View>
      )}

      {data?.map((t) => {
        const st = statuses[t.id] ?? "active";
        return (
          <View
            key={t.id}
            style={CARD_SHADOW}
            className="gap-2.5 rounded-2xl border border-border bg-card p-4"
          >
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <View className="mb-1.5 flex-row flex-wrap items-center gap-1.5">
                  <View className="rounded-md border border-primary-border bg-primary-soft px-2 py-0.5">
                    <Text className="text-[11px] font-medium text-primary">
                      {TARGET_TYPES.find((x) => x.value === t.type)?.label ?? t.type}
                    </Text>
                  </View>
                  {st !== "active" && (
                    <View className="rounded-md bg-muted px-2 py-0.5">
                      <Text className="text-[11px] font-medium capitalize text-muted-foreground">
                        {st}
                      </Text>
                    </View>
                  )}
                  {t.timeframe ? (
                    <Text className="text-[11px] text-muted-foreground">
                      {t.timeframe}
                    </Text>
                  ) : null}
                  {reminders[t.id]?.enabled ? (
                    <View className="flex-row items-center gap-1 rounded-md border border-primary-border bg-primary-soft px-2 py-0.5">
                      <Bell size={10} color="#ea580c" />
                      <Text className="text-[11px] font-medium text-primary tabular-nums">
                        {reminders[t.id].time} · 10m/5m/2m/1m
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text className="text-[15px] font-semibold text-foreground">
                  {t.title}
                </Text>
                {t.description ? (
                  <Text className="mt-1 text-[13px] text-muted-foreground">
                    {t.description}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => del.mutate(t.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/60"
              >
                <Trash2 size={14} color="#dc2626" />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap gap-1.5 border-t border-border/60 pt-2.5">
              <Pressable
                onPress={() => {
                  setEditing(t);
                  setTitle(t.title);
                  setType(t.type);
                  setDescription(t.description ?? "");
                  setTimeframe(t.timeframe ?? "");
                  const rem = reminders[t.id];
                  setReminderEnabled(rem ? rem.enabled : false);
                  setReminderTime(rem?.time ?? "19:00");
                  setOpen(true);
                }}
                className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1"
              >
                <Pencil size={11} color="#334155" />
                <Text className="text-[11px] font-medium text-foreground">Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => changeStatus(t.id, "completed")}
                className="flex-row items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1"
              >
                <CheckCircle2 size={11} color="#64748b" />
                <Text className="text-[11px] font-medium text-secondary">Complete</Text>
              </Pressable>
              <Pressable
                onPress={() => changeStatus(t.id, "archived")}
                className="flex-row items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1"
              >
                <Archive size={11} color="#64748b" />
                <Text className="text-[11px] font-medium text-secondary">Archive</Text>
              </Pressable>
              <Pressable
                onPress={() => changeStatus(t.id, "cancelled")}
                className="flex-row items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1"
              >
                <Ban size={11} color="#64748b" />
                <Text className="text-[11px] font-medium text-secondary">Cancel</Text>
              </Pressable>
            </View>
          </View>
        );
      })}

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
              <Text className="text-[20px] font-serif text-foreground">
                {editing ? "Edit target" : "Add target"}
              </Text>
              <Pressable
                onPress={() => setOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
              >
                <X size={18} color="#334155" />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={{ padding: 20, gap: 16 }}
              keyboardShouldPersistTaps="handled"
            >
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Goal title
                </Text>
                <TextInput
                  className="h-12 rounded-xl border border-border bg-card px-4 text-[15px] text-foreground"
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Ship v2 onboarding flow"
                  placeholderTextColor="#64748b"
                />
              </View>
              <View>
                <Text className="mb-2 text-[13px] font-medium text-foreground">
                  Type
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {TARGET_TYPES.map((tt) => (
                    <Pressable
                      key={tt.value}
                      onPress={() => setType(tt.value)}
                      className={`rounded-xl border px-3 py-2 ${
                        type === tt.value
                          ? "border-primary bg-primary"
                          : "border-border bg-card"
                      }`}
                    >
                      <Text
                        className={`text-[13px] font-medium ${
                          type === tt.value ? "text-white" : "text-foreground"
                        }`}
                      >
                        {tt.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Description (optional)
                </Text>
                <TextInput
                  className="min-h-[84px] rounded-xl border border-border bg-card p-3.5 text-[14px] text-foreground"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add more details..."
                  placeholderTextColor="#64748b"
                  multiline
                  textAlignVertical="top"
                />
              </View>
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Timeframe (optional)
                </Text>
                <TextInput
                  className="h-12 rounded-xl border border-border bg-card px-4 text-[15px] text-foreground"
                  value={timeframe}
                  onChangeText={setTimeframe}
                  placeholder="e.g. Q1 2027, FY 2027"
                  placeholderTextColor="#64748b"
                />
              </View>
              <View className="rounded-xl border border-border bg-card p-3.5 gap-2.5">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-[14px] font-semibold text-foreground">
                      Daily goal reminder
                    </Text>
                    <Text className="mt-0.5 text-[12px] text-muted-foreground">
                      Alerts 10m, 5m, 2m, 1m before & at start time
                    </Text>
                  </View>
                  <Switch
                    value={reminderEnabled}
                    onValueChange={setReminderEnabled}
                    trackColor={{ false: "#cbd5e1", true: "#ea580c" }}
                    thumbColor="#ffffff"
                  />
                </View>
                {reminderEnabled && (
                  <View className="gap-3 border-t border-border/60 pt-2.5">
                    <Text className="text-[12px] font-medium text-muted-foreground">
                      Reminder time (24h)
                    </Text>
                    {(() => {
                      const [hStr, mStr] = reminderTime.split(":");
                      const hh = Math.min(23, Math.max(0, Number(hStr) || 0));
                      const mm = Math.min(59, Math.max(0, Number(mStr) || 0));
                      const setHM = (nextH: number, nextM: number) => {
                        const wrappedH = ((nextH % 24) + 24) % 24;
                        const wrappedM = ((nextM % 60) + 60) % 60;
                        setReminderTime(
                          `${String(wrappedH).padStart(2, "0")}:${String(wrappedM).padStart(2, "0")}`
                        );
                      };
                      return (
                        <View className="flex-row items-center gap-3">
                          <View className="flex-1 flex-row items-center justify-between rounded-xl border border-border bg-background px-2.5 py-2">
                            <Pressable
                              onPress={() => setHM(hh - 1, mm)}
                              hitSlop={8}
                              className="h-8 w-8 items-center justify-center rounded-lg bg-muted"
                            >
                              <Text className="text-[16px] font-bold text-foreground">-</Text>
                            </Pressable>
                            <Text className="text-[16px] font-semibold text-foreground tabular-nums">
                              {String(hh).padStart(2, "0")}h
                            </Text>
                            <Pressable
                              onPress={() => setHM(hh + 1, mm)}
                              hitSlop={8}
                              className="h-8 w-8 items-center justify-center rounded-lg bg-muted"
                            >
                              <Text className="text-[16px] font-bold text-foreground">+</Text>
                            </Pressable>
                          </View>
                          <Text className="text-[16px] font-bold text-muted-foreground">:</Text>
                          <View className="flex-1 flex-row items-center justify-between rounded-xl border border-border bg-background px-2.5 py-2">
                            <Pressable
                              onPress={() => setHM(hh, mm - 5)}
                              hitSlop={8}
                              className="h-8 w-8 items-center justify-center rounded-lg bg-muted"
                            >
                              <Text className="text-[16px] font-bold text-foreground">-</Text>
                            </Pressable>
                            <Text className="text-[16px] font-semibold text-foreground tabular-nums">
                              {String(mm).padStart(2, "0")}m
                            </Text>
                            <Pressable
                              onPress={() => setHM(hh, mm + 5)}
                              hitSlop={8}
                              className="h-8 w-8 items-center justify-center rounded-lg bg-muted"
                            >
                              <Text className="text-[16px] font-bold text-foreground">+</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })()}
                    <View className="flex-row flex-wrap gap-1.5">
                      {["07:00", "09:00", "18:00", "19:00", "20:00", "21:00"].map((preset) => (
                        <Pressable
                          key={preset}
                          onPress={() => setReminderTime(preset)}
                          className={`rounded-lg border px-2.5 py-1 ${
                            reminderTime === preset
                              ? "border-primary bg-primary"
                              : "border-border bg-muted/60"
                          }`}
                        >
                          <Text
                            className={`text-[12px] tabular-nums ${
                              reminderTime === preset
                                ? "font-semibold text-white"
                                : "text-foreground"
                            }`}
                          >
                            {preset}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
              </View>
              <Pressable
                onPress={() => save.mutate()}
                disabled={!title.trim() || save.isPending}
                className="mt-2 h-12 items-center justify-center rounded-xl bg-primary disabled:opacity-45"
              >
                <Text className="text-[15px] font-semibold text-white">
                  {editing ? "Update target" : "Save target"}
                </Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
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
  const [selectedDef, setSelectedDef] = useState<
    (typeof DEFAULT_BEHAVIOURS)[number] | null
  >(null);
  const [archivedIds, setArchivedIds] = useState<string[]>([]);

  const [name, setName] = useState("");
  const [good, setGood] = useState("");
  const [expected, setExpected] = useState("");
  const [leading, setLeading] = useState("");
  const [excelling, setExcelling] = useState("");
  const [bad, setBad] = useState("");

  useEffect(() => {
    loadArchivedBehaviours().then(setArchivedIds);
  }, []);

  const { data } = useQuery({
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
    setName("");
    setGood("");
    setExpected("");
    setLeading("");
    setExcelling("");
    setBad("");
    setAdvancedOpen(false);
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
      setOpen(false);
      reset();
      Toast.show({ type: "success", text1: "Behaviour added" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed to add behaviour" }),
  });

  return (
    <View className="gap-3">
      <View className="mb-1 flex-row items-center justify-between">
        <Text className="text-[18px] font-serif text-foreground">
          Behaviours
        </Text>
        <Pressable
          onPress={() => setOpen(true)}
          className="h-9 flex-row items-center gap-1.5 rounded-xl bg-primary px-3.5 active:opacity-85"
        >
          <Plus size={15} color="#ffffff" />
          <Text className="text-[13px] font-semibold text-white">Add</Text>
        </Pressable>
      </View>

      <View className="gap-2">
        {DEFAULT_BEHAVIOURS.map((b) => (
          <Pressable
            key={b.name}
            onPress={() => setSelectedDef(b)}
            style={CARD_SHADOW}
            className="rounded-2xl border border-border bg-card p-4 active:bg-muted/40"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-semibold text-foreground">
                {b.name}
              </Text>
              <View className="rounded-md bg-muted px-2 py-0.5">
                <Text className="text-[10px] font-medium text-muted-foreground">
                  Default
                </Text>
              </View>
            </View>
            <Text className="mt-1 text-[13px] text-muted-foreground">
              {b.short}
            </Text>
          </Pressable>
        ))}
      </View>

      {data?.map((b) => {
        const isArchived = archivedIds.includes(b.id);
        return (
          <View
            key={b.id}
            style={CARD_SHADOW}
            className="flex-row items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4"
          >
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text className="text-[15px] font-semibold text-foreground">
                  {b.name}
                </Text>
                {isArchived && (
                  <View className="rounded-md bg-muted px-2 py-0.5">
                    <Text className="text-[10px] text-muted-foreground">
                      Archived
                    </Text>
                  </View>
                )}
              </View>
              {b.good_description ? (
                <Text className="mt-0.5 text-[12px] text-muted-foreground">
                  {b.good_description}
                </Text>
              ) : null}
            </View>
            <View className="flex-row gap-1.5">
              <Pressable
                onPress={async () => {
                  await toggleArchivedBehaviour(b.id, !isArchived);
                  setArchivedIds(await loadArchivedBehaviours());
                }}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
              >
                <Archive size={14} color="#64748b" />
              </Pressable>
              <Pressable
                onPress={async () => {
                  await supabase.from("behaviours").delete().eq("id", b.id);
                  qc.invalidateQueries({ queryKey: ["behaviours"] });
                }}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
              >
                <Trash2 size={14} color="#dc2626" />
              </Pressable>
            </View>
          </View>
        );
      })}

      {/* Default definition modal */}
      <Modal
        visible={!!selectedDef}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDef(null)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/40 p-6"
          onPress={() => setSelectedDef(null)}
        >
          <View
            className="w-full rounded-3xl bg-card p-6"
            onStartShouldSetResponder={() => true}
          >
            <Text className="text-[20px] font-serif text-foreground">
              {selectedDef?.name}
            </Text>
            <Text className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
              {selectedDef?.definition}
            </Text>
            <Pressable
              onPress={() => setSelectedDef(null)}
              className="mt-5 h-11 items-center justify-center rounded-xl bg-primary"
            >
              <Text className="text-[14px] font-semibold text-white">Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Add behaviour modal */}
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
              <Text className="text-[20px] font-serif text-foreground">
                New behaviour
              </Text>
              <Pressable
                onPress={() => setOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
              >
                <X size={18} color="#334155" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Name
                </Text>
                <TextInput
                  className="h-12 rounded-xl border border-border bg-card px-4 text-[15px] text-foreground"
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Technical mentorship"
                  placeholderTextColor="#64748b"
                />
              </View>
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  What good looks like
                </Text>
                <TextInput
                  className="min-h-[80px] rounded-xl border border-border bg-card p-3.5 text-[14px] text-foreground"
                  value={good}
                  onChangeText={setGood}
                  placeholder="Describe positive signals..."
                  placeholderTextColor="#64748b"
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <Pressable
                onPress={() => setAdvancedOpen((v) => !v)}
                className="flex-row items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
              >
                <Text className="text-[13px] font-medium text-muted-foreground">
                  Advanced levels (optional)
                </Text>
                {advancedOpen ? (
                  <ChevronUp size={16} color="#64748b" />
                ) : (
                  <ChevronDown size={16} color="#64748b" />
                )}
              </Pressable>

              {advancedOpen && (
                <View className="gap-3">
                  <TextInput
                    className="min-h-[68px] rounded-xl border border-border bg-card p-3 text-[14px] text-foreground"
                    value={expected}
                    onChangeText={setExpected}
                    placeholder="Expected level..."
                    placeholderTextColor="#64748b"
                    multiline
                    textAlignVertical="top"
                  />
                  <TextInput
                    className="min-h-[68px] rounded-xl border border-border bg-card p-3 text-[14px] text-foreground"
                    value={leading}
                    onChangeText={setLeading}
                    placeholder="Leading level..."
                    placeholderTextColor="#64748b"
                    multiline
                    textAlignVertical="top"
                  />
                  <TextInput
                    className="min-h-[68px] rounded-xl border border-border bg-card p-3 text-[14px] text-foreground"
                    value={excelling}
                    onChangeText={setExcelling}
                    placeholder="Excelling level..."
                    placeholderTextColor="#64748b"
                    multiline
                    textAlignVertical="top"
                  />
                </View>
              )}

              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  What bad looks like
                </Text>
                <TextInput
                  className="min-h-[72px] rounded-xl border border-border bg-card p-3.5 text-[14px] text-foreground"
                  value={bad}
                  onChangeText={setBad}
                  placeholder="Describe anti-patterns..."
                  placeholderTextColor="#64748b"
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <Pressable
                onPress={() => add.mutate()}
                disabled={!name.trim() || add.isPending}
                className="h-12 items-center justify-center rounded-xl bg-primary disabled:opacity-45"
              >
                <Text className="text-[15px] font-semibold text-white">
                  Add behaviour
                </Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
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
      setName("");
      setCompany("");
      Toast.show({ type: "success", text1: "Team created" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed" }),
  });

  if (team) {
    return (
      <View
        style={CARD_SHADOW}
        className="rounded-2xl border border-border bg-card p-5"
      >
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted">
            <Users size={20} color="#334155" />
          </View>
          <View className="flex-1">
            <Text className="text-[18px] font-serif text-foreground">
              {team.name}
            </Text>
            {team.company ? (
              <Text className="text-[13px] text-muted-foreground">
                {team.company}
              </Text>
            ) : null}
          </View>
        </View>
        <Text className="mt-4 text-[12px] text-muted-foreground">
          Team invitations are coming in an upcoming update.
        </Text>
      </View>
    );
  }

  return (
    <View
      style={CARD_SHADOW}
      className="gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <View className="flex-row items-start gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted">
          <Users size={20} color="#334155" />
        </View>
        <View className="flex-1">
          <Text className="text-[19px] font-serif text-foreground">
            Create a team
          </Text>
          <Text className="mt-0.5 text-[13px] text-muted-foreground">
            Set up a team workspace to share behaviour frameworks and insights.
          </Text>
        </View>
      </View>

      <View>
        <Text className="mb-1.5 text-[13px] font-medium text-foreground">
          Team name
        </Text>
        <TextInput
          className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Product Team"
          placeholderTextColor="#64748b"
        />
      </View>
      <View>
        <Text className="mb-1.5 text-[13px] font-medium text-foreground">
          Company
        </Text>
        <TextInput
          className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
          value={company}
          onChangeText={setCompany}
          placeholder="e.g. Acme Inc"
          placeholderTextColor="#64748b"
        />
      </View>
      <Pressable
        onPress={() => create.mutate()}
        disabled={!name.trim() || create.isPending}
        className="h-12 items-center justify-center rounded-xl bg-primary disabled:opacity-40"
      >
        <Text className="text-[15px] font-semibold text-white">
          Create team
        </Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* PREFERENCES                                                        */
/* ------------------------------------------------------------------ */

function PreferencesTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { theme, toggle } = useTheme();

  const meta = (user?.user_metadata ?? {}) as Record<string, any>;

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      return {
        input_language: data?.input_language ?? meta.input_language ?? "en",
        output_language: data?.output_language ?? meta.output_language ?? "en",
        recap_reminder_enabled:
          data?.recap_reminder_enabled ?? meta.recap_reminder_enabled ?? false,
        recap_reminder_day:
          data?.recap_reminder_day ?? meta.recap_reminder_day ?? "friday",
        recap_reminder_time:
          data?.recap_reminder_time ?? meta.recap_reminder_time ?? "17:00",
        ...data,
      };
    },
    enabled: !!user,
  });

  const update = useMutation({
    mutationFn: async (
      patch: Partial<{
        input_language: string;
        output_language: string;
        recap_reminder_enabled: boolean;
        recap_reminder_day: string;
        recap_reminder_time: string;
      }>
    ) => {
      if (!user) throw new Error("Not signed in");
      const { error: authError } = await supabase.auth.updateUser({ data: patch });
      if (authError) throw authError;

      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        await supabase.from("profiles").update(patch).eq("user_id", user.id);
      } else {
        await supabase.from("profiles").insert({ user_id: user.id, ...patch });
      }
      return patch;
    },
    onSuccess: (patch) => {
      qc.setQueryData(["profile", user?.id], (old: any) => ({
        ...(old ?? {}),
        ...patch,
      }));
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed to save preference" }),
  });

  return (
    <View className="gap-3">
      <View style={CARD_SHADOW} className="rounded-2xl border border-border bg-card p-4">
        <Text className="text-[15px] font-semibold text-foreground">
          Your language
        </Text>
        <Text className="mb-2.5 mt-0.5 text-[12px] text-muted-foreground">
          Language you speak or write entries in
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {LANGUAGES.map((l) => {
            const active = (profile?.input_language ?? "en") === l.value;
            return (
              <Pressable
                key={l.value}
                onPress={() => update.mutate({ input_language: l.value })}
                className={`rounded-lg border px-3 py-1.5 ${
                  active ? "border-primary bg-primary" : "border-border bg-muted/60"
                }`}
              >
                <Text className={`text-[12px] font-medium ${active ? "text-white" : "text-foreground"}`}>
                  {l.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={CARD_SHADOW} className="rounded-2xl border border-border bg-card p-4">
        <Text className="text-[15px] font-semibold text-foreground">
          Output language
        </Text>
        <Text className="mb-2.5 mt-0.5 text-[12px] text-muted-foreground">
          Summaries, recaps, and drafts language
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {LANGUAGES.map((l) => {
            const active = (profile?.output_language ?? "en") === l.value;
            return (
              <Pressable
                key={l.value}
                onPress={() => update.mutate({ output_language: l.value })}
                className={`rounded-lg border px-3 py-1.5 ${
                  active ? "border-primary bg-primary" : "border-border bg-muted/60"
                }`}
              >
                <Text className={`text-[12px] font-medium ${active ? "text-white" : "text-foreground"}`}>
                  {l.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={CARD_SHADOW} className="rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[15px] font-semibold text-foreground">
              Weekly recap reminder
            </Text>
            <Text className="mt-0.5 text-[12px] text-muted-foreground">
              Choose your preferred recap day & time
            </Text>
          </View>
          <Switch
            value={!!profile?.recap_reminder_enabled}
            onValueChange={(v) => update.mutate({ recap_reminder_enabled: v })}
            trackColor={{ false: "#cbd5e1", true: "#ea580c" }}
            thumbColor="#ffffff"
          />
        </View>
        {profile?.recap_reminder_enabled && (
          <View className="mt-3 gap-2 border-t border-border/60 pt-3">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {DAYS.map((d) => {
                const active = profile.recap_reminder_day === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => update.mutate({ recap_reminder_day: d })}
                    className={`rounded-lg border px-2.5 py-1.5 ${
                      active ? "border-foreground bg-foreground" : "border-border bg-muted/60"
                    }`}
                  >
                    <Text className={`text-[12px] capitalize ${active ? "text-background font-semibold" : "text-foreground"}`}>
                      {d.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {TIMES.map((t) => {
                const active = profile.recap_reminder_time === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => update.mutate({ recap_reminder_time: t })}
                    className={`rounded-lg border px-2.5 py-1.5 ${
                      active ? "border-primary bg-primary" : "border-border bg-muted/60"
                    }`}
                  >
                    <Text className={`text-[12px] ${active ? "text-white font-semibold" : "text-foreground"}`}>
                      {t}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      <View
        style={CARD_SHADOW}
        className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-4"
      >
        <View className="flex-1 pr-3">
          <Text className="text-[15px] font-semibold text-foreground">
            Dark mode
          </Text>
          <Text className="mt-0.5 text-[12px] text-muted-foreground">
            Switch between light and dark theme
          </Text>
        </View>
        <Switch
          value={theme === "dark"}
          onValueChange={toggle}
          trackColor={{ false: "#cbd5e1", true: "#ea580c" }}
          thumbColor="#ffffff"
        />
      </View>

      <View
        style={CARD_SHADOW}
        className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-4"
      >
        <View className="flex-1 pr-3">
          <Text className="text-[15px] font-semibold text-foreground">
            Test goal notification
          </Text>
          <Text className="mt-0.5 text-[12px] text-muted-foreground">
            Send a sample reminder in 2 seconds
          </Text>
        </View>
        <Pressable
          onPress={async () => {
            const ok = await sendTestNotification();
            if (ok) {
              Toast.show({ type: "success", text1: "Test notification sent (2s)" });
            } else {
              Toast.show({
                type: "error",
                text1: "Permission needed",
                text2: "Enable notifications for Droplet in settings.",
              });
            }
          }}
          className="rounded-xl border border-primary-border bg-primary-soft px-3.5 py-2"
        >
          <Text className="text-[13px] font-semibold text-primary">Send test</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* PROFILE                                                            */
/* ------------------------------------------------------------------ */

function ProfileTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [aiUsage, setAiUsage] = useState(0);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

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

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");

  useEffect(() => {
    setName(
      profile?.display_name ||
        (user?.user_metadata?.display_name as string | undefined) ||
        ""
    );
    setTitle(
      profile?.job_title ||
        (user?.user_metadata?.job_title as string | undefined) ||
        ""
    );
    setCompany(
      profile?.company ||
        (user?.user_metadata?.company as string | undefined) ||
        ""
    );
  }, [profile?.id, profile?.display_name, profile?.job_title, profile?.company, user?.user_metadata]);

  const update = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const payload = {
        display_name: name.trim() || null,
        job_title: title.trim() || null,
        company: company.trim() || null,
      };
      // Persist to Auth user_metadata so name/job/company survive even if profiles RLS blocks writes
      await supabase.auth.updateUser({ data: payload });

      if (profile) {
        const { error } = await supabase
          .from("profiles")
          .update(payload)
          .eq("user_id", user.id);
        if (error) console.warn("profiles UPDATE error:", error.message);
      } else {
        const { error } = await supabase
          .from("profiles")
          .insert({ user_id: user.id, ...payload });
        if (error) console.warn("profiles INSERT error:", error.message);
      }
      return payload;
    },
    onSuccess: (payload) => {
      qc.setQueryData(["profile", user?.id], (old: any) => ({
        ...(old ?? {}),
        ...payload,
      }));
      setEditing(false);
      Toast.show({ type: "success", text1: "Profile updated" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed" }),
  });

  async function changePassword() {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email);
    if (error) Toast.show({ type: "error", text1: error.message });
    else Toast.show({ type: "success", text1: "Password reset email sent" });
  }

  function deleteMyData() {
    if (!user) return;
    Alert.alert(
      "Delete my data",
      "This will permanently remove all your entries, reviews, targets, behaviours, and team.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete all",
          style: "destructive",
          onPress: async () => {
            await Promise.all([
              supabase.from("entries").delete().eq("user_id", user.id),
              supabase.from("reviews").delete().eq("user_id", user.id),
              supabase.from("targets").delete().eq("user_id", user.id),
              supabase.from("behaviours").delete().eq("user_id", user.id),
              supabase.from("teams").delete().eq("owner_id", user.id),
            ]);
            qc.invalidateQueries();
            Toast.show({ type: "success", text1: "Your data has been removed" });
          },
        },
      ]
    );
  }

  if (isLoading) return <ActivityIndicator color="#ea580c" className="py-12" />;

  const initial =
    name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "D";
  const usagePct = Math.min(100, (aiUsage / 10) * 100);

  return (
    <View className="gap-3">
      <View
        style={CARD_SHADOW}
        className="items-center rounded-2xl border border-border bg-card p-6"
      >
        <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-primary">
          <Text className="text-[28px] font-serif text-white">{initial}</Text>
        </View>

        {editing ? (
          <View className="w-full gap-3.5 pt-2">
            <TextInput
              className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
              value={name}
              onChangeText={setName}
              placeholder="Display name"
              placeholderTextColor="#64748b"
            />
            <TextInput
              className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
              value={title}
              onChangeText={setTitle}
              placeholder="Job title"
              placeholderTextColor="#64748b"
            />
            <TextInput
              className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
              value={company}
              onChangeText={setCompany}
              placeholder="Company"
              placeholderTextColor="#64748b"
            />
            <View className="flex-row gap-2.5 pt-1">
              <Pressable
                onPress={() => setEditing(false)}
                className="h-12 flex-1 items-center justify-center rounded-xl border border-border"
              >
                <Text className="text-[14px] font-medium text-muted-foreground">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={() => update.mutate()}
                disabled={update.isPending}
                className="h-12 flex-1 items-center justify-center rounded-xl bg-primary"
              >
                <Text className="text-[14px] font-semibold text-white">
                  Save profile
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="w-full items-center">
            <Text className="text-[22px] font-serif text-foreground">
              {name || "Your profile"}
            </Text>
            <Text className="mt-1 text-[13px] text-muted-foreground">
              {user?.email}
            </Text>
            {(title || company) && (
              <Text className="mt-1.5 text-center text-[13px] text-secondary">
                {title}
                {title && company ? " · " : ""}
                {company}
              </Text>
            )}
            <Pressable
              onPress={() => setEditing(true)}
              className="mt-5 h-10 flex-row items-center gap-2 rounded-xl border border-border bg-muted/60 px-4"
            >
              <Pencil size={14} color="#334155" />
              <Text className="text-[13px] font-medium text-foreground">
                Edit profile
              </Text>
            </Pressable>
          </View>
        )}

        {/* AI Usage Meter */}
        <View className="mt-6 w-full border-t border-border/70 pt-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] font-medium text-muted-foreground">
              AI usage this week
            </Text>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-[12px] font-semibold text-foreground"
            >
              {aiUsage}/10
            </Text>
          </View>
          <View className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <View
              style={{ width: `${usagePct}%` }}
              className="h-full rounded-full bg-primary"
            />
          </View>
        </View>
      </View>

      <Pressable
        onPress={changePassword}
        style={CARD_SHADOW}
        className="h-12 flex-row items-center gap-2.5 rounded-xl border border-border bg-card px-4"
      >
        <KeyRound size={16} color="#334155" />
        <Text className="text-[14px] font-medium text-foreground">
          Change password
        </Text>
      </Pressable>

      <Pressable
        onPress={deleteMyData}
        style={CARD_SHADOW}
        className="h-12 flex-row items-center gap-2.5 rounded-xl border border-destructive-border bg-destructive-soft px-4"
      >
        <Trash2 size={16} color="#dc2626" />
        <Text className="text-[14px] font-medium text-destructive">
          Delete my data
        </Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* HELP                                                               */
/* ------------------------------------------------------------------ */

function HelpTab() {
  return (
    <View className="gap-3">
      <View
        style={CARD_SHADOW}
        className="gap-3 rounded-2xl border border-border bg-card p-5"
      >
        <View className="flex-row items-start gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted">
            <LifeBuoy size={18} color="#334155" />
          </View>
          <View className="flex-1">
            <Text className="text-[18px] font-serif text-foreground">
              Need a hand?
            </Text>
            <Text className="mt-0.5 text-[13px] text-muted-foreground">
              Questions, feedback, or anything else.
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => Linking.openURL("mailto:hello@droplet.app")}
          className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
        >
          <Mail size={15} color="#ffffff" />
          <Text className="text-[14px] font-semibold text-white">
            Contact support
          </Text>
        </Pressable>
      </View>

      <Text className="mt-1 px-0.5 text-[14px] font-semibold text-foreground">
        Quick tips
      </Text>
      <View
        style={CARD_SHADOW}
        className="overflow-hidden rounded-2xl border border-border bg-card"
      >
        {TIPS.map((t, i) => (
          <View
            key={i}
            className={`flex-row items-start gap-3 px-4 py-3.5 ${
              i < TIPS.length - 1 ? "border-b border-border/70" : ""
            }`}
          >
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="mt-0.5 w-4 text-[12px] font-medium text-muted-foreground"
            >
              {i + 1}
            </Text>
            <Text className="flex-1 text-[13px] leading-relaxed text-foreground">
              {t}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
