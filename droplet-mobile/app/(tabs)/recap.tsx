import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
  Share,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  addWeeks,
  subWeeks,
  startOfWeek,
  endOfWeek,
  format,
  parseISO,
  isSameDay,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  History,
  FileEdit,
  ArrowRight,
  Sparkles,
  X,
  Copy,
  Share2,
  Trash2,
  Check,
  TrendingUp,
  Mail,
  MessageSquare,
  FileText,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import Toast from "react-native-toast-message";
import { useRouter } from "expo-router";
import {
  AmbientHeroGlow,
  ScreenHeader,
  HERO_SHADOW,
  useGlassStyles,
  useTabScrollPadding,
} from "@/components/ui";
import {
  buildFallbackRecap,
  getGoalCheckins,
  getGoalFreezes,
  type StructuredRecap,
} from "@/lib/dropletMeta";
import {
  recapToSlack,
  recapToEmail,
  buildPerformanceReviewHtml,
  buildPerformanceReviewMarkdown,
} from "@/lib/exportFormatters";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export default function RecapScreen() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const scrollBottomPad = useTabScrollPadding();
  const { isDark, panel, elevated } = useGlassStyles();
  const [offset, setOffset] = useState(0);
  const [recap, setRecap] = useState<StructuredRecap | null>(null);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const today = new Date();
  const weekStart = startOfWeek(addWeeks(today, offset), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const startStr = format(weekStart, "yyyy-MM-dd");
  const endStr = format(weekEnd, "yyyy-MM-dd");

  const cachedAllEntries = qc.getQueryData<any[]>(["entries", user?.id]);
  const cachedWeekSlice = cachedAllEntries?.filter(
    (item) => item.entry_date >= startStr && item.entry_date <= endStr
  );

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries-week", user?.id, startStr],
    initialData: cachedWeekSlice,
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("entries")
          .select("*")
          .eq("user_id", user!.id)
          .gte("entry_date", startStr)
          .lte("entry_date", endStr);
        if (error) {
          if (cachedWeekSlice) return cachedWeekSlice;
          throw error;
        }
        return data;
      } catch (e) {
        if (cachedWeekSlice) return cachedWeekSlice;
        throw e;
      }
    },
    enabled: !!user,
  });

  const past = useQuery({
    queryKey: ["recaps", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const gen = useMutation({
    mutationFn: async (opts?: {
      mode?: "weekly_recap" | "multi_week";
      start?: string;
      end?: string;
    }) => {
      const s = opts?.start ?? startStr;
      const e = opts?.end ?? endStr;
      const mode = opts?.mode ?? "weekly_recap";
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode, start_date: s, end_date: e, categories: [] },
      });
      if (error || (data as any)?.error) {
        const fb = buildFallbackRecap(entries ?? [], s, e);
        return { id: null as string | null, parsed: fb };
      }
      const parsed = JSON.parse((data as any).review.generated_text) as StructuredRecap;
      return {
        id: (data as any).review.id as string,
        parsed: parsed?.metrics ? parsed : buildFallbackRecap(entries ?? [], s, e),
      };
    },
    onSuccess: (d) => {
      setRecap(d.parsed);
      setActiveReviewId(d.id);
      qc.invalidateQueries({ queryKey: ["recaps"] });
      Toast.show({ type: "success", text1: "Recap ready" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed to generate" }),
  });

  const delReview = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setRecap(null);
      setActiveReviewId(null);
      qc.invalidateQueries({ queryKey: ["recaps"] });
      Toast.show({ type: "success", text1: "Recap deleted" });
    },
  });

  function loadPast(r: any) {
    try {
      const p = JSON.parse(r.generated_text);
      if (p?.metrics) {
        setRecap(p as StructuredRecap);
      } else {
        setRecap({
          narrative: p?.narrative ?? r.generated_text,
          metrics: { wins: 0, goals_hit: 0, entries: p?.total_entries ?? 0, tasks: 0 },
          wins: [],
          challenges: [],
          behaviour_highlights: [],
          focus_areas: [],
          date_range: { start: r.date_range_start, end: r.date_range_end },
        });
      }
      setActiveReviewId(r.id);
    } catch {
      Toast.show({ type: "error", text1: "Couldn't open recap" });
    }
    setHistoryOpen(false);
  }

  function recapToText(r: StructuredRecap) {
    let txt = `Recap (${r.date_range.start} – ${r.date_range.end})\n\n${r.narrative}\n\n`;
    if (r.wins.length) txt += `Wins:\n${r.wins.map((w) => `- ${w}`).join("\n")}\n\n`;
    if (r.challenges.length)
      txt += `Challenges:\n${r.challenges.map((c) => `- ${c}`).join("\n")}\n\n`;
    if (r.focus_areas.length)
      txt += `Focus Areas:\n${r.focus_areas.map((f) => `- ${f}`).join("\n")}\n`;
    return txt;
  }

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const hasEntry = (d: Date) =>
    entries?.some((e) => isSameDay(parseISO(e.entry_date), d)) ?? false;
  const total = entries?.length ?? 0;

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={280} />
      <ScreenHeader
        title="Recaps"
        subtitle={`${total} ${total === 1 ? "entry" : "entries"} this week`}
        right={
          <Pressable
            onPress={() => setHistoryOpen(true)}
            style={panel}
            className="h-10 flex-row items-center gap-2 rounded-xl px-4 active:opacity-80"
          >
            <History size={14} color={isDark ? "#d6d3d1" : "#334155"} strokeWidth={1.8} />
            <Text className="text-[13px] font-medium text-foreground">
              History
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: scrollBottomPad,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Week Navigator + Activity Dots Card */}
        <View
          style={panel}
          className="rounded-3xl p-6"
        >
          <View className="mb-5 flex-row items-center justify-between">
            <Pressable
              onPress={() => setOffset((o) => o - 1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
            >
              <ChevronLeft size={16} color="#334155" />
            </Pressable>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-[14px] font-semibold text-foreground"
            >
              {format(weekStart, "MMM d")} – {format(weekEnd, "MMM d")}
            </Text>
            <Pressable
              onPress={() => setOffset((o) => Math.min(0, o + 1))}
              disabled={offset >= 0}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60 disabled:opacity-35"
            >
              <ChevronRight size={16} color="#334155" />
            </Pressable>
          </View>

          {isLoading ? (
            <View className="h-16 items-center justify-center">
              <ActivityIndicator color="#ea580c" />
            </View>
          ) : (
            <>
              <View className="flex-row justify-between">
                {dates.map((d, i) => {
                  const has = hasEntry(d);
                  const isToday = isSameDay(d, today);
                  return (
                    <View key={i} className="items-center gap-2">
                      <Text className="text-[11px] font-medium text-muted-foreground">
                        {DAYS[i]}
                      </Text>
                      <View
                        className={`h-8 w-8 items-center justify-center rounded-full border ${
                          has
                            ? "border-primary bg-primary"
                            : isToday
                            ? "border-foreground bg-muted"
                            : "border-border bg-background"
                        }`}
                      >
                        {has ? (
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

              <View className="mt-5 border-t border-border/70 pt-4">
                <Pressable
                  onPress={() => gen.mutate({ mode: "weekly_recap" })}
                  disabled={gen.isPending || total === 0}
                  className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary active:opacity-85 disabled:opacity-40"
                >
                  {gen.isPending ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Sparkles size={15} color="#ffffff" strokeWidth={1.8} />
                      <Text className="text-[14px] font-semibold text-white">
                        Generate weekly recap
                      </Text>
                    </>
                  )}
                </Pressable>
                {total === 0 && (
                  <Text className="mt-2.5 text-center text-[12px] text-muted-foreground">
                    Add entries this week to generate a recap.
                  </Text>
                )}
              </View>
            </>
          )}
        </View>

        {gen.isPending && (
          <View className="h-36 rounded-2xl border border-border bg-muted/60" />
        )}

        {/* Structured Weekly Recap */}
        {recap && !gen.isPending && (
          <View
            style={elevated}
            className="gap-4 rounded-3xl p-6"
          >
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-[19px] font-serif text-foreground">
                  This week
                </Text>
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="mt-0.5 text-[12px] text-muted-foreground"
                >
                  {recap.date_range.start} – {recap.date_range.end}
                </Text>
              </View>
              <View className="flex-row gap-1.5">
                <Pressable
                  onPress={async () => {
                    await Clipboard.setStringAsync(recapToText(recap));
                    Toast.show({ type: "success", text1: "Copied recap" });
                  }}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                >
                  <Copy size={15} color="#334155" />
                </Pressable>
                <Pressable
                  onPress={() => Share.share({ message: recapToText(recap) })}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                >
                  <Share2 size={15} color="#334155" />
                </Pressable>
                {activeReviewId && (
                  <Pressable
                    onPress={() => delReview.mutate(activeReviewId)}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-destructive-border bg-destructive-soft"
                  >
                    <Trash2 size={15} color="#dc2626" />
                  </Pressable>
                )}
              </View>
            </View>

            {/* 1-Click Manager Check-in Export */}
            <View className="flex-row gap-2">
              <Pressable
                onPress={async () => {
                  await Clipboard.setStringAsync(recapToSlack(recap));
                  Toast.show({ type: "success", text1: "Copied for Slack" });
                }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 py-2"
              >
                <MessageSquare size={13} color="#ea580c" />
                <Text className="text-[12px] font-medium text-foreground">Copy for Slack</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  const { subject, body } = recapToEmail(recap);
                  await Clipboard.setStringAsync(`Subject: ${subject}\n\n${body}`);
                  const mailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                  Linking.openURL(mailUrl).catch(() => {});
                  Toast.show({ type: "success", text1: "Email snippet ready" });
                }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 py-2"
              >
                <Mail size={13} color="#ea580c" />
                <Text className="text-[12px] font-medium text-foreground">Manager Email</Text>
              </Pressable>
            </View>

            <Text className="text-[14px] leading-relaxed text-foreground">
              {recap.narrative}
            </Text>

            <View className="flex-row gap-2">
              {[
                { label: "Wins", value: recap.metrics.wins },
                { label: "Goals", value: recap.metrics.goals_hit },
                { label: "Entries", value: recap.metrics.entries },
                { label: "Tasks", value: recap.metrics.tasks },
              ].map((m) => (
                <View
                  key={m.label}
                  className="flex-1 items-center rounded-xl border border-border bg-muted/50 py-2.5"
                >
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="text-[18px] font-semibold text-foreground"
                  >
                    {m.value}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    {m.label}
                  </Text>
                </View>
              ))}
            </View>

            {recap.wins.length > 0 && (
              <View className="gap-1.5">
                <Text className="text-[13px] font-semibold text-foreground">
                  Wins
                </Text>
                {recap.wins.map((w, i) => (
                  <View key={i} className="flex-row gap-2">
                    <Check
                      size={14}
                      color="#ea580c"
                      style={{ marginTop: 2 }}
                    />
                    <Text className="flex-1 text-[13px] leading-snug text-foreground">
                      {w}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {recap.challenges.length > 0 && (
              <View className="gap-1">
                <Text className="text-[13px] font-semibold text-foreground">
                  Challenges
                </Text>
                {recap.challenges.map((c, i) => (
                  <Text
                    key={i}
                    className="text-[13px] leading-snug text-muted-foreground"
                  >
                    • {c}
                  </Text>
                ))}
              </View>
            )}

            {recap.focus_areas.length > 0 && (
              <View className="gap-1">
                <Text className="text-[13px] font-semibold text-foreground">
                  Focus areas for next week
                </Text>
                {recap.focus_areas.map((f, i) => (
                  <Text
                    key={i}
                    className="text-[13px] leading-snug text-muted-foreground"
                  >
                    → {f}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Quiet grouped actions: Progress report + Prepare a draft */}
        <View
          style={panel}
          className="overflow-hidden rounded-3xl"
        >
          <View className="border-b border-border/70 p-4">
            <View className="mb-3 flex-row items-center gap-2.5">
              <TrendingUp size={16} color="#64748b" strokeWidth={1.75} />
              <View className="flex-1">
                <Text className="text-[14px] font-medium text-foreground">
                  Progress report
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  Roll up multiple weeks into one summary
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() =>
                  gen.mutate({
                    mode: "multi_week",
                    start: format(subWeeks(today, 4), "yyyy-MM-dd"),
                    end: format(today, "yyyy-MM-dd"),
                  })
                }
                disabled={gen.isPending}
                className="h-10 flex-1 items-center justify-center rounded-xl border border-border bg-background active:bg-muted"
              >
                <Text className="text-[13px] font-medium text-foreground">
                  Last 4 weeks
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  gen.mutate({
                    mode: "multi_week",
                    start: format(subWeeks(today, 8), "yyyy-MM-dd"),
                    end: format(today, "yyyy-MM-dd"),
                  })
                }
                disabled={gen.isPending}
                className="h-10 flex-1 items-center justify-center rounded-xl border border-border bg-background active:bg-muted"
              >
                <Text className="text-[13px] font-medium text-foreground">
                  Last 8 weeks
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="border-b border-border/70 p-4">
            <View className="mb-3 flex-row items-center gap-2.5">
              <FileText size={16} color="#ea580c" strokeWidth={1.75} />
              <View className="flex-1">
                <Text className="text-[14px] font-medium text-foreground">
                  Performance review export
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  Export Quarter or Year as PDF or Markdown
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2">
              <Pressable
                onPress={async () => {
                  try {
                    const since = format(subWeeks(today, 13), "yyyy-MM-dd");
                    const { data: ents } = await supabase
                      .from("entries")
                      .select("entry_date,category,content")
                      .eq("user_id", user!.id)
                      .gte("entry_date", since)
                      .order("entry_date", { ascending: false });
                    const [checkins, freezes] = await Promise.all([
                      getGoalCheckins(),
                      getGoalFreezes(),
                    ]);
                    const html = buildPerformanceReviewHtml({
                      periodLabel: "Last Quarter (90 days)",
                      userName:
                        (user?.user_metadata?.display_name as string) ||
                        user?.email?.split("@")[0] ||
                        "Droplet User",
                      entries: ents ?? [],
                      goalCheckins: checkins,
                      frozenDates: freezes,
                    });
                    const { uri } = await Print.printToFileAsync({ html });
                    await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
                  } catch (e: any) {
                    Toast.show({ type: "error", text1: e.message ?? "PDF export failed" });
                  }
                }}
                className="h-10 flex-1 items-center justify-center rounded-xl border border-primary-border bg-primary-soft"
              >
                <Text className="text-[13px] font-semibold text-primary">
                  Quarter PDF
                </Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  try {
                    const since = format(subWeeks(today, 52), "yyyy-MM-dd");
                    const { data: ents } = await supabase
                      .from("entries")
                      .select("entry_date,category,content")
                      .eq("user_id", user!.id)
                      .gte("entry_date", since)
                      .order("entry_date", { ascending: false });
                    const [checkins, freezes] = await Promise.all([
                      getGoalCheckins(),
                      getGoalFreezes(),
                    ]);
                    const md = buildPerformanceReviewMarkdown({
                      periodLabel: "Full Year (52 weeks)",
                      userName:
                        (user?.user_metadata?.display_name as string) ||
                        user?.email?.split("@")[0] ||
                        "Droplet User",
                      entries: ents ?? [],
                      goalCheckins: checkins,
                      frozenDates: freezes,
                    });
                    const path = `${FileSystem.cacheDirectory}droplet-review-${format(today, "yyyy-MM-dd")}.md`;
                    await FileSystem.writeAsStringAsync(path, md);
                    await Sharing.shareAsync(path, { mimeType: "text/markdown" });
                  } catch (e: any) {
                    Toast.show({ type: "error", text1: e.message ?? "Markdown export failed" });
                  }
                }}
                className="h-10 flex-1 items-center justify-center rounded-xl border border-border bg-background"
              >
                <Text className="text-[13px] font-medium text-foreground">
                  Year Markdown
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => router.push("/drafts" as any)}
            className="flex-row items-center gap-3 px-4 py-3.5 active:bg-muted/50"
          >
            <FileEdit size={16} color="#64748b" strokeWidth={1.75} />
            <View className="flex-1">
              <Text className="text-[14px] font-medium text-foreground">
                Prepare a draft
              </Text>
              <Text className="text-[12px] text-muted-foreground">
                1:1, self-assessment, weekly or sprint update
              </Text>
            </View>
            <ArrowRight size={16} color="#94a3b8" />
          </Pressable>
        </View>
      </ScrollView>

      {/* Past Recaps Modal */}
      <Modal
        visible={historyOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setHistoryOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
            <Text className="text-[20px] font-serif text-foreground">
              Past recaps
            </Text>
            <Pressable
              onPress={() => setHistoryOpen(false)}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
            >
              <X size={18} color="#334155" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
            {(past.data?.length ?? 0) === 0 ? (
              <Text className="py-12 text-center text-[14px] text-muted-foreground">
                No recaps yet.
              </Text>
            ) : (
              past.data!.map((r) => (
                <View
                  key={r.id}
                  style={panel}
                  className="flex-row items-center justify-between rounded-2xl p-4"
                >
                  <Pressable onPress={() => loadPast(r)} className="flex-1 pr-2">
                    <Text
                      style={{ fontVariant: ["tabular-nums"] }}
                      className="text-[14px] font-semibold text-foreground"
                    >
                      {format(parseISO(r.date_range_start), "MMM d")} –{" "}
                      {format(parseISO(r.date_range_end), "MMM d, yyyy")}
                    </Text>
                    <Text className="mt-1 text-[12px] text-muted-foreground">
                      Generated {format(parseISO(r.created_at), "MMM d, h:mm a")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => delReview.mutate(r.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                  >
                    <Trash2 size={15} color="#dc2626" />
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
