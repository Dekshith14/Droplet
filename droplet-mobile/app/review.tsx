import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Share,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { format, subDays } from "date-fns";
import {
  ChevronLeft,
  Copy,
  Share2,
  Plus,
  Sparkles,
  Trash2,
  Mail,
  MessageSquare,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  DRAFT_FORMATS,
  type DraftDoc,
  type DraftType,
  buildFallbackDraft,
  deleteDraftDoc,
  draftToMarkdown,
  loadSavedDrafts,
  saveDraftDoc,
} from "@/lib/dropletMeta";
import { draftToSlack, draftToEmail } from "@/lib/exportFormatters";
import { AmbientHeroGlow, useGlassStyles } from "@/components/ui";

export default function ReviewScreen() {
  const { type, view } = useLocalSearchParams<{ type?: string; view?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { isDark, panel, elevated } = useGlassStyles();

  const draftType = ((type as DraftType) || "one_on_one");
  const formatMeta =
    DRAFT_FORMATS.find((f) => f.type === draftType) ?? DRAFT_FORMATS[0];

  const [savedDrafts, setSavedDrafts] = useState<DraftDoc[]>([]);
  const [days, setDays] = useState(formatMeta.presets[0].days);
  const [customPrompt, setCustomPrompt] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [generating, setGenerating] = useState(false);
  const [doc, setDoc] = useState<DraftDoc | null>(null);

  useEffect(() => {
    loadSavedDrafts().then(setSavedDrafts);
  }, []);

  useEffect(() => {
    if (!doc) return;
    saveDraftDoc(doc);
  }, [doc]);

  async function generate() {
    if (!user) return;
    setGenerating(true);
    const start = format(subDays(new Date(), days), "yyyy-MM-dd");
    const end = format(new Date(), "yyyy-MM-dd");
    try {
      const { data: entries } = await supabase
        .from("entries")
        .select("content, entry_date")
        .eq("user_id", user.id)
        .gte("entry_date", start)
        .lte("entry_date", end)
        .order("entry_date", { ascending: false });

      const { data, error } = await supabase.functions.invoke("generate-review", {
        body: {
          mode: "draft",
          draft_type: draftType,
          start_date: start,
          end_date: end,
          custom_prompt: customPrompt || undefined,
        },
      });

      let next: DraftDoc;
      if (error || !(data as any)?.review?.generated_text) {
        next = buildFallbackDraft(draftType, start, end, entries ?? [], customPrompt);
      } else {
        const parsed = JSON.parse((data as any).review.generated_text);
        next = parsed?.sections?.length
          ? parsed
          : buildFallbackDraft(draftType, start, end, entries ?? [], customPrompt);
      }
      const saved = await saveDraftDoc(next);
      setDoc(saved);
      setSavedDrafts(await loadSavedDrafts());
      Toast.show({ type: "success", text1: "Draft ready" });
    } catch {
      const saved = await saveDraftDoc(
        buildFallbackDraft(draftType, start, end, [], customPrompt)
      );
      setDoc(saved);
      setSavedDrafts(await loadSavedDrafts());
    } finally {
      setGenerating(false);
    }
  }

  function addSection() {
    if (!doc || !newSectionTitle.trim()) return;
    setDoc({
      ...doc,
      sections: [
        ...doc.sections,
        { id: `sec-${Date.now()}`, title: newSectionTitle.trim(), content: "" },
      ],
    });
    setNewSectionTitle("");
  }

  if (view === "saved" && !doc) {
    return (
      <View className="flex-1 bg-background">
        <AmbientHeroGlow height={260} />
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
            className="h-10 flex-row items-center gap-1 pr-2"
          >
            <ChevronLeft size={18} color={isDark ? "#d6d3d1" : "#334155"} />
            <Text className="text-[14px] font-medium text-foreground">Back</Text>
          </Pressable>
          <Text className="text-[18px] font-serif text-foreground">
            Saved drafts
          </Text>
          <View className="w-12" />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: Math.max(insets.bottom, 16) + 24 }}>
          {savedDrafts.length === 0 ? (
            <Text className="py-12 text-center text-[14px] text-muted-foreground">
              No saved drafts yet.
            </Text>
          ) : (
            savedDrafts.map((d) => (
              <View
                key={d.id}
                style={panel}
                className="flex-row items-center justify-between rounded-2xl p-4"
              >
                <Pressable onPress={() => setDoc(d)} className="flex-1 pr-2">
                  <Text className="text-[15px] font-semibold text-foreground">
                    {d.title}
                  </Text>
                  <Text className="mt-0.5 text-[12px] text-muted-foreground">
                    {d.date_range.start} – {d.date_range.end}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    if (d.id) await deleteDraftDoc(d.id);
                    setSavedDrafts(await loadSavedDrafts());
                  }}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted/60"
                >
                  <Trash2 size={15} color="#dc2626" />
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={260} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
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
            className="h-10 flex-row items-center gap-1 pr-2"
          >
            <ChevronLeft size={18} color={isDark ? "#d6d3d1" : "#334155"} />
            <Text className="text-[14px] font-medium text-foreground">Back</Text>
          </Pressable>
          {doc && (
            <View className="flex-row gap-2">
              <Pressable
                onPress={async () => {
                  await Clipboard.setStringAsync(draftToMarkdown(doc));
                  Toast.show({ type: "success", text1: "Copied draft" });
                }}
                style={panel}
                className="h-10 w-10 items-center justify-center rounded-xl"
              >
                <Copy size={15} color={isDark ? "#d6d3d1" : "#334155"} />
              </Pressable>
              <Pressable
                onPress={() => Share.share({ message: draftToMarkdown(doc) })}
                style={panel}
                className="h-10 w-10 items-center justify-center rounded-xl"
              >
                <Share2 size={15} color={isDark ? "#d6d3d1" : "#334155"} />
              </Pressable>
              <Pressable
                onPress={async () => {
                  await Clipboard.setStringAsync(draftToSlack(doc));
                  Toast.show({ type: "success", text1: "Copied for Slack" });
                }}
                style={panel}
                className="h-10 w-10 items-center justify-center rounded-xl"
              >
                <MessageSquare size={15} color="#ea580c" />
              </Pressable>
              <Pressable
                onPress={async () => {
                  const { subject, body } = draftToEmail(doc);
                  await Clipboard.setStringAsync(`Subject: ${subject}\n\n${body}`);
                  Linking.openURL(
                    `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
                  ).catch(() => {});
                  Toast.show({ type: "success", text1: "Email snippet ready" });
                }}
                style={panel}
                className="h-10 w-10 items-center justify-center rounded-xl"
              >
                <Mail size={15} color="#ea580c" />
              </Pressable>
            </View>
          )}
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            gap: 16,
            paddingBottom: Math.max(insets.bottom, 16) + 32,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {!doc ? (
            <View
              style={elevated}
              className="gap-4 rounded-3xl p-6"
            >
              <View>
                <Text className="text-[22px] font-serif text-foreground">
                  {formatMeta.label}
                </Text>
                <Text className="mt-1 text-[13px] text-muted-foreground">
                  {formatMeta.description}
                </Text>
              </View>

              <View>
                <Text className="mb-2 text-[12px] font-medium text-muted-foreground">
                  Timeframe
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {formatMeta.presets.map((p) => (
                    <Pressable
                      key={p.label}
                      onPress={() => setDays(p.days)}
                      className={`rounded-xl border px-3.5 py-2 ${
                        days === p.days
                          ? "border-primary bg-primary"
                          : "border-border bg-muted/60"
                      }`}
                    >
                      <Text
                        className={`text-[13px] font-medium ${
                          days === p.days ? "text-white" : "text-foreground"
                        }`}
                      >
                        Last {p.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {draftType === "custom" && (
                <View>
                  <Text className="mb-1.5 text-[12px] font-medium text-muted-foreground">
                    Your questions
                  </Text>
                  <TextInput
                    className="min-h-[100px] rounded-xl border border-border bg-background p-3.5 text-[14px] text-foreground"
                    value={customPrompt}
                    onChangeText={setCustomPrompt}
                    placeholder="What should Droplet extract from your entries?"
                    placeholderTextColor="#64748b"
                    multiline
                    textAlignVertical="top"
                  />
                </View>
              )}

              <Pressable
                onPress={generate}
                disabled={generating}
                className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
              >
                {generating ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Sparkles size={15} color="#ffffff" />
                    <Text className="text-[15px] font-semibold text-white">
                      Generate draft
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : (
            <>
              <View>
                <Text className="text-[22px] font-serif text-foreground">
                  {doc.title}
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  Changes save automatically on this device.
                </Text>
              </View>

              {doc.sections.map((s) => (
                <View
                  key={s.id}
                  style={panel}
                  className="rounded-3xl p-4"
                >
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-[16px] font-serif text-foreground">
                      {s.title}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setDoc({
                          ...doc,
                          sections: doc.sections.filter((x) => x.id !== s.id),
                        })
                      }
                    >
                      <Trash2 size={15} color="#dc2626" />
                    </Pressable>
                  </View>
                  <TextInput
                    className="min-h-[100px] rounded-xl border border-border bg-background p-3 text-[14px] leading-relaxed text-foreground"
                    value={s.content}
                    onChangeText={(txt) =>
                      setDoc({
                        ...doc,
                        sections: doc.sections.map((x) =>
                          x.id === s.id ? { ...x, content: txt } : x
                        ),
                      })
                    }
                    multiline
                    textAlignVertical="top"
                  />
                </View>
              ))}

              <View className="flex-row gap-2">
                <TextInput
                  className="h-11 flex-1 rounded-xl border border-border bg-card px-3.5 text-[14px] text-foreground"
                  value={newSectionTitle}
                  onChangeText={setNewSectionTitle}
                  placeholder="New section title..."
                  placeholderTextColor="#64748b"
                />
                <Pressable
                  onPress={addSection}
                  disabled={!newSectionTitle.trim()}
                  className="h-11 flex-row items-center gap-1 rounded-xl bg-primary px-4 disabled:opacity-40"
                >
                  <Plus size={15} color="#ffffff" />
                  <Text className="text-[13px] font-semibold text-white">Add</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
