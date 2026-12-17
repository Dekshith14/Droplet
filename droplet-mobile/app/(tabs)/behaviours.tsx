import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { format, subDays, parseISO, differenceInDays } from "date-fns";
import {
  Sparkles,
  History,
  Copy,
  Share2,
  FileText,
  X,
  Activity,
  Trash2,
  Info,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";
import Svg, { Polygon, Line, Circle, Rect, Text as SvgText } from "react-native-svg";
import { ScreenHeader, CARD_SHADOW, useTabScrollPadding } from "@/components/ui";

const MAX_SCORE = 5;

function BehaviourBarChart({
  data,
  width,
}: {
  data: { label: string; value: number }[];
  width: number;
}) {
  const height = 220;
  const padLeft = 24;
  const padRight = 10;
  const padTop = 16;
  const padBottom = 38;
  const chartW = Math.max(width - padLeft - padRight, 100);
  const chartH = height - padTop - padBottom;
  const slotW = chartW / data.length;
  const barW = Math.min(slotW * 0.54, 34);

  return (
    <Svg width={width} height={height}>
      {[0, 1, 2, 3, 4, 5].map((tick) => {
        const y = padTop + chartH - (tick / MAX_SCORE) * chartH;
        return (
          <React.Fragment key={tick}>
            <Line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth={1}
              strokeDasharray={tick === 0 ? undefined : "3,3"}
            />
            <SvgText
              x={padLeft - 7}
              y={y + 3}
              fontSize={10}
              fill="#64748b"
              textAnchor="end"
            >
              {tick}
            </SvgText>
          </React.Fragment>
        );
      })}
      {data.map((d, i) => {
        const clamped = Math.max(0, Math.min(MAX_SCORE, d.value));
        const barH = (clamped / MAX_SCORE) * chartH;
        const x = padLeft + i * slotW + (slotW - barW) / 2;
        const y = padTop + chartH - barH;
        return (
          <React.Fragment key={d.label}>
            <Rect
              x={x}
              y={y}
              width={barW}
              height={Math.max(barH, 0)}
              rx={6}
              ry={6}
              fill="#ea580c"
            />
            <SvgText
              x={x + barW / 2}
              y={height - 14}
              fontSize={10}
              fill="#64748b"
              textAnchor="middle"
            >
              {d.label}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

function BehaviourRadarChart({
  data,
  width,
}: {
  data: { label: string; value: number }[];
  width: number;
}) {
  const height = 250;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const radius = Math.min(width, height) * 0.32;
  const count = data.length;
  const angleFor = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / count;

  const polygonPoints = (levelRatio: number) =>
    data
      .map((_, i) => {
        const a = angleFor(i);
        const r = radius * levelRatio;
        return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
      })
      .join(" ");

  const dataPoints = data
    .map((d, i) => {
      const a = angleFor(i);
      const r = radius * (Math.max(0, Math.min(MAX_SCORE, d.value)) / MAX_SCORE);
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    })
    .join(" ");

  return (
    <Svg width={width} height={height}>
      {[0.2, 0.4, 0.6, 0.8, 1].map((lvl) => (
        <Polygon
          key={lvl}
          points={polygonPoints(lvl)}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={1}
        />
      ))}
      {data.map((d, i) => {
        const a = angleFor(i);
        const x2 = cx + radius * Math.cos(a);
        const y2 = cy + radius * Math.sin(a);
        const lx = cx + (radius + 24) * Math.cos(a);
        const ly = cy + (radius + 18) * Math.sin(a);
        return (
          <React.Fragment key={d.label}>
            <Line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#e2e8f0" strokeWidth={1} />
            <SvgText
              x={lx}
              y={ly + 3}
              fontSize={10}
              fill="#64748b"
              textAnchor="middle"
            >
              {d.label}
            </SvgText>
          </React.Fragment>
        );
      })}
      <Polygon
        points={dataPoints}
        fill="#f97316"
        fillOpacity={0.22}
        stroke="#ea580c"
        strokeWidth={2}
      />
      {data.map((d, i) => {
        const a = angleFor(i);
        const r = radius * (Math.max(0, Math.min(MAX_SCORE, d.value)) / MAX_SCORE);
        return (
          <Circle
            key={`dot-${d.label}`}
            cx={cx + r * Math.cos(a)}
            cy={cy + r * Math.sin(a)}
            r={3.5}
            fill="#ea580c"
            stroke="#67e8f9"
            strokeWidth={1.2}
          />
        );
      })}
    </Svg>
  );
}

const BEHAVIOURS = [
  "Ownership",
  "Collaboration",
  "Communication",
  "Customer Focus",
  "Continuous Improvement",
];

const RANGE_PRESETS = [
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "All time", days: 3650 },
];

interface Analysis {
  narrative: string;
  evidence: { behaviour: string; examples: { content: string; entry_date: string; entry_id?: string }[] }[];
  opportunities: { behaviour: string; reason: string; actions: string[] }[];
  questions: { behaviour: string; items: string[] }[];
  scores: Record<string, number>;
  date_range: { start: string; end: string };
  total_entries: number;
}

export default function BehavioursScreen() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const scrollBottomPad = useTabScrollPadding();
  const [chartType, setChartType] = useState<"radar" | "bars">("radar");
  const [chartWidth, setChartWidth] = useState(280);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  const [signalsInfoOpen, setSignalsInfoOpen] = useState(false);
  const [rangeDays, setRangeDays] = useState(30);
  const start = format(subDays(new Date(), rangeDays), "yyyy-MM-dd");
  const end = format(new Date(), "yyyy-MM-dd");

  const past = useQuery({
    queryKey: ["reviews", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const delAnalysis = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      Toast.show({ type: "success", text1: "Analysis deleted" });
    },
  });

  const isStale = generatedAt
    ? differenceInDays(new Date(), parseISO(generatedAt)) >= 7
    : false;

  const gen = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "analysis", start_date: start, end_date: end, categories: [] },
      });
      if (error) {
        let msg = error.message ?? "Failed to generate";
        try {
          const ctx = (error as any)?.context;
          if (ctx && typeof ctx.json === "function") {
            const body = await ctx.json();
            if (body?.error) msg = body.error;
          }
        } catch {
          /* keep default message */
        }
        throw new Error(msg);
      }
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { review: { generated_text: string; created_at: string } };
    },
    onSuccess: (d) => {
      try {
        const parsed = JSON.parse(d.review.generated_text) as Analysis;
        setAnalysis(parsed);
        setGeneratedAt(d.review.created_at);
        setGenOpen(false);
      } catch {
        Toast.show({ type: "error", text1: "Couldn't parse analysis. Try again." });
      }
      qc.invalidateQueries({ queryKey: ["reviews"] });
      Toast.show({ type: "success", text1: "Patterns analysis ready" });
    },
    onError: (e: any) =>
      Toast.show({
        type: "error",
        text1: "Analysis failed",
        text2: e.message ?? "Please try again.",
      }),
  });

  useEffect(() => {
    if (analysis || gen.isPending) return;
    if (!past.data || past.data.length === 0) return;
    for (const row of past.data) {
      try {
        const p = JSON.parse(row.generated_text);
        if (p?.scores) {
          setAnalysis(p);
          setGeneratedAt(row.created_at);
          break;
        }
      } catch {
        /* ignore */
      }
    }
  }, [past.data, analysis, gen.isPending]);

  function loadPast(text: string, createdAt: string) {
    try {
      const p = JSON.parse(text);
      if (p?.scores) {
        setAnalysis(p);
        setGeneratedAt(createdAt);
        setHistoryOpen(false);
        Toast.show({ type: "success", text1: "Loaded analysis" });
      }
    } catch {
      Toast.show({ type: "error", text1: "Couldn't load this analysis" });
    }
  }

  async function copyMarkdown() {
    if (!analysis) return;
    await Clipboard.setStringAsync(toMarkdown(analysis));
    Toast.show({ type: "success", text1: "Copied as Markdown" });
  }

  async function shareMarkdown() {
    if (!analysis) return;
    await Share.share({
      message: toMarkdown(analysis),
      title: "Droplet Patterns Analysis",
    });
  }

  const chartData = BEHAVIOURS.map((b) => ({
    label:
      b === "Customer Focus"
        ? "Customer"
        : b === "Continuous Improvement"
        ? "Improve"
        : b,
    value: analysis?.scores[b] ?? 0,
  }));

  const observed = analysis
    ? BEHAVIOURS.filter((b) => (analysis.scores[b] ?? 0) > 0)
    : [];
  const noEvidence = analysis
    ? BEHAVIOURS.filter((b) => (analysis.scores[b] ?? 0) === 0)
    : [];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <ScreenHeader
        title="Patterns"
        subtitle="Last 30 days"
        right={
          <Pressable
            onPress={() => setHistoryOpen(true)}
            className="h-10 flex-row items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 active:bg-muted"
          >
            <History size={14} color="#44403c" strokeWidth={1.8} />
            <Text className="text-[13px] font-medium text-foreground">
              History
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: scrollBottomPad,
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header action row */}
        <View
          style={CARD_SHADOW}
          className="flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
        >
          <View className="flex-1">
            <Text className="text-[16px] font-semibold text-foreground">
              Behaviour analysis
            </Text>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="mt-0.5 text-[12px] text-muted-foreground"
            >
              {analysis
                ? `${format(parseISO(analysis.date_range.start), "MMM d")} – ${format(
                    parseISO(analysis.date_range.end),
                    "MMM d, yyyy"
                  )} · ${analysis.total_entries} entries`
                : "Surface themes from your recent entries"}
            </Text>
          </View>
          <Pressable
            onPress={() => setGenOpen(true)}
            disabled={gen.isPending}
            className="h-10 flex-row items-center gap-1.5 rounded-xl bg-primary px-3.5 active:opacity-85 disabled:opacity-50"
          >
            {gen.isPending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Sparkles size={14} color="#ffffff" strokeWidth={1.8} />
                <Text className="text-[13px] font-medium text-white">
                  Generate
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {isStale && analysis && (
          <View className="flex-row items-center justify-between gap-2 rounded-2xl border border-primary-border bg-primary-soft px-4 py-3">
            <Text className="flex-1 text-[12px] font-medium text-primary">
              It's been over a week — consider refreshing.
            </Text>
            <Pressable onPress={() => setGenOpen(true)}>
              <Text className="text-[12px] font-semibold text-primary underline">
                Refresh
              </Text>
            </Pressable>
          </View>
        )}

        {/* Loading Skeleton */}
        {gen.isPending && (
          <View className="gap-3">
            <View className="h-20 rounded-2xl border border-border bg-muted/60" />
            <View className="h-64 rounded-2xl border border-border bg-muted/60" />
          </View>
        )}

        {/* Empty State */}
        {!analysis && !gen.isPending && (
          <View className="items-center rounded-2xl border border-dashed border-border-strong bg-card px-6 py-12">
            <View className="mb-3 h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted">
              <Activity size={20} color="#6b655e" strokeWidth={1.8} />
            </View>
            <Text className="text-[15px] font-semibold text-foreground">
              No analysis yet
            </Text>
            <Text className="mt-1 text-center text-[13px] text-muted-foreground">
              Tap Generate to surface behaviours and evidence from your entries.
            </Text>
          </View>
        )}

        {/* Results */}
        {analysis && !gen.isPending && (
          <>
            {/* Compact Stat Row */}
            <View className="flex-row gap-2.5">
              {[
                { label: "Entries", value: String(analysis.total_entries) },
                { label: "Behaviours", value: String(observed.length) },
              ].map((s) => (
                <View
                  key={s.label}
                  style={CARD_SHADOW}
                  className="flex-1 rounded-2xl border border-border bg-card p-3.5"
                >
                  <Text className="text-[12px] text-muted-foreground">
                    {s.label}
                  </Text>
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="mt-1 text-[22px] font-semibold text-foreground"
                  >
                    {s.value}
                  </Text>
                </View>
              ))}
              <Pressable
                onPress={() => setSignalsInfoOpen((v) => !v)}
                style={CARD_SHADOW}
                className="flex-1 rounded-2xl border border-border bg-card p-3.5"
              >
                <View className="flex-row items-center gap-1">
                  <Text className="text-[12px] text-muted-foreground">
                    Signals
                  </Text>
                  <Info size={12} color="#64748b" />
                </View>
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="mt-1 text-[22px] font-semibold text-foreground"
                >
                  {String(
                    analysis.evidence.reduce((a, b) => a + b.examples.length, 0)
                  )}
                </Text>
              </Pressable>
            </View>
            {signalsInfoOpen && (
              <Text className="rounded-xl bg-muted px-3.5 py-2.5 text-[12px] text-muted-foreground">
                Total signals counts unique behaviour detections across your entries (max 1 per behaviour per entry).
              </Text>
            )}

            {/* Behaviour Map Chart */}
            <View
              style={CARD_SHADOW}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-[15px] font-semibold text-foreground">
                  Behaviour map
                </Text>
                <View className="flex-row rounded-lg border border-border bg-muted p-0.5">
                  {(["radar", "bars"] as const).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setChartType(t)}
                      className={`rounded-md px-3 py-1 ${
                        chartType === t ? "bg-card" : ""
                      }`}
                    >
                      <Text
                        className={`text-[12px] ${
                          chartType === t
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground"
                        }`}
                      >
                        {t === "radar" ? "Radar" : "Bars"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View
                className="w-full items-center"
                onLayout={(ev) => {
                  const w = Math.floor(ev.nativeEvent.layout.width);
                  if (w > 120 && w !== chartWidth) setChartWidth(w);
                }}
              >
                {chartType === "bars" ? (
                  <BehaviourBarChart data={chartData} width={chartWidth} />
                ) : (
                  <BehaviourRadarChart data={chartData} width={chartWidth} />
                )}
              </View>
              {observed.length > 0 && (
                <View className="mt-3 flex-row flex-wrap gap-1.5 border-t border-border/70 pt-3">
                  {observed.map((b) => (
                    <View
                      key={b}
                      className="rounded-md bg-muted px-2.5 py-1"
                    >
                      <Text className="text-[12px] font-medium text-secondary">
                        {b}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Narrative */}
            <View
              style={CARD_SHADOW}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <Text className="mb-2.5 text-[19px] font-serif text-foreground">
                Performance narrative
              </Text>
              <Text className="text-[14px] leading-relaxed text-foreground">
                {analysis.narrative}
              </Text>
            </View>

            {/* Evidence */}
            {analysis.evidence.length > 0 && (
              <View className="gap-2.5">
                <Text className="px-0.5 text-[19px] font-serif text-foreground">
                  Evidence
                </Text>
                {analysis.evidence.map((ev) => (
                  <View
                    key={ev.behaviour}
                    style={CARD_SHADOW}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <View className="mb-2 flex-row items-center justify-between">
                      <Text className="text-[14px] font-semibold text-foreground">
                        {ev.behaviour}
                      </Text>
                      <Text
                        style={{ fontVariant: ["tabular-nums"] }}
                        className="text-[12px] text-muted-foreground"
                      >
                        {ev.examples.length}{" "}
                        {ev.examples.length === 1 ? "example" : "examples"}
                      </Text>
                    </View>
                    <View className="gap-2">
                      {ev.examples.map((ex, i) => (
                        <View key={i} className="flex-row gap-2.5">
                          <View className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <Text className="flex-1 text-[13px] leading-relaxed text-foreground">
                            {ex.content}{" "}
                            <Text className="text-[12px] text-muted-foreground">
                              ({format(parseISO(ex.entry_date), "MMM d")})
                            </Text>
                            {ex.entry_id ? (
                              <Text
                                onPress={() => router.push(`/entry/${ex.entry_id}` as any)}
                                className="text-[12px] font-semibold text-primary underline"
                              >
                                {" "}View
                              </Text>
                            ) : null}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Opportunities */}
            {analysis.opportunities.length > 0 && (
              <View className="gap-2.5">
                <Text className="px-0.5 text-[19px] font-serif text-foreground">
                  Opportunities to grow
                </Text>
                {analysis.opportunities.map((o) => (
                  <View
                    key={o.behaviour}
                    style={CARD_SHADOW}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-[14px] font-semibold text-foreground">
                        {o.behaviour}
                      </Text>
                      {noEvidence.includes(o.behaviour) && (
                        <View className="rounded-md bg-muted px-2 py-0.5">
                          <Text className="text-[11px] font-medium text-muted-foreground">
                            No evidence
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                      {o.reason}
                    </Text>
                    {o.actions.length > 0 && (
                      <View className="mt-3 gap-1.5 border-t border-border/70 pt-3">
                        <Text className="text-[12px] font-semibold text-foreground">
                          Suggested actions
                        </Text>
                        {o.actions.map((a, i) => (
                          <View key={i} className="flex-row gap-2">
                            <View className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60" />
                            <Text className="flex-1 text-[13px] leading-snug text-foreground">
                              {a}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Questions */}
            {analysis.questions.length > 0 && (
              <View className="gap-2.5">
                <Text className="px-0.5 text-[19px] font-serif text-foreground">
                  Questions for colleagues
                </Text>
                {analysis.questions.map((q) => (
                  <View
                    key={q.behaviour}
                    style={CARD_SHADOW}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <Text className="mb-2 text-[14px] font-semibold text-foreground">
                      {q.behaviour}
                    </Text>
                    <View className="gap-2">
                      {q.items.map((item, i) => (
                        <View key={i} className="flex-row gap-2.5">
                          <View className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/50" />
                          <Text className="flex-1 text-[13px] leading-snug text-foreground">
                            {item}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Export */}
            <View
              style={CARD_SHADOW}
              className="rounded-2xl border border-border bg-card p-4"
            >
              <Text className="text-[14px] font-semibold text-foreground">
                Export analysis
              </Text>
              <Text className="mt-0.5 text-[12px] text-muted-foreground">
                Copy or share this report as Markdown.
              </Text>
              <View className="mt-3 flex-row gap-2.5">
                <Pressable
                  onPress={copyMarkdown}
                  className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 active:bg-muted"
                >
                  <Copy size={14} color="#44403c" />
                  <Text className="text-[13px] font-medium text-foreground">
                    Copy
                  </Text>
                </Pressable>
                <Pressable
                  onPress={shareMarkdown}
                  className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 active:bg-muted"
                >
                  <Share2 size={14} color="#44403c" />
                  <Text className="text-[13px] font-medium text-foreground">
                    Share
                  </Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Past Analyses Modal */}
      <Modal
        visible={historyOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setHistoryOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
          <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
            <Text className="text-[20px] font-serif text-foreground">
              Past analyses
            </Text>
            <Pressable
              onPress={() => setHistoryOpen(false)}
              accessibilityLabel="Close"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
            >
              <X size={18} color="#44403c" />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
            {(past.data?.length ?? 0) === 0 ? (
              <Text className="py-12 text-center text-[14px] text-muted-foreground">
                No analyses yet.
              </Text>
            ) : (
              past.data!.map((r) => (
                <View
                  key={r.id}
                  style={CARD_SHADOW}
                  className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <Pressable
                    onPress={() => loadPast(r.generated_text, r.created_at)}
                    className="flex-1 flex-row items-center gap-3"
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted">
                      <FileText size={16} color="#334155" />
                    </View>
                    <View className="flex-1">
                      <Text
                        style={{ fontVariant: ["tabular-nums"] }}
                        className="text-[14px] font-semibold text-foreground"
                      >
                        {format(parseISO(r.date_range_start), "MMM d")} –{" "}
                        {format(parseISO(r.date_range_end), "MMM d, yyyy")}
                      </Text>
                      <Text className="mt-0.5 text-[12px] text-muted-foreground">
                        Generated {format(parseISO(r.created_at), "MMM d, h:mm a")}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => delAnalysis.mutate(r.id)}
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

      {/* Generate Range Preset Modal */}
      <Modal
        visible={genOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGenOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/40"
          onPress={() => setGenOpen(false)}
        >
          <SafeAreaView edges={["bottom"]} className="rounded-t-3xl bg-card">
            <View className="px-5 pb-6 pt-5" onStartShouldSetResponder={() => true}>
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-[20px] font-serif text-foreground">
                  Generate analysis
                </Text>
                <Pressable
                  onPress={() => setGenOpen(false)}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                >
                  <X size={16} color="#334155" />
                </Pressable>
              </View>
              <Text className="mb-2.5 text-[12px] font-medium text-muted-foreground">
                Timeframe
              </Text>
              <View className="mb-5 flex-row flex-wrap gap-2">
                {RANGE_PRESETS.map((p) => (
                  <Pressable
                    key={p.label}
                    onPress={() => setRangeDays(p.days)}
                    className={`rounded-xl border px-3.5 py-2 ${
                      rangeDays === p.days
                        ? "border-primary bg-primary"
                        : "border-border bg-muted/60"
                    }`}
                  >
                    <Text
                      className={`text-[13px] font-medium ${
                        rangeDays === p.days ? "text-white" : "text-foreground"
                      }`}
                    >
                      Last {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => gen.mutate()}
                disabled={gen.isPending}
                className="h-12 items-center justify-center rounded-xl bg-primary disabled:opacity-50"
              >
                {gen.isPending ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-[15px] font-semibold text-white">
                    Generate analysis
                  </Text>
                )}
              </Pressable>
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function toMarkdown(a: Analysis): string {
  let md = `# Behaviours Analysis\n\n_${a.date_range.start} – ${a.date_range.end} · ${a.total_entries} entries_\n\n`;
  md += `## Performance Narrative\n\n${a.narrative}\n\n`;
  md += `## Evidence\n\n`;
  for (const e of a.evidence) {
    md += `### ${e.behaviour}\n`;
    for (const ex of e.examples) md += `- ${ex.content} _(${ex.entry_date})_\n`;
    md += `\n`;
  }
  md += `## Opportunities to Grow\n\n`;
  for (const o of a.opportunities) {
    md += `### ${o.behaviour}\n${o.reason}\n`;
    for (const act of o.actions) md += `- ${act}\n`;
    md += `\n`;
  }
  return md;
}
