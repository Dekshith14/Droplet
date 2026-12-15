import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, FolderOpen } from "lucide-react-native";
import { DRAFT_FORMATS } from "@/lib/dropletMeta";
import { CARD_SHADOW } from "@/components/ui";

export default function DraftsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
        <Pressable
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="flex-row items-center gap-1 py-1 pr-2"
        >
          <ChevronLeft size={18} color="#64748b" />
          <Text className="text-[14px] font-medium text-foreground">Back</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/review?view=saved" as any)}
          className="flex-row items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 active:bg-muted"
        >
          <FolderOpen size={14} color="#64748b" />
          <Text className="text-[13px] font-medium text-foreground">Saved</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="mb-5">
          <Text className="text-[26px] font-serif text-foreground">
            Prepare a draft
          </Text>
          <Text className="mt-1 text-[13px] text-muted-foreground">
            Choose a format to generate an editable draft from your entries.
          </Text>
        </View>

        {/* Quiet grouped format list — zero repeated colored icon tiles */}
        <View
          style={CARD_SHADOW}
          className="overflow-hidden rounded-2xl border border-border bg-card"
        >
          {DRAFT_FORMATS.map((f, idx) => (
            <Pressable
              key={f.type}
              onPress={() => router.push(`/review?type=${f.type}` as any)}
              className={`flex-row items-center gap-3 px-4 py-4 active:bg-muted/50 ${
                idx < DRAFT_FORMATS.length - 1 ? "border-b border-border/70" : ""
              }`}
            >
              <View className="flex-1">
                <Text className="text-[15px] font-medium text-foreground">
                  {f.label}
                </Text>
                <Text className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
                  {f.description}
                </Text>
              </View>
              <ChevronRight size={16} color="#94a3b8" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
