import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  NativeModules,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, Easing } from "react-native-reanimated";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, startOfWeek, addDays, subDays, isSameDay, parseISO } from "date-fns";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { calculateStreak } from "@/utils/streak";
import QuickLogForm from "@/features/dashboard/QuickLogForm";
import VoiceRecorder from "@/features/dashboard/VoiceRecorder";
import {
  Flame,
  Mic,
  PenLine,
  ChevronRight,
  Target,
  X,
  CheckCircle2,
  ListChecks,
  RefreshCw,
  Check,
  Plus,
} from "lucide-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import {
  BrandLogo,
  CategoryBadge,
  CARD_SHADOW,
  HERO_SHADOW,
  useTabScrollPadding,
} from "@/components/ui";
import {
  buildFallbackDailyActions,
  buildFallbackEntryMeta,
  saveEntryMeta,
  getGoalCheckins,
  toggleGoalCheckin,
  getGoalFreezes,
  toggleGoalFreeze,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";
import { ContributionGraph } from "@/components/ContributionGraph";

const QUOTES = [
  "Progress isn't always visible, but it's always happening.",
  "Small wins compound into meaningful stories.",
  "Today's notes become tomorrow's evidence.",
  "Every entry is a step forward.",
  "Capture the moment while the details are fresh.",
];

const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];

interface DailyAction {
  title: string;
  reason: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const { action: deepLinkAction } = useLocalSearchParams<{ action?: string }>();
  const qc = useQueryClient();
  const { user } = useAuth();
  const scrollBottomPad = useTabScrollPadding();
  const [recordOpen, setRecordOpen] = useState(false);
  const [textOpen, setTextOpen] = useState(false);

  useEffect(() => {
    if (deepLinkAction === "record") {
      setRecordOpen(true);
    } else if (deepLinkAction === "log") {
      setTextOpen(true);
    }
  }, [deepLinkAction]);
  const [voiceTranscript, setVoiceTranscript] = useState("");

