import { useState, useMemo } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { format, parseISO, subDays, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { Calendar, ChevronRight, Clock, Search, X } from "lucide-react-native";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import {
  AmbientHeroGlow,
  ScreenHeader,
  CategoryIcon,
  useGlassStyles,
  useTabScrollPadding,
} from "@/components/ui";

interface Entry {
  id: string;
  content: string;
  category: string;
  entry_date: string;
}

const DATE_PRESETS = [
  { label: "All time", days: null as number | null },
  { label: "Today", days: 0 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
];

export default function TimelineScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const scrollBottomPad = useTabScrollPadding();
  const { isDark, panel } = useGlassStyles();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [presetDays, setPresetDays] = useState<number | null>(null);

  const { data: entries, isLoading } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Entry[];
    },
    enabled: !!user,
  });

  const filteredEntries = useMemo(() => {
    if (!entries) return [];
    const q = search.trim().toLowerCase();
    const now = new Date();
    return entries.filter((e) => {
      if (presetDays !== null) {
        const d = parseISO(e.entry_date);
        const start = startOfDay(subDays(now, presetDays));
        const end = endOfDay(now);
        if (!isWithinInterval(d, { start, end })) return false;
      }
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (q && !e.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, presetDays, categoryFilter, search]);

  const grouped = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of filteredEntries) {
      if (!m.has(e.entry_date)) m.set(e.entry_date, []);
      m.get(e.entry_date)!.push(e);
    }
    return Array.from(m.entries());
  }, [filteredEntries]);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const activePresetLabel =
    DATE_PRESETS.find((p) => p.days === presetDays)?.label ?? "Filter";

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={280} />
      <ScreenHeader
        title="Timeline"
        subtitle={
          entries
            ? `${filteredEntries.length} ${filteredEntries.length === 1 ? "entry" : "entries"}`
            : undefined
        }
        right={
          <Pressable
            onPress={() => setFilterModalOpen(true)}
            style={presetDays !== null ? undefined : panel}
            className={`h-10 flex-row items-center gap-2 rounded-xl px-4 active:opacity-80 ${
              presetDays !== null
                ? "border border-primary-border bg-primary-soft"
                : ""
            }`}
          >
            <Calendar
              size={14}
              color={presetDays !== null ? "#ea580c" : isDark ? "#d6d3d1" : "#334155"}
              strokeWidth={1.8}
            />
            <Text
              className={`text-[13px] font-medium ${
                presetDays !== null ? "text-primary" : "text-foreground"
              }`}
            >
              {presetDays !== null ? activePresetLabel : "Filter"}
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
        keyboardShouldPersistTaps="handled"
      >
        {/* Search */}
        <View style={panel} className="flex-row items-center rounded-2xl px-4">
          <Search size={16} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search entries..."
            placeholderTextColor="#78716c"
            className="h-12 flex-1 px-3 text-[15px] text-foreground"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color="#64748b" />
            </Pressable>
          ) : null}
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Pressable
            onPress={() => setCategoryFilter("all")}
            className={`h-8 items-center justify-center rounded-lg border px-3 ${
              categoryFilter === "all"
                ? "border-foreground bg-foreground"
                : "border-border bg-card"
            }`}
          >
            <Text
              className={`text-[12px] font-medium ${
                categoryFilter === "all" ? "text-background" : "text-secondary"
              }`}
            >
              All
            </Text>
          </Pressable>
          {CATEGORIES.map((c) => {
            const active = categoryFilter === c.value;
            return (
              <Pressable
                key={c.value}
                onPress={() => setCategoryFilter(c.value)}
                className={`h-8 items-center justify-center rounded-lg border px-3 ${
                  active ? "border-primary bg-primary" : "border-border bg-card"
                }`}
              >
                <Text
                  className={`text-[12px] font-medium ${
                    active ? "text-white" : "text-secondary"
                  }`}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isLoading && (
          <View className="gap-3">
            {[1, 2, 3].map((i) => (
              <View key={i} className="h-32 rounded-2xl border border-border bg-muted/60" />
            ))}
          </View>
        )}

        {!isLoading && grouped.length === 0 && (
          <View
            style={panel}
            className="mt-2 items-center rounded-3xl px-6 py-12"
          >
            <View className="mb-4 h-12 w-12 items-center justify-center rounded-2xl border border-border bg-muted">
              <Clock size={20} color="#64748b" strokeWidth={1.8} />
            </View>
            <Text className="text-[16px] font-semibold text-foreground">
              No entries found
            </Text>
            <Text className="mt-1 text-center text-[14px] text-muted-foreground">
              Try clearing your filters or log a win from Home.
            </Text>
          </View>
        )}

        {grouped.map(([date, items]) => {
          const isToday = date === todayStr;
          return (
            <View
              key={date}
              style={panel}
              className="overflow-hidden rounded-3xl"
            >
              <View className="flex-row items-center justify-between border-b border-border/60 bg-muted/35 px-4 py-3">
                <View className="flex-row items-center gap-2">
                  <Text className="text-[13px] font-semibold text-foreground">
                    {format(parseISO(date), "EEEE, MMM d")}
                  </Text>
                  {isToday && (
                    <View className="rounded-md bg-primary-soft px-2 py-0.5">
                      <Text className="text-[10px] font-semibold text-primary">
                        Today
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="text-[12px] font-medium text-muted-foreground"
                >
                  {items.length} {items.length === 1 ? "entry" : "entries"}
                </Text>
              </View>

              {items.map((e, idx) => (
                <Pressable
                  key={e.id}
                  onPress={() => router.push(`/entry/${e.id}` as any)}
                  className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-muted/50 ${
                    idx < items.length - 1 ? "border-b border-border/60" : ""
                  }`}
                >
                  <View className="mt-0.5 h-8 w-8 shrink-0 items-center justify-center self-start rounded-lg border border-border bg-muted/60">
                    <CategoryIcon category={e.category} size={14} color="#334155" />
                  </View>
                  <View className="flex-1">
                    <Text
                      className="text-[14px] leading-snug text-foreground"
                      numberOfLines={2}
                    >
                      {e.content}
                    </Text>
                    <Text className="mt-1 text-[12px] text-muted-foreground">
                      {categoryLabel(e.category)}
                    </Text>
                  </View>
                  <ChevronRight size={16} color="#94a3b8" />
                </Pressable>
              ))}
            </View>
          );
        })}
      </ScrollView>

      {/* Date Preset Filter Modal */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/40"
          onPress={() => setFilterModalOpen(false)}
        >
          <SafeAreaView edges={["bottom"]} className="rounded-t-3xl bg-card">
            <View className="px-5 pb-6 pt-5" onStartShouldSetResponder={() => true}>
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-[20px] font-serif text-foreground">
                  Filter by date
                </Text>
                <Pressable
                  onPress={() => setFilterModalOpen(false)}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                >
                  <X size={16} color="#334155" />
                </Pressable>
              </View>

              <View className="overflow-hidden rounded-2xl border border-border">
                {DATE_PRESETS.map((p, idx) => {
                  const selected = presetDays === p.days;
                  return (
                    <Pressable
                      key={p.label}
                      className={`flex-row items-center justify-between px-4 py-3.5 active:bg-muted/50 ${
                        idx < DATE_PRESETS.length - 1 ? "border-b border-border" : ""
                      } ${selected ? "bg-primary-soft/60" : "bg-card"}`}
                      onPress={() => {
                        setPresetDays(p.days);
                        setFilterModalOpen(false);
                      }}
                    >
                      <Text className={`text-[15px] ${selected ? "font-semibold text-primary" : "font-medium text-foreground"}`}>
                        {p.label}
                      </Text>
                      {selected && <View className="h-2 w-2 rounded-full bg-primary" />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </View>
  );
}
