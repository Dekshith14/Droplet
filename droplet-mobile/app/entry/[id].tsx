import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  ChevronLeft,
  Calendar,
  Pencil,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Plus,
  X,
  Sparkles,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import { CATEGORIES, type CategoryValue } from "@/lib/categories";
import {
  AmbientHeroGlow,
  CategoryBadge,
  CategoryIcon,
  useGlassStyles,
} from "@/components/ui";
import {
  type EntryMeta,
  buildFallbackEntryMeta,
  loadEntryMeta,
  saveEntryMeta,
} from "@/lib/dropletMeta";

export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { isDark, panel, elevated } = useGlassStyles();

  const cachedList = qc.getQueryData<any[]>(["entries", user?.id]);
  const cachedHit = cachedList?.find((e) => e.id === id) ?? null;

  const { data: entry, isLoading } = useQuery({
    queryKey: ["entry", id],
    initialData: cachedHit ?? undefined,
    queryFn: async () => {
      if (typeof id === "string" && id.startsWith("offline-")) {
        return cachedHit;
      }
      try {
        const { data, error } = await supabase
          .from("entries")
          .select("*")
          .eq("id", id!)
          .maybeSingle();
        if (error) {
          if (cachedHit) return cachedHit;
          throw error;
        }
        return data ?? cachedHit;
      } catch (e) {
        if (cachedHit) return cachedHit;
        throw e;
      }
    },
    enabled: !!user && !!id,
  });

  const [meta, setMeta] = useState<EntryMeta>({});
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftCategory, setDraftCategory] = useState<CategoryValue>("other");
  const [newChallenge, setNewChallenge] = useState("");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [parsing, setParsing] = useState(false);

  useEffect(() => {
    if (!entry) return;
    loadEntryMeta(entry.id).then((saved) => {
      if (saved.summary?.length || saved.impact) {
        setMeta(saved);
      } else {
        const fb = buildFallbackEntryMeta(entry.content, entry.category);
        setMeta(fb);
        saveEntryMeta(entry.id, fb);
      }
    });
    setDraftCategory((entry.category as CategoryValue) ?? "other");
  }, [entry]);

  const updateEntry = useMutation({
    mutationFn: async (patch: {
      content?: string;
      category?: CategoryValue;
      entry_date?: string;
    }) => {
      const { error } = await supabase
        .from("entries")
        .update(patch)
        .eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entry", id] });
      qc.invalidateQueries({ queryKey: ["entries"] });
      setEditingSection(null);
      setDatePickerOpen(false);
      Toast.show({ type: "success", text1: "Entry updated" });
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed to update" }),
  });

  const delEntry = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("entries").delete().eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entries"] });
      Toast.show({ type: "success", text1: "Entry deleted" });
      router.back();
    },
  });

  async function patchMeta(patch: Partial<EntryMeta>) {
    const next = { ...meta, ...patch };
    setMeta(next);
    if (id) await saveEntryMeta(id, next);
  }

  async function reparseWithAI() {
    if (!entry) return;
    setParsing(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: { mode: "parse_entry", content: entry.content },
      });
      if (error || !data?.parsed) {
        await patchMeta(buildFallbackEntryMeta(entry.content, entry.category));
        Toast.show({ type: "success", text1: "Entry structured" });
      } else {
        await patchMeta(data.parsed);
        Toast.show({ type: "success", text1: "Entry analysed" });
      }
    } catch {
      await patchMeta(buildFallbackEntryMeta(entry.content, entry.category));
    } finally {
      setParsing(false);
    }
  }

  function addChallenge(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const list = meta.challenges ?? [];
    if (list.includes(clean)) return;
    patchMeta({ challenges: [...list, clean] });
    setNewChallenge("");
  }

  function removeChallenge(idx: number) {
    const list = [...(meta.challenges ?? [])];
    list.splice(idx, 1);
    patchMeta({ challenges: list });
  }

  const recentDates = Array.from({ length: 7 }, (_, i) =>
    format(subDays(new Date(), i), "yyyy-MM-dd")
  );

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AmbientHeroGlow height={260} />
        <ActivityIndicator color="#ea580c" />
      </View>
    );
  }

  if (!entry) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AmbientHeroGlow height={260} />
        <Text className="text-[15px] text-muted-foreground">Entry not found.</Text>
        <Pressable onPress={() => router.back()} className="mt-4 rounded-xl bg-primary px-4 py-2.5">
          <Text className="font-semibold text-white">Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={280} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Header */}
        <View
          style={{
            paddingTop: insets.top + 8,
            paddingHorizontal: 16,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(28,25,23,0.06)",
          }}
          className="flex-row items-center justify-between"
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="h-10 flex-row items-center gap-1 pr-2"
          >
            <ChevronLeft size={18} color={isDark ? "#d6d3d1" : "#334155"} />
            <Text className="text-[14px] font-medium text-foreground">Back</Text>
          </Pressable>
          <Pressable
            onPress={() => setDatePickerOpen((v) => !v)}
            style={panel}
            className="h-10 flex-row items-center gap-2 rounded-xl px-4"
          >
            <Calendar size={14} color="#ea580c" />
            <Text className="text-[13px] font-medium text-foreground">
              {format(parseISO(entry.entry_date), "EEE, MMM d")}
            </Text>
          </Pressable>
        </View>

        {datePickerOpen && (
          <View className="border-b border-border/60 bg-card/85 px-4 py-3">
            <Text className="mb-2 text-[12px] font-medium text-muted-foreground">
              Change entry date
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {recentDates.map((d) => {
                const active = d === entry.entry_date;
                return (
                  <Pressable
                    key={d}
                    onPress={() => updateEntry.mutate({ entry_date: d })}
                    className={`rounded-xl border px-3 py-2 ${
                      active ? "border-primary bg-primary" : "border-border bg-muted/60"
                    }`}
                  >
                    <Text className={`text-[12px] font-medium ${active ? "text-white" : "text-foreground"}`}>
                      {format(parseISO(d), "EEE, MMM d")}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            gap: 16,
            paddingBottom: Math.max(insets.bottom, 16) + 32,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Transcript */}
          <View style={elevated} className="rounded-3xl p-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-[17px] font-serif text-foreground">Transcript</Text>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={reparseWithAI}
                  disabled={parsing}
                  className="flex-row items-center gap-1 rounded-lg border border-primary-border bg-primary-soft px-2.5 py-1.5"
                >
                  <Sparkles size={12} color="#ea580c" />
                  <Text className="text-[12px] font-medium text-primary">
                    {parsing ? "…" : "Analyse"}
                  </Text>
                </Pressable>
                {editingSection === null && (
                  <Pressable
                    onPress={() => {
                      setDraftText(entry.content);
                      setDraftCategory(entry.category as CategoryValue);
                      setEditingSection("transcript");
                    }}
                    className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5"
                  >
                    <Pencil size={12} color="#334155" />
                    <Text className="text-[12px] font-medium text-foreground">Edit</Text>
                  </Pressable>
                )}
              </View>
            </View>
            {editingSection === "transcript" ? (
              <View className="gap-3">
                <TextInput
                  className="min-h-[110px] rounded-xl border border-border bg-background p-3.5 text-[14px] leading-relaxed text-foreground"
                  value={draftText}
                  onChangeText={setDraftText}
                  multiline
                  textAlignVertical="top"
                />
                <View className="flex-row flex-wrap gap-2">
                  {CATEGORIES.map((c) => {
                    const selected = draftCategory === c.value;
                    return (
                      <Pressable
                        key={c.value}
                        onPress={() => setDraftCategory(c.value)}
                        className={`flex-row items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                          selected ? "border-primary bg-primary" : "border-border bg-muted/60"
                        }`}
                      >
                        <CategoryIcon category={c.value} size={12} color={selected ? "#ffffff" : "#64748b"} />
                        <Text className={`text-[12px] font-medium ${selected ? "text-white" : "text-secondary"}`}>
                          {c.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View className="flex-row justify-end gap-2">
                  <Pressable onPress={() => setEditingSection(null)} className="h-9 justify-center rounded-lg border border-border px-3.5">
                    <Text className="text-[13px] font-medium text-muted-foreground">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => updateEntry.mutate({ content: draftText.trim(), category: draftCategory })}
                    className="h-9 justify-center rounded-lg bg-primary px-4"
                  >
                    <Text className="text-[13px] font-semibold text-white">Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View className="gap-3">
                <Text className="text-[15px] leading-relaxed text-foreground">{entry.content}</Text>
                <View className="flex-row">
                  <CategoryBadge category={entry.category} tone="accent" />
                </View>
              </View>
            )}
          </View>

          {/* What I did */}
          <View style={panel} className="rounded-3xl p-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-[17px] font-serif text-foreground">What I did</Text>
              {editingSection === null && (
                <Pressable
                  onPress={() => {
                    setDraftText((meta.summary ?? []).join("\n"));
                    setEditingSection("summary");
                  }}
                  className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5"
                >
                  <Pencil size={12} color="#334155" />
                  <Text className="text-[12px] font-medium text-foreground">Edit</Text>
                </Pressable>
              )}
            </View>
            {editingSection === "summary" ? (
              <View className="gap-3">
                <TextInput
                  className="min-h-[100px] rounded-xl border border-border bg-background p-3.5 text-[14px] text-foreground"
                  value={draftText}
                  onChangeText={setDraftText}
                  multiline
                  placeholder="One bullet per line"
                  textAlignVertical="top"
                />
                <View className="flex-row justify-end gap-2">
                  <Pressable onPress={() => setEditingSection(null)} className="h-9 justify-center rounded-lg border border-border px-3.5">
                    <Text className="text-[13px] font-medium text-muted-foreground">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      patchMeta({ summary: draftText.split("\n").map((s) => s.trim()).filter(Boolean) });
                      setEditingSection(null);
                    }}
                    className="h-9 justify-center rounded-lg bg-primary px-4"
                  >
                    <Text className="text-[13px] font-semibold text-white">Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View className="gap-2">
                {(meta.summary ?? [entry.content]).map((line, i) => (
                  <View key={i} className="flex-row gap-2.5">
                    <View className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <Text className="flex-1 text-[14px] leading-snug text-foreground">{line}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Impact */}
          <View style={panel} className="rounded-3xl p-6">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-[17px] font-serif text-foreground">Impact</Text>
              {editingSection === null && (
                <Pressable
                  onPress={() => {
                    setDraftText(meta.impact ?? "");
                    setEditingSection("impact");
                  }}
                  className="flex-row items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5"
                >
                  <Pencil size={12} color="#334155" />
                  <Text className="text-[12px] font-medium text-foreground">Edit</Text>
                </Pressable>
              )}
            </View>
            {editingSection === "impact" ? (
              <View className="gap-3">
                <TextInput
                  className="min-h-[90px] rounded-xl border border-border bg-background p-3.5 text-[14px] text-foreground"
                  value={draftText}
                  onChangeText={setDraftText}
                  multiline
                  textAlignVertical="top"
                />
                <View className="flex-row justify-end gap-2">
                  <Pressable onPress={() => setEditingSection(null)} className="h-9 justify-center rounded-lg border border-border px-3.5">
                    <Text className="text-[13px] font-medium text-muted-foreground">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      patchMeta({ impact: draftText.trim() });
                      setEditingSection(null);
                    }}
                    className="h-9 justify-center rounded-lg bg-primary px-4"
                  >
                    <Text className="text-[13px] font-semibold text-white">Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Text className="text-[14px] leading-relaxed text-muted-foreground">{meta.impact}</Text>
            )}
          </View>

          {/* Behaviours Detected */}
          <View style={panel} className="rounded-3xl p-6">
            <Text className="mb-3 text-[17px] font-serif text-foreground">
              Behaviours detected
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {(meta.behaviours_detected ?? []).map((b) => (
                <View
                  key={b.name}
                  className="flex-row items-center gap-1.5 rounded-xl border border-primary-border bg-primary-soft px-3 py-1.5"
                >
                  <Text className="text-[12px] font-semibold text-primary">{b.name}</Text>
                  <Text style={{ fontVariant: ["tabular-nums"] }} className="text-[11px] font-medium text-primary/70">
                    {b.confidence}%
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Anything tough? */}
          <View style={panel} className="rounded-3xl p-6">
            <Text className="text-[17px] font-serif text-foreground">Anything tough?</Text>
            <Text className="mt-1 text-[12px] text-muted-foreground">
              Optional — capture blockers, friction, or things that didn't go well.
            </Text>
            {(meta.suggested_challenges?.length ?? 0) > 0 && (
              <View className="mt-3 flex-row flex-wrap gap-2">
                {meta.suggested_challenges!.map((sc) => (
                  <Pressable
                    key={sc}
                    onPress={() => addChallenge(sc)}
                    className="flex-row items-center gap-1 rounded-xl border border-dashed border-border-strong bg-muted/50 px-3 py-1.5"
                  >
                    <Plus size={12} color="#334155" />
                    <Text className="text-[12px] text-foreground">{sc}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {(meta.challenges?.length ?? 0) > 0 && (
              <View className="mt-3 gap-2">
                {meta.challenges!.map((c, idx) => (
                  <View key={idx} className="flex-row items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2.5">
                    <Text className="flex-1 text-[13px] text-foreground">{c}</Text>
                    <Pressable onPress={() => removeChallenge(idx)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <X size={15} color="#64748b" />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
            <View className="mt-3 flex-row gap-2">
              <TextInput
                className="h-11 flex-1 rounded-xl border border-border bg-background px-3.5 text-[14px] text-foreground"
                value={newChallenge}
                onChangeText={setNewChallenge}
                placeholder="Add a challenge or blocker..."
                placeholderTextColor="#64748b"
              />
              <Pressable
                onPress={() => addChallenge(newChallenge)}
                disabled={!newChallenge.trim()}
                className="h-11 items-center justify-center rounded-xl border border-border bg-muted px-4 disabled:opacity-45"
              >
                <Text className="text-[13px] font-semibold text-foreground">Add</Text>
              </Pressable>
            </View>
          </View>

          {/* Next Steps */}
          <View style={panel} className="rounded-3xl border border-primary-border bg-primary-soft/85 p-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-[17px] font-serif text-foreground">Next steps</Text>
              {editingSection === null && (
                <Pressable
                  onPress={() => {
                    setDraftText((meta.next_steps ?? []).join("\n"));
                    setEditingSection("next_steps");
                  }}
                >
                  <Pencil size={14} color="#ea580c" />
                </Pressable>
              )}
            </View>
            {editingSection === "next_steps" ? (
              <View className="gap-3">
                <TextInput
                  className="min-h-[90px] rounded-xl border border-border bg-card p-3.5 text-[14px] text-foreground"
                  value={draftText}
                  onChangeText={setDraftText}
                  multiline
                  textAlignVertical="top"
                />
                <View className="flex-row justify-end gap-2">
                  <Pressable onPress={() => setEditingSection(null)} className="h-9 justify-center rounded-lg border border-border bg-card px-3.5">
                    <Text className="text-[13px] font-medium text-foreground">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      patchMeta({ next_steps: draftText.split("\n").map((s) => s.trim()).filter(Boolean) });
                      setEditingSection(null);
                    }}
                    className="h-9 justify-center rounded-lg bg-primary px-4"
                  >
                    <Text className="text-[13px] font-semibold text-white">Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View className="gap-2.5">
                {(meta.next_steps ?? []).map((item, i) => (
                  <View key={i} className="flex-row items-start gap-2.5">
                    <ArrowRight size={14} color="#ea580c" style={{ marginTop: 2 }} />
                    <Text className="flex-1 text-[13px] leading-snug text-foreground">{item}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Bottom Confirm + Delete */}
          <View className="flex-row gap-2.5 pt-2">
            <Pressable
              onPress={() => {
                Alert.alert("Delete entry", "This entry will be permanently removed.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => delEntry.mutate() },
                ]);
              }}
              className="h-12 flex-row items-center justify-center gap-2 rounded-xl border border-destructive-border bg-destructive-soft px-4"
            >
              <Trash2 size={15} color="#dc2626" />
              <Text className="text-[14px] font-medium text-destructive">Delete</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                patchMeta({ confirmed: true });
                Toast.show({ type: "success", text1: "Entry confirmed" });
              }}
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
            >
              <CheckCircle2 size={16} color="#ffffff" />
              <Text className="text-[14px] font-semibold text-white">
                {meta.confirmed ? "Confirmed" : "Confirm entry"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
