import { useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, ChevronRight, Cloud, CloudOff, RefreshCw, Search } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { AmbientHeroGlow, getGlassElevatedStyle, getGlassPanelStyle, useTabScrollPadding } from "@/components/ui";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import {
  addDaysISO,
  formatDayLabel,
  formatShortDate,
  JOURNAL_PROMPTS,
  MOOD_OPTIONS,
  todayISO,
  type JournalMood,
} from "@/lib/personalPlanner";

export default function PersonalJournalScreen() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = useTabScrollPadding();
  const { state, update, syncStatus, syncNow } = usePersonalPlanner();
  const accent = isDark ? "#f97316" : "#ea580c";

  const [date, setDate] = useState(todayISO());
  const [search, setSearch] = useState("");
  const entry = state.journal[date] ?? { text: "", mood: undefined, updatedAt: "" };

  function setText(text: string) {
    update((prev) => ({
      ...prev,
      journal: {
        ...prev.journal,
        [date]: { ...(prev.journal[date] ?? {}), text, updatedAt: new Date().toISOString() },
      },
    }));
  }

  function setMood(mood: JournalMood) {
    update((prev) => ({
      ...prev,
      journal: {
        ...prev.journal,
        [date]: { text: prev.journal[date]?.text ?? "", mood, updatedAt: new Date().toISOString() },
      },
    }));
  }

  const pastEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.entries(state.journal)
      .filter(([, val]) => val?.text?.trim())
      .filter(([iso, val]) => !q || val.text.toLowerCase().includes(q) || iso.includes(q))
      .sort(([a], [b]) => b.localeCompare(a));
  }, [state.journal, search]);

  const statusLabel =
    syncStatus === "synced"
      ? "Synced to cloud"
      : syncStatus === "syncing"
      ? "Syncing…"
      : syncStatus === "local-only"
      ? "Saved locally"
      : "Offline cache";

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={260} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <WorkspaceTopBar activeMode="personal" />
        <Text className="text-[28px] font-serif font-bold text-foreground mb-4">Journal</Text>

        {/* Editor */}
        <View style={getGlassElevatedStyle(isDark)} className="mb-5 rounded-3xl p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => setDate((d) => addDaysISO(d, -1))} className="p-2">
              <ChevronLeft size={18} color={isDark ? "#fafaf9" : "#1c1917"} />
            </Pressable>
            <View className="items-center">
              <Text className="text-[17px] font-serif font-semibold text-foreground">{formatDayLabel(date)}</Text>
              <Text className="text-[11px] text-muted-foreground">{date}</Text>
            </View>
            <Pressable onPress={() => setDate((d) => addDaysISO(d, 1))} className="p-2">
              <ChevronRight size={18} color={isDark ? "#fafaf9" : "#1c1917"} />
            </Pressable>
          </View>

          {/* Mood */}
          <View className="flex-row flex-wrap justify-center gap-1.5">
            {MOOD_OPTIONS.map((m) => {
              const active = entry.mood === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setMood(m.id)}
                  style={{
                    backgroundColor: active ? accent : "transparent",
                    borderColor: active ? accent : isDark ? "#3f3a36" : "#e7dfd5",
                    borderWidth: 1,
                  }}
                  className="rounded-full px-3 py-1.5"
                >
                  <Text style={{ color: active ? "#ffffff" : isDark ? "#a8a29e" : "#78716c" }} className="text-[11px] font-medium">
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Prompt chips */}
          <View className="flex-row flex-wrap gap-1.5">
            {JOURNAL_PROMPTS.map((p) => (
              <Pressable
                key={p}
                onPress={() => setText(entry.text ? `${entry.text}\n\n${p}\n` : `${p}\n`)}
                className="rounded-full border border-border bg-muted px-2.5 py-1"
              >
                <Text className="text-[10px] text-muted-foreground">+ {p}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={entry.text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
            placeholder="Write freely — auto-saved as you type…"
            placeholderTextColor="#8a837b"
            style={{ minHeight: 140 }}
            className="rounded-2xl border border-border bg-background p-3.5 text-[14px] leading-5 text-foreground"
          />
        </View>

        {/* Search */}
        <View style={getGlassPanelStyle(isDark)} className="mb-4 rounded-2xl p-4 gap-3">
          <View className="flex-row items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
            <Search size={15} color="#78716c" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search past entries…"
              placeholderTextColor="#8a837b"
              className="flex-1 text-[13px] text-foreground"
            />
          </View>
          {pastEntries.length === 0 ? (
            <Text className="py-2 text-center text-[12px] text-muted-foreground">
              No matching journal entries yet.
            </Text>
          ) : (
            pastEntries.slice(0, 8).map(([iso, val]) => (
              <Pressable
                key={iso}
                onPress={() => setDate(iso)}
                className="rounded-xl border border-border bg-background p-3"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-[12px] font-semibold text-foreground">{formatShortDate(iso)}</Text>
                  {val.mood && <Text className="text-[11px] capitalize text-muted-foreground">{val.mood}</Text>}
                </View>
                <Text className="mt-1 text-[12px] text-muted-foreground" numberOfLines={2}>
                  {val.text}
                </Text>
              </Pressable>
            ))
          )}
        </View>

        {/* Sync Status */}
        <View style={getGlassPanelStyle(isDark)} className="flex-row items-center justify-between rounded-2xl p-4">
          <View className="flex-row items-center gap-2">
            {syncStatus === "synced" ? (
              <Cloud size={16} color={accent} />
            ) : syncStatus === "syncing" ? (
              <RefreshCw size={16} color={accent} />
            ) : (
              <CloudOff size={16} color="#78716c" />
            )}
            <Text className="text-[12px] font-medium text-foreground">{statusLabel}</Text>
          </View>
          <Pressable onPress={syncNow} className="rounded-xl bg-primary-soft border border-primary-border px-3 py-1.5">
            <Text className="text-[12px] font-semibold text-primary">Sync now</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