  // For Today dialog
  const [actionsOpen, setActionsOpen] = useState(false);
  const [actions, setActions] = useState<DailyAction[]>([]);
  const [selectedActions, setSelectedActions] = useState<Record<number, boolean>>({});
  const [loadingActions, setLoadingActions] = useState(false);
  const [loggingActions, setLoggingActions] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: entries } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handle =
    profile?.display_name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  const streak = entries ? calculateStreak(entries.map((e) => e.entry_date)) : 0;
  const recent = entries?.slice(0, 3) ?? [];
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayEntry = entries?.find((e) => e.entry_date === todayStr) ?? null;
  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>({});
  const [frozenDates, setFrozenDates] = useState<string[]>([]);

  useEffect(() => {
    getGoalCheckins().then(setGoalCheckins);
    getGoalFreezes().then(setFrozenDates);
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android" || !NativeModules.DropletWidget) return;
    const today = new Date();
    const levels: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = format(subDays(today, i), "yyyy-MM-dd");
      const eCount = (entries ?? []).filter((e) => e.entry_date === iso).length;
      const gCount = goalCheckins[iso]?.length ?? 0;
      const total = eCount + gCount;
      levels.push(total <= 0 ? 0 : total === 1 ? 1 : total === 2 ? 2 : total === 3 ? 3 : 4);
    }
    const todayDone = !!todayEntry || (goalCheckins[todayStr]?.length ?? 0) > 0;
    NativeModules.DropletWidget.updateWidget(streak, todayDone, levels.join(","));
  }, [entries, goalCheckins, streak, todayEntry, todayStr]);

  async function handleToggleTodayGoal() {
    const updated = await toggleGoalCheckin(todayStr);
    setGoalCheckins(updated);
    const done = (updated[todayStr]?.length ?? 0) > 0;
    Toast.show({
      type: "success",
      text1: done ? "Daily goal checked in" : "Goal check-in removed",
    });
  }

  async function handleToggleFreezeDate(dateISO: string) {
    const res = await toggleGoalFreeze(dateISO);
    if (res.limitReached) {
      Toast.show({
        type: "error",
        text1: "Monthly freeze limit reached",
        text2: "You get 2 grace days per month.",
      });
      return;
    }
    setFrozenDates(res.dates);
    Toast.show({
      type: "success",
      text1: res.added ? `Streak freeze applied (${dateISO})` : `Freeze removed (${dateISO})`,
    });
  }

  const weekDates = useMemo(() => {
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, []);

  const hasEntryOn = (date: Date) =>
    entries?.some((e) => isSameDay(parseISO(e.entry_date), date)) ?? false;

  function handleVoiceTranscript(text: string) {
    setVoiceTranscript(text);
    setRecordOpen(false);
    setTextOpen(true);
  }

  async function fetchDailyActions() {
    setLoadingActions(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "daily_actions" },
      });
      if (error || !data?.actions?.length) {
        setActions(buildFallbackDailyActions((entries ?? []).map((e) => e.content)));
      } else {
        setActions(data.actions.slice(0, 3));
      }
      setSelectedActions({});
    } catch {
      setActions(buildFallbackDailyActions((entries ?? []).map((e) => e.content)));
    } finally {
      setLoadingActions(false);
    }
  }

  function openForToday() {
    setActionsOpen(true);
    if (actions.length === 0) fetchDailyActions();
  }

  async function logSelectedActions() {
    const picked = actions.filter((_, i) => selectedActions[i]);
    if (picked.length === 0 || !user) return;
    setLoggingActions(true);
    try {
      const content = picked.map((a) => a.title).join("; ");
      const { data: inserted, error } = await supabase
        .from("entries")
        .insert({
          user_id: user.id,
          content,
          category: "delivery",
          entry_date: todayStr,
        })
        .select()
        .single();
      if (error) throw error;
      if (inserted) {
        await saveEntryMeta(inserted.id, {
          ...buildFallbackEntryMeta(content, "delivery"),
          source: "text",
        });
      }
      qc.invalidateQueries({ queryKey: ["entries"] });
      Toast.show({ type: "success", text1: "Actions logged to today" });
      setActionsOpen(false);
      setSelectedActions({});
    } catch (e: any) {
      Toast.show({ type: "error", text1: e.message ?? "Failed to log actions" });
    } finally {
      setLoggingActions(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: scrollBottomPad,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting Row */}
        <View className="mb-6 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center gap-3 pr-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl border border-border bg-card">
              <BrandLogo size={32} />
            </View>
            <View className="flex-1">
              <Text className="text-[12px] font-medium text-muted-foreground">
                {format(new Date(), "EEEE, MMMM d")}
              </Text>
              <Text
                className="text-[24px] font-serif leading-tight text-foreground"
                numberOfLines={1}
              >
                <Text className="capitalize">{handle}</Text>
              </Text>
            </View>
          </View>

          <View
            className={`flex-row items-center gap-1.5 rounded-xl border px-3 py-2 ${
              streak > 0
                ? "border-primary-border bg-primary-soft"
                : "border-border bg-card"
            }`}
          >
            <Flame
              size={14}
              color={streak > 0 ? "#ea580c" : "#64748b"}
              strokeWidth={2}
            />
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className={`text-[13px] font-semibold ${
                streak > 0 ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {streak}d
            </Text>
          </View>
        </View>

        {/* Hero Capture Section — quiet, calm, unslopped */}
        {todayEntry ? (
          <Animated.View
            entering={FadeInDown.duration(240).easing(Easing.out(Easing.cubic))}
            style={CARD_SHADOW}
            className="mb-5 items-center rounded-3xl border border-border bg-card px-6 py-8"
          >
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-muted">
              <CheckCircle2 size={24} color="#059669" strokeWidth={2} />
            </View>
            <Text className="text-[20px] font-serif text-foreground">
              Logged for today
            </Text>

            <View className="mt-6 w-full flex-row gap-2.5">
              <Pressable
                onPress={() => router.push(`/entry/${todayEntry.id}` as any)}
                className="h-11 flex-1 items-center justify-center rounded-xl border border-border bg-background active:bg-muted"
              >
                <Text className="text-[14px] font-medium text-foreground">
                  View entry
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setRecordOpen(true)}
                className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-primary active:opacity-85"
              >
                <Mic size={15} color="#ffffff" />
                <Text className="text-[14px] font-semibold text-white">
                  Record another
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setVoiceTranscript("");
                setTextOpen(true);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="mt-4 flex-row items-center gap-1.5"
            >
              <Plus size={14} color="#64748b" />
              <Text className="text-[13px] font-medium text-muted-foreground">
                Write instead
              </Text>
            </Pressable>
          </Animated.View>
        ) : (
          <Animated.View
            entering={FadeInDown.duration(240).easing(Easing.out(Easing.cubic))}
            style={CARD_SHADOW}
            className="mb-5 items-center rounded-3xl border border-border bg-card px-6 py-8"
          >
            <Pressable
              onPress={() => setRecordOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Record a voice entry"
              className="h-20 w-20 items-center justify-center rounded-full bg-primary active:opacity-85"
            >
              <Mic size={30} color="#ffffff" strokeWidth={1.8} />
            </Pressable>

            <Text className="mt-4 text-[16px] font-semibold text-foreground">
              Record today
            </Text>

            <Pressable
              onPress={() => {
                setVoiceTranscript("");
                setTextOpen(true);
              }}
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
              className="mt-3 flex-row items-center gap-1.5 active:opacity-70"
            >
              <PenLine size={14} color="#64748b" strokeWidth={1.8} />
              <Text className="text-[13px] font-medium text-muted-foreground">
                Write instead
              </Text>
            </Pressable>
          </Animated.View>
        )}

        {/* This Week Strip — quiet, single level */}
        <Animated.View
          entering={FadeInDown.delay(40).duration(240).easing(Easing.out(Easing.cubic))}
        >
          <Pressable
            onPress={() => router.push("/(tabs)/recap")}
            style={CARD_SHADOW}
            className="mb-4 rounded-2xl border border-border bg-card px-4 py-4 active:opacity-90"
          >
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-[13px] font-semibold text-foreground">
                This week
              </Text>
              <View className="flex-row items-center gap-1">
                <Text className="text-[12px] font-medium text-muted-foreground">
                  Recaps
                </Text>
                <ChevronRight size={14} color="#64748b" />
              </View>
            </View>
            <View className="flex-row justify-between">
              {weekDates.map((d, idx) => {
                const logged = hasEntryOn(d);
                const isToday = isSameDay(d, new Date());
                return (
                  <View key={idx} className="items-center gap-1.5">
                    <Text className="text-[11px] font-medium text-muted-foreground">
                      {WEEK_DAYS[idx]}
                    </Text>
                    <View
                      className={`h-8 w-8 items-center justify-center rounded-full border ${
                        logged
                          ? "border-primary bg-primary"
                          : isToday
                          ? "border-foreground bg-muted"
                          : "border-border bg-background"
                      }`}
                    >
                      {logged ? (
                        <Check size={14} color="#ffffff" strokeWidth={2.5} />
                      ) : (
                        <Text
                          style={{ fontVariant: ["tabular-nums"] }}
                          className={`text-[12px] font-medium ${
                            isToday ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {d.getDate()}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </Pressable>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(65).duration(240).easing(Easing.out(Easing.cubic))}
          className="mb-4"
        >
          <ContributionGraph
            entries={entries ?? []}
            goalCheckins={goalCheckins}
            frozenDates={frozenDates}
            onToggleTodayGoal={handleToggleTodayGoal}
            onToggleFreezeDate={handleToggleFreezeDate}
            todayCheckedIn={(goalCheckins[todayStr]?.length ?? 0) > 0}
          />
        </Animated.View>

        {/* Quiet grouped actions row (replaces loud stacked boxes) */}
        <Animated.View
          entering={FadeInDown.delay(80).duration(240).easing(Easing.out(Easing.cubic))}
          style={CARD_SHADOW}
          className="mb-6 overflow-hidden rounded-2xl border border-border bg-card"
        >
          <Pressable
            onPress={openForToday}
            className="flex-row items-center gap-3 border-b border-border/70 px-4 py-3.5 active:bg-muted/50"
          >
            <ListChecks size={17} color="#64748b" strokeWidth={1.75} />
            <Text className="flex-1 text-[14px] font-medium text-foreground">
              Daily suggestions
            </Text>
            <ChevronRight size={16} color="#94a3b8" />
          </Pressable>
          <Pressable
            onPress={() => router.push("/(tabs)/settings")}
            className="flex-row items-center gap-3 px-4 py-3.5 active:bg-muted/50"
          >
            <Target size={17} color="#64748b" strokeWidth={1.75} />
            <Text className="flex-1 text-[14px] font-medium text-foreground">
              Targets
            </Text>
            <ChevronRight size={16} color="#94a3b8" />
          </Pressable>
        </Animated.View>

        {/* Recent Entries */}
        {recent.length > 0 && (
          <View>
            <View className="mb-3 flex-row items-center justify-between px-0.5">
              <Text className="text-[14px] font-semibold text-foreground">
                Recent entries
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)/timeline")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="flex-row items-center gap-0.5"
              >
                <Text className="text-[13px] font-medium text-muted-foreground">
                  View all
                </Text>
                <ChevronRight size={14} color="#64748b" />
              </Pressable>
            </View>

            <View className="gap-2.5">
              {recent.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => router.push(`/entry/${e.id}` as any)}
                  style={CARD_SHADOW}
                  className="rounded-2xl border border-border bg-card p-4 active:opacity-90"
                >
                  <View className="mb-2.5 flex-row items-center justify-between">
                    <CategoryBadge category={e.category} />
                    <Text
                      style={{ fontVariant: ["tabular-nums"] }}
                      className="text-[12px] text-muted-foreground"
                    >
                      {format(parseISO(e.entry_date), "MMM d")}
                    </Text>
                  </View>
                  <Text
                    className="text-[14px] leading-relaxed text-foreground"
                    numberOfLines={2}
                  >
                    {e.content}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* For Today Modal */}
      <Modal
        visible={actionsOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActionsOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
            <View>
              <Text className="text-[20px] font-serif text-foreground">
                For today
              </Text>
              <Text className="text-[12px] text-muted-foreground">
                Tick what you'll tackle — we'll log it to today.
              </Text>
            </View>
            <Pressable
              onPress={() => setActionsOpen(false)}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
            >
              <X size={18} color="#334155" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
            {loadingActions ? (
              <ActivityIndicator color="#ea580c" className="py-10" />
            ) : (
              actions.map((a, i) => {
                const checked = !!selectedActions[i];
                return (
                  <Pressable
                    key={i}
                    onPress={() =>
                      setSelectedActions((p) => ({ ...p, [i]: !p[i] }))
                    }
                    className={`flex-row items-start gap-3 rounded-2xl border p-4 ${
                      checked
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-card"
                    }`}
                  >
                    <View
                      className={`mt-0.5 h-5 w-5 items-center justify-center rounded-md border ${
                        checked
                          ? "border-primary bg-primary"
                          : "border-border-strong bg-background"
                      }`}
                    >
                      {checked && <Check size={12} color="#ffffff" strokeWidth={2.5} />}
                    </View>
                    <View className="flex-1">
                      <Text className="text-[14px] font-semibold text-foreground">
                        {a.title}
                      </Text>
                      <Text className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
                        {a.reason}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            )}

            <View className="mt-4 flex-row gap-2.5">
              <Pressable
                onPress={fetchDailyActions}
                disabled={loadingActions}
                className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-card"
              >
                <RefreshCw size={15} color="#334155" />
                <Text className="text-[14px] font-medium text-foreground">
                  Refresh
                </Text>
              </Pressable>
              <Pressable
                onPress={logSelectedActions}
                disabled={
                  loggingActions ||
                  Object.values(selectedActions).every((v) => !v)
                }
                className="h-12 flex-1 items-center justify-center rounded-xl bg-primary disabled:opacity-45"
              >
                <Text className="text-[14px] font-semibold text-white">
                  {loggingActions ? "Logging…" : "Log actions"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Voice Record Modal */}
      <Modal
        visible={recordOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setRecordOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
              <Text className="text-[20px] font-serif text-foreground">
                Voice entry
              </Text>
              <Pressable
                onPress={() => setRecordOpen(false)}
                accessibilityLabel="Close"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
              >
                <X size={18} color="#334155" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <VoiceRecorder onTranscript={handleVoiceTranscript} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Quick Text Entry Modal */}
      <Modal
        visible={textOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setTextOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
              <Text className="text-[20px] font-serif text-foreground">
                Quick entry
              </Text>
              <Pressable
                onPress={() => setTextOpen(false)}
                accessibilityLabel="Close"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
              >
                <X size={18} color="#334155" />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={{ padding: 20 }}
              keyboardShouldPersistTaps="handled"
            >
              <QuickLogForm
                onSaved={() => setTextOpen(false)}
                initialText={voiceTranscript}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
