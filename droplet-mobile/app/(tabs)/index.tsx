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
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, Easing } from "react-native-reanimated";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, startOfWeek, addDays, isSameDay, parseISO } from "date-fns";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import QuickLogForm from "@/features/dashboard/QuickLogForm";
import VoiceRecorder from "@/features/dashboard/VoiceRecorder";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Mic,
  PenLine,
  ChevronRight,
  SlidersHorizontal,
  Target,
  X,
  CheckCircle2,
  ListChecks,
  RefreshCw,
  Check,
  Plus,
} from "lucide-react-native";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { moveLayoutItem } from "@/lib/personalPlanner";
import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import {
  AmbientHeroGlow,
  BrandLogo,
  CategoryBadge,
  CARD_SHADOW,
  HERO_SHADOW,
  getGlassElevatedStyle,
  getGlassPanelStyle,
  useTabScrollPadding,
} from "@/components/ui";
import { useTheme } from "@/lib/theme";
import {
  buildFallbackDailyActions,
  buildFallbackEntryMeta,
  saveEntryMeta,
} from "@/lib/dropletMeta";

const QUOTES = [
  "Progress isn't always visible, but it's always happening.",
  "Small wins compound into meaningful stories.",
  "Today's notes become tomorrow's evidence.",
  "Every entry is a step forward.",
  "Capture the moment while the details are fresh.",
];

type ProMobileSection = "hero" | "week" | "actions" | "recent";
const DEFAULT_PRO_MOBILE_ORDER: ProMobileSection[] = ["hero", "week", "actions", "recent"];
const PRO_MOBILE_LABELS: Record<ProMobileSection, string> = {
  hero: "Daily capture card",
  week: "This week",
  actions: "Suggestions & targets",
  recent: "Recent entries",
};
const PRO_MOBILE_LAYOUT_KEY = "droplet-pro-layout-mobile-v1";

const WEEK_DAYS = ["M", "T", "W", "T", "F", "S", "S"];

interface DailyAction {
  title: string;
  reason: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const { action: deepLinkAction } = useLocalSearchParams<{ action?: string }>();
  const qc = useQueryClient();
  const { user, isOfflineSession } = useAuth();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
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
  const recent = entries?.slice(0, 3) ?? [];
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayEntry = entries?.find((e) => e.entry_date === todayStr) ?? null;

