import { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { CATEGORIES, type CategoryValue } from "@/lib/categories";
import Toast from "react-native-toast-message";
import { Check } from "lucide-react-native";
import { CategoryIcon } from "@/components/ui";
import { buildFallbackEntryMeta } from "@/lib/dropletMeta";
import {
  isNetworkError,
  persistQuerySnapshotNow,
  queueOfflineEntry,
} from "@/lib/offlineCache";

interface Props {
  onSaved?: () => void;
  initialText?: string;
}

export default function QuickLogForm({ onSaved, initialText = "" }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [content, setContent] = useState(initialText);
  const [category, setCategory] = useState<CategoryValue>("delivery");
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setContent(initialText);
  }, [initialText]);

  const mut = useMutation({
    mutationFn: async () => {
      const entryDate = new Date().toISOString().slice(0, 10);
      const trimmed = content.trim();
      try {
        const { error } = await supabase.from("entries").insert({
          user_id: user!.id,
          content: trimmed,
          category,
          entry_date: entryDate,
        });
        if (error) {
          if (!isNetworkError(error)) throw error;
        } else {
          return { offline: false };
        }
      } catch (e) {
        if (!isNetworkError(e)) throw e;
      }

      const queued = await queueOfflineEntry({
        user_id: user!.id,
        content: trimmed,
        category,
        entry_date: entryDate,
        meta: { ...buildFallbackEntryMeta(trimmed, category), source: "text" },
      });
      const optimistic = {
        id: queued.localId,
        user_id: queued.user_id,
        content: queued.content,
        category: queued.category,
        entry_date: queued.entry_date,
        created_at: queued.created_at,
        updated_at: queued.created_at,
      };
      qc.setQueryData<any[]>(["entries", user?.id], (prev) =>
        prev ? [optimistic, ...prev] : [optimistic]
      );
      await persistQuerySnapshotNow(qc);
      return { offline: true };
    },
    onSuccess: (res) => {
      setContent("");
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);
      if (!res?.offline) {
        qc.invalidateQueries({ queryKey: ["entries"] });
        qc.invalidateQueries({ queryKey: ["entries-today"] });
        qc.invalidateQueries({ queryKey: ["entries-recent"] });
        qc.invalidateQueries({ queryKey: ["entries-week"] });
        qc.invalidateQueries({ queryKey: ["streak"] });
      }
      Toast.show({
        type: "success",
        text1: res?.offline ? "Saved offline" : "Entry saved",
        text2: res?.offline ? "Will sync automatically when back online." : undefined,
      });
      onSaved?.();
    },
    onError: (e: any) =>
      Toast.show({ type: "error", text1: e.message ?? "Failed to save" }),
  });

  return (
    <View className="gap-4">
      <View>
        <Text className="mb-2 text-[13px] font-medium text-foreground">
          What did you accomplish?
        </Text>
        <TextInput
          className="min-h-[140px] rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] leading-relaxed text-foreground"
          value={content}
          onChangeText={setContent}
          placeholder="Write a quick note about a win, milestone, or lesson..."
          placeholderTextColor="#8a837b"
          multiline
          maxLength={1000}
          textAlignVertical="top"
        />
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className="mt-1.5 text-right text-[12px] text-muted-foreground"
        >
          {content.length}/1000
        </Text>
      </View>

      <View>
        <Text className="mb-2 text-[13px] font-medium text-foreground">
          Category
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const selected = category === c.value;
            return (
              <Pressable
                key={c.value}
                onPress={() => setCategory(c.value)}
                className={`flex-row items-center gap-1.5 rounded-xl border px-3 py-2 active:opacity-80 ${
                  selected
                    ? "border-primary bg-primary"
                    : "border-border bg-card"
                }`}
              >
                <CategoryIcon
                  category={c.value}
                  size={14}
                  color={selected ? "#ffffff" : "#6b655e"}
                />
                <Text
                  className={`text-[13px] font-medium ${
                    selected ? "text-white" : "text-foreground"
                  }`}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={() => {
          if (content.trim()) mut.mutate();
        }}
        disabled={!content.trim() || mut.isPending}
        className="mt-2 h-12 items-center justify-center rounded-xl bg-primary active:opacity-85 disabled:opacity-45"
      >
        {justSaved ? (
          <View className="flex-row items-center gap-2">
            <Check size={16} color="#ffffff" />
            <Text className="text-[15px] font-semibold text-white">Saved</Text>
          </View>
        ) : mut.isPending ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-[15px] font-semibold text-white">Save entry</Text>
        )}
      </Pressable>
    </View>
  );
}
