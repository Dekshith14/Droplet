import { useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { AmbientHeroGlow, getGlassPanelStyle, useTabScrollPadding } from "@/components/ui";
import { WorkspaceTopBar } from "@/components/WorkspaceTopBar";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import {
  addDaysISO,
  formatDayLabel,
  formatTimeMinutes,
  getBacklogItems,
  getItemsForDate,
  isItemDoneOn,
  isItemScheduledOn,
  parseISODate,
  todayISO,
  toggleItemDoneOn,
  uid,
} from "@/lib/personalPlanner";

export default function PersonalPlanScreen() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = useTabScrollPadding();
  const { state, update } = usePersonalPlanner();

  const today = todayISO();
  const [mode, setMode] = useState<"week" | "month" | "later">("week");
  const [selectedDate, setSelectedDate] = useState(today);
  const [monthCursor, setMonthCursor] = useState(() => {
    const dt = parseISODate(today);
    return { year: dt.getFullYear(), month: dt.getMonth() };
  });
  const [title, setTitle] = useState("");
  const [isLater, setIsLater] = useState(false);

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysISO(today, i)), [today]);
  const backlog = useMemo(() => getBacklogItems(state.items), [state.items]);

  const monthCells = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const cells: (string | null)[] = Array(startDow).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    }
    return cells;
  }, [monthCursor]);

  const accent = isDark ? "#f97316" : "#ea580c";

  function addTask() {
    if (!title.trim()) return;
    update((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: uid(),
          title: title.trim(),
          date: isLater ? null : selectedDate,
          time: null,
          dur: null,
          done: false,
        },
      ],
    }));
    setTitle("");
    Toast.show({ type: "success", text1: isLater ? "Added to Later" : "Task scheduled" });
  }

  const monthLabel = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={260} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <WorkspaceTopBar activeMode="personal" />
        <Text className="text-[28px] font-serif font-bold text-foreground mb-4">Schedule & Plan</Text>

        {/* Sub-tabs */}
        <View className="mb-4 flex-row rounded-2xl border border-border bg-muted p-1">
          {(["week", "month", "later"] as const).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={active ? { backgroundColor: isDark ? "#1c1917" : "#ffffff" } : undefined}
                className="flex-1 items-center rounded-xl py-2"
              >
                <Text className={`text-[12px] capitalize ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                  {m}
                  {m === "later" && backlog.length > 0 ? ` (${backlog.length})` : ""}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Quick add */}
        <View style={getGlassPanelStyle(isDark)} className="mb-5 rounded-2xl p-3.5">
          <View className="flex-row gap-2">
            <TextInput
              value={title}
              onChangeText={setTitle}
              onSubmitEditing={addTask}
              placeholder={isLater ? "Add backlog idea…" : `Add for ${formatDayLabel(selectedDate)}…`}
              placeholderTextColor="#8a837b"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-[13px] text-foreground"
            />
            <Pressable
              onPress={addTask}
              className="h-10 w-10 items-center justify-center rounded-xl bg-primary"
            >
              <Plus size={18} color="#ffffff" />
            </Pressable>
          </View>
          <Pressable
            onPress={() => setIsLater((v) => !v)}
            className="mt-2.5 flex-row items-center gap-2 self-start"
          >
            <View
              style={{
                backgroundColor: isLater ? accent : "transparent",
                borderColor: isLater ? accent : "#a8a29e",
                borderWidth: 1.5,
              }}
              className="h-4 w-4 items-center justify-center rounded"
            >
              {isLater && <Check size={11} color="#ffffff" />}
            </View>
            <Text className="text-[12px] text-muted-foreground">Save to Later backlog</Text>
          </Pressable>
        </View>

        {/* Week */}
        {mode === "week" && (
          <View className="gap-3">
            {weekDays.map((iso) => {
              const list = getItemsForDate(state.items, iso);
              return (
                <View key={iso} style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-[16px] font-serif font-semibold text-foreground">
                      {formatDayLabel(iso)}
                    </Text>
                    <Text className="text-[11px] text-muted-foreground">{list.length} tasks</Text>
                  </View>
                  {list.length === 0 ? (
                    <Text className="text-[12px] text-muted-foreground">No tasks scheduled</Text>
                  ) : (
                    list.map((it) => {
                      const done = isItemDoneOn(it, iso);
                      return (
                        <Pressable
                          key={it.id}
                          onPress={() =>
                            update((prev) => ({
                              ...prev,
                              items: prev.items.map((x) =>
                                x.id === it.id ? toggleItemDoneOn(x, iso) : x
                              ),
                            }))
                          }
                          className="mt-1.5 flex-row items-center gap-2.5"
                        >
                          <View
                            style={{
                              backgroundColor: done ? accent : "transparent",
                              borderColor: done ? accent : "#a8a29e",
                              borderWidth: 1.5,
                            }}
                            className="h-4 w-4 items-center justify-center rounded"
                          >
                            {done && <Check size={10} color="#ffffff" />}
                          </View>
                          <Text className={`flex-1 text-[13px] ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {it.title}
                          </Text>
                          {it.time !== null && (
                            <Text className="text-[11px] text-muted-foreground">{formatTimeMinutes(it.time)}</Text>
                          )}
                        </Pressable>
                      );
                    })
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Month */}
        {mode === "month" && (
          <View className="gap-4">
            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
              <View className="mb-3 flex-row items-center justify-between">
                <Pressable
                  onPress={() =>
                    setMonthCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))
                  }
                  className="p-2"
                >
                  <ChevronLeft size={18} color={isDark ? "#fafaf9" : "#1c1917"} />
                </Pressable>
                <Text className="text-[16px] font-serif font-semibold text-foreground">{monthLabel}</Text>
                <Pressable
                  onPress={() =>
                    setMonthCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))
                  }
                  className="p-2"
                >
                  <ChevronRight size={18} color={isDark ? "#fafaf9" : "#1c1917"} />
                </Pressable>
              </View>
              <View className="flex-row flex-wrap">
                {monthCells.map((iso, idx) => {
                  if (!iso) return <View key={`e-${idx}`} style={{ width: "14.28%", height: 42 }} />;
                  const count = state.items.filter((it) => isItemScheduledOn(it, iso)).length;
                  const active = iso === selectedDate;
                  return (
                    <Pressable
                      key={iso}
                      onPress={() => setSelectedDate(iso)}
                      style={{
                        width: "14.28%",
                        height: 42,
                        backgroundColor: active ? accent : "transparent",
                        borderRadius: 10,
                      }}
                      className="items-center justify-center"
                    >
                      <Text
                        style={{ color: active ? "#ffffff" : isDark ? "#fafaf9" : "#1c1917" }}
                        className="text-[12px] font-medium"
                      >
                        {Number(iso.slice(8))}
                      </Text>
                      <View
                        style={{ backgroundColor: count > 0 ? (active ? "#ffffff" : accent) : "transparent" }}
                        className="mt-0.5 h-1 w-1 rounded-full"
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-4">
              <Text className="mb-2 text-[15px] font-serif font-semibold text-foreground">
                {formatDayLabel(selectedDate)}
              </Text>
              {getItemsForDate(state.items, selectedDate).length === 0 ? (
                <Text className="text-[12px] text-muted-foreground">Nothing scheduled.</Text>
              ) : (
                getItemsForDate(state.items, selectedDate).map((it) => (
                  <Text key={it.id} className="mt-1 text-[13px] text-foreground">
                    • {it.title} {it.time !== null ? `(${formatTimeMinutes(it.time)})` : ""}
                  </Text>
                ))
              )}
            </View>
          </View>
        )}

        {/* Later */}
        {mode === "later" && (
          <View className="gap-2.5">
            {backlog.length === 0 ? (
              <View style={getGlassPanelStyle(isDark)} className="rounded-2xl p-6 items-center">
                <Text className="text-[13px] text-muted-foreground">Backlog is clear</Text>
              </View>
            ) : (
              backlog.map((it) => (
                <View key={it.id} style={getGlassPanelStyle(isDark)} className="flex-row items-center justify-between rounded-2xl p-3.5">
                  <Text className="flex-1 text-[14px] font-medium text-foreground pr-2" numberOfLines={1}>
                    {it.title}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() =>
                        update((prev) => ({
                          ...prev,
                          items: prev.items.map((x) => (x.id === it.id ? { ...x, date: today } : x)),
                        }))
                      }
                      className="rounded-lg bg-primary-soft border border-primary-border px-2.5 py-1"
                    >
                      <Text className="text-[11px] font-semibold text-primary">Today</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        update((prev) => ({
                          ...prev,
                          items: prev.items.filter((x) => x.id !== it.id),
                        }))
                      }
                      className="p-1.5"
                    >
                      <Trash2 size={15} color="#78716c" />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