  const [proOrder, setProOrder] = useState<ProMobileSection[]>([...DEFAULT_PRO_MOBILE_ORDER]);
  const [proHidden, setProHidden] = useState<ProMobileSection[]>([]);
  const [customizingLayout, setCustomizingLayout] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(PRO_MOBILE_LAYOUT_KEY).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        const valid = new Set<string>(DEFAULT_PRO_MOBILE_ORDER);
        const order = Array.isArray(parsed?.order)
          ? (parsed.order.filter((x: string) => valid.has(x)) as ProMobileSection[])
          : [];
        for (const d of DEFAULT_PRO_MOBILE_ORDER) if (!order.includes(d)) order.push(d);
        const hidden = Array.isArray(parsed?.hidden)
          ? (parsed.hidden.filter((x: string) => valid.has(x)) as ProMobileSection[])
          : [];
        setProOrder(order);
        setProHidden(hidden);
      } catch {
        /* ignore */
      }
    });
  }, []);

  function persistProLayout(order: ProMobileSection[], hidden: ProMobileSection[]) {
    setProOrder(order);
    setProHidden(hidden);
    AsyncStorage.setItem(PRO_MOBILE_LAYOUT_KEY, JSON.stringify({ order, hidden })).catch(() => {});
  }

  const weekDates = useMemo(() => {
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, []);

  const hasEntryOn = (date: Date) => {
    const iso = format(date, "yyyy-MM-dd");
    return (entries ?? []).some((e) => e.entry_date === iso);
  };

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
    <View className="flex-1 bg-background">
      {/* Full-bleed directional ambient lighting behind status bar & hero showcase */}
      <AmbientHeroGlow height={380} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 16,
          paddingBottom: scrollBottomPad,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Compact Workspace Switcher + Theme Row */}
        <WorkspaceTopBar activeMode="professional" />

        {/* Top Greeting Row (8pt rhythm) */}
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3 pr-2">
            <View
              style={getGlassPanelStyle(isDark)}
              className="h-12 w-12 items-center justify-center rounded-2xl"
            >
              <BrandLogo size={32} />
            </View>
            <View className="flex-1">
              <Text className="text-[12px] font-medium text-muted-foreground">
                {format(new Date(), "EEEE, MMMM d")}
              </Text>
              <Text
                className="text-[28px] font-serif leading-tight tracking-tight text-foreground"
                numberOfLines={1}
              >
                <Text className="capitalize">{handle}</Text>
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setCustomizingLayout((c) => !c)}
              style={
                customizingLayout
                  ? { backgroundColor: isDark ? "#f97316" : "#ea580c" }
                  : getGlassPanelStyle(isDark)
              }
              className="flex-row items-center gap-1 rounded-xl px-2.5 py-2 active:opacity-75"
            >
              <SlidersHorizontal
                size={13}
                color={customizingLayout ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917"}
              />
              <Text
                style={{
                  color: customizingLayout ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917",
                }}
                className="text-[11px] font-semibold"
              >
                {customizingLayout ? "Done" : "Arrange"}
              </Text>
            </Pressable>
            {isOfflineSession && (
              <View style={getGlassPanelStyle(isDark)} className="rounded-xl px-2.5 py-1.5">
                <Text className="text-[11px] font-medium text-muted-foreground">
                  Offline
                </Text>
              </View>
            )}
          </View>
        </View>

        {customizingLayout && (
          <View style={getGlassPanelStyle(isDark)} className="mb-4 rounded-2xl p-3 gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-semibold text-foreground">
                Reorder or hide sections
              </Text>
              <Pressable
                onPress={() => persistProLayout([...DEFAULT_PRO_MOBILE_ORDER], [])}
                className="rounded-full border border-border px-2.5 py-0.5"
              >
                <Text className="text-[11px] font-medium text-primary">Reset</Text>
              </Pressable>
            </View>
            {proHidden.length > 0 && (
              <View className="flex-row flex-wrap gap-1.5">
                {proHidden.map((hid) => (
                  <Pressable
                    key={hid}
                    onPress={() =>
                      persistProLayout(
                        proOrder,
                        proHidden.filter((x) => x !== hid)
                      )
                    }
                    className="flex-row items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                  >
                    <Eye size={11} color={isDark ? "#f97316" : "#ea580c"} />
                    <Text className="text-[11px] font-medium text-primary">
                      Show {PRO_MOBILE_LABELS[hid]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Reorderable Professional Home Sections */}
        {(() => {
          const visiblePro = proOrder.filter((s) => !proHidden.includes(s));
          return visiblePro.map((sec, sIdx) => {
            let content: React.ReactNode = null;
            if (sec === "hero") {
              content = todayEntry ? (
                <Animated.View
                  entering={FadeInDown.duration(240).easing(Easing.out(Easing.cubic))}
                  className="mb-6"
                >
                  <View
                    style={getGlassPanelStyle(isDark)}
                    className="mx-4 -mb-3 h-4 rounded-t-2xl opacity-75"
                  />
                  <View
                    style={getGlassElevatedStyle(isDark)}
                    className="items-center rounded-3xl p-6"
                  >
                    <View className="mb-4 h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft">
                      <CheckCircle2 size={24} color={isDark ? "#f97316" : "#ea580c"} strokeWidth={2} />
                    </View>
                    <Text className="text-[22px] font-serif text-foreground">
                      Logged for today
                    </Text>

                    <View className="mt-6 w-full flex-row gap-3">
                      <Pressable
                        onPress={() => router.push(`/entry/${todayEntry.id}` as any)}
                        className="h-12 flex-1 items-center justify-center rounded-2xl border border-border bg-background/80 active:bg-muted"
                      >
                        <Text className="text-[14px] font-semibold text-foreground">
                          View entry
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setRecordOpen(true)}
                        style={HERO_SHADOW}
                        className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-85"
                      >
                        <Mic size={16} color="#ffffff" />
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
                      className="mt-4 h-8 flex-row items-center gap-2"
                    >
                      <Plus size={14} color="#64748b" />
                      <Text className="text-[13px] font-medium text-muted-foreground">
                        Write instead
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              ) : (
                <Animated.View
                  entering={FadeInDown.duration(240).easing(Easing.out(Easing.cubic))}
                  className="mb-6"
                >
                  <View
                    style={getGlassPanelStyle(isDark)}
                    className="mx-4 -mb-3 h-4 rounded-t-2xl opacity-75"
                  />
                  <View
                    style={getGlassElevatedStyle(isDark)}
                    className="items-center rounded-3xl px-6 py-8"
                  >
                    <View
                      style={{
                        padding: 8,
                        borderRadius: 999,
                        backgroundColor: isDark
                          ? "rgba(249, 115, 22, 0.14)"
                          : "rgba(255, 145, 0, 0.12)",
                        borderWidth: 1,
                        borderColor: isDark
                          ? "rgba(249, 115, 22, 0.25)"
                          : "rgba(234, 88, 12, 0.18)",
                      }}
                    >
                      <Pressable
                        onPress={() => setRecordOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Record a voice entry"
                        style={HERO_SHADOW}
                        className="h-20 w-20 items-center justify-center rounded-full bg-primary active:opacity-85"
                      >
                        <Mic size={30} color="#ffffff" strokeWidth={1.8} />
                      </Pressable>
                    </View>

                    <Text className="mt-4 text-[18px] font-serif text-foreground">
                      Record today
                    </Text>
                    <Text className="mt-1 text-center text-[13px] text-muted-foreground" numberOfLines={2}>
                      {quote}
                    </Text>

                    <Pressable
                      onPress={() => {
                        setVoiceTranscript("");
                        setTextOpen(true);
                      }}
                      accessibilityRole="button"
                      hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                      className="mt-4 h-10 flex-row items-center gap-2 rounded-xl border border-border bg-background/70 px-4 active:opacity-70"
                    >
                      <PenLine size={14} color="#64748b" strokeWidth={1.8} />
                      <Text className="text-[13px] font-medium text-secondary">
                        Write instead
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              );
            } else if (sec === "week") {
              content = (
                <Animated.View
                  entering={FadeInDown.delay(40).duration(240).easing(Easing.out(Easing.cubic))}
                >
                  <Pressable
                    onPress={() => router.push("/(tabs)/recap")}
                    style={getGlassPanelStyle(isDark)}
                    className="mb-4 rounded-2xl p-4 active:opacity-90"
                  >
                    <View className="mb-3 flex-row items-center justify-between">
                      <Text className="text-[14px] font-semibold text-foreground">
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
                          <View key={idx} className="items-center gap-2">
                            <Text className="text-[12px] font-medium text-muted-foreground">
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
              );
            } else if (sec === "actions") {
              content = (
                <Animated.View
                  entering={FadeInDown.delay(80).duration(240).easing(Easing.out(Easing.cubic))}
                  style={getGlassPanelStyle(isDark)}
                  className="mb-6 overflow-hidden rounded-2xl"
                >
                  <Pressable
                    onPress={openForToday}
                    className="flex-row items-center gap-3 border-b border-border/70 p-4 active:bg-muted/50"
                  >
                    <ListChecks size={18} color="#64748b" strokeWidth={1.75} />
                    <Text className="flex-1 text-[14px] font-medium text-foreground">
                      Daily suggestions
                    </Text>
                    <ChevronRight size={16} color="#94a3b8" />
                  </Pressable>
                  <Pressable
                    onPress={() => router.push("/(tabs)/settings")}
                    className="flex-row items-center gap-3 p-4 active:bg-muted/50"
                  >
                    <Target size={18} color="#64748b" strokeWidth={1.75} />
                    <Text className="flex-1 text-[14px] font-medium text-foreground">
                      Targets
                    </Text>
                    <ChevronRight size={16} color="#94a3b8" />
                  </Pressable>
                </Animated.View>
              );
            } else if (sec === "recent") {
              if (recent.length === 0 && !customizingLayout) return null;
              content = (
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

                  {recent.length === 0 ? (
                    <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4 items-center">
                      <Text className="text-[12px] text-muted-foreground">No recent entries yet.</Text>
                    </View>
                  ) : (
                    <View className="gap-3">
                      {recent.map((e) => (
                        <Pressable
                          key={e.id}
                          onPress={() => router.push(`/entry/${e.id}` as any)}
                          style={getGlassPanelStyle(isDark)}
                          className="rounded-2xl p-4 active:opacity-90"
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
                  )}
                </View>
              );
            }

            if (!content) return null;

            return (
              <View
                key={sec}
                style={
                  customizingLayout
                    ? {
                        borderColor: "rgba(234,88,12,0.28)",
                        borderWidth: 1,
                        borderRadius: 24,
                        padding: 8,
                        marginBottom: 12,
                      }
                    : undefined
                }
              >
                {customizingLayout && (
                  <View className="mb-2 flex-row items-center justify-between px-1">
                    <Text className="text-[11px] font-semibold text-primary">
                      {PRO_MOBILE_LABELS[sec]}
                    </Text>
                    <View className="flex-row items-center gap-1.5">
                      <Pressable
                        disabled={sIdx <= 0}
                        onPress={() =>
                          persistProLayout(moveLayoutItem(proOrder, sec, -1), proHidden)
                        }
                        style={{ opacity: sIdx <= 0 ? 0.3 : 1 }}
                        className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
                      >
                        <ArrowUp size={12} color={isDark ? "#fafaf9" : "#1c1917"} />
                      </Pressable>
                      <Pressable
                        disabled={sIdx >= visiblePro.length - 1}
                        onPress={() =>
                          persistProLayout(moveLayoutItem(proOrder, sec, 1), proHidden)
                        }
                        style={{ opacity: sIdx >= visiblePro.length - 1 ? 0.3 : 1 }}
                        className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
                      >
                        <ArrowDown size={12} color={isDark ? "#fafaf9" : "#1c1917"} />
                      </Pressable>
                      <Pressable
                        onPress={() => persistProLayout(proOrder, [...proHidden, sec])}
                        className="h-6 w-6 items-center justify-center rounded-lg border border-border bg-background/80"
                      >
                        <EyeOff size={12} color="#ef4444" />
                      </Pressable>
                    </View>
                  </View>
                )}
                {content}
              </View>
            );
          });
        })()}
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
    </View>
  );
}
