import { View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, FolderOpen } from "lucide-react-native";
import { DRAFT_FORMATS } from "@/lib/dropletMeta";
import { AmbientHeroGlow, useGlassStyles } from "@/components/ui";

export default function DraftsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark, panel } = useGlassStyles();

  return (
    <View className="flex-1 bg-background">
      <AmbientHeroGlow height={280} />
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 16,
          borderBottomWidth: 1,
          borderBottomColor: isDark
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(28, 25, 23, 0.06)",
        }}
        className="flex-row items-center justify-between"
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="h-10 flex-row items-center gap-1 pr-2"
        >
          <ChevronLeft size={18} color="#64748b" />
          <Text className="text-[14px] font-medium text-foreground">Back</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/review?view=saved" as any)}
          style={panel}
          className="h-10 flex-row items-center gap-2 rounded-xl px-4 active:opacity-80"
        >
          <FolderOpen size={14} color={isDark ? "#d6d3d1" : "#64748b"} />
          <Text className="text-[13px] font-medium text-foreground">Saved</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 16,
        }}
      >
        <View className="mb-6">
          <Text className="text-[28px] font-serif leading-tight text-foreground">
            Prepare a draft
          </Text>
          <Text className="mt-1 text-[14px] text-muted-foreground">
            Choose a format to generate an editable draft from your entries.
          </Text>
        </View>

        <View
          style={panel}
          className="overflow-hidden rounded-3xl"
        >
          {DRAFT_FORMATS.map((f, idx) => (
            <Pressable
              key={f.type}
              onPress={() => router.push(`/review?type=${f.type}` as any)}
              className={`flex-row items-center gap-3 p-4 active:bg-muted/50 ${
                idx < DRAFT_FORMATS.length - 1 ? "border-b border-border/60" : ""
              }`}
            >
              <View className="flex-1">
                <Text className="text-[16px] font-medium text-foreground">
                  {f.label}
                </Text>
                <Text className="mt-1 text-[13px] leading-snug text-muted-foreground">
                  {f.description}
                </Text>
              </View>
              <ChevronRight size={16} color="#94a3b8" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
