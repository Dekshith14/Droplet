import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Briefcase, LayoutGrid, Moon, Sparkles, Sun } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { getGlassPanelStyle } from "@/components/ui";
import { setChosenWorkspace } from "@/lib/workspace";

interface Props {
  activeMode: "personal" | "professional";
}

export function WorkspaceTopBar({ activeMode }: Props) {
  const router = useRouter();
  const { isDark, toggle } = useTheme();
  const accent = isDark ? "#f97316" : "#ea580c";

  return (
    <View className="mb-4 flex-row items-center justify-between gap-2">
      <Pressable
        onPress={() => {
          setChosenWorkspace(null);
          router.replace("/home" as any);
        }}
        style={getGlassPanelStyle(isDark)}
        className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5 active:opacity-75"
      >
        <LayoutGrid size={13} color={isDark ? "#a8a29e" : "#78716c"} />
        <Text className="text-[12px] font-medium text-muted-foreground">Home</Text>
      </Pressable>

      <View className="flex-row items-center gap-1.5">
        <Pressable
          onPress={toggle}
          accessibilityLabel="Toggle theme"
          style={getGlassPanelStyle(isDark)}
          className="h-8 w-8 items-center justify-center rounded-full active:opacity-75"
        >
          {isDark ? (
            <Sun size={14} color={accent} strokeWidth={2} />
          ) : (
            <Moon size={14} color="#57534e" strokeWidth={2} />
          )}
        </Pressable>

        <View
          style={getGlassPanelStyle(isDark)}
          className="flex-row items-center rounded-full p-0.5"
        >
          <Pressable
            onPress={() => {
              if (activeMode === "personal") return;
              setChosenWorkspace("personal");
              router.replace("/(personal)" as any);
            }}
            style={activeMode === "personal" ? { backgroundColor: accent } : undefined}
            className="flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-80"
          >
            <Sparkles
              size={11}
              color={activeMode === "personal" ? "#ffffff" : isDark ? "#a8a29e" : "#78716c"}
            />
            <Text
              style={{
                color: activeMode === "personal" ? "#ffffff" : isDark ? "#a8a29e" : "#78716c",
              }}
              className="text-[11px] font-semibold"
            >
              Personal
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (activeMode === "professional") return;
              setChosenWorkspace("professional");
              router.replace("/(tabs)");
            }}
            style={activeMode === "professional" ? { backgroundColor: accent } : undefined}
            className="flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-80"
          >
            <Briefcase
              size={11}
              color={activeMode === "professional" ? "#ffffff" : isDark ? "#a8a29e" : "#78716c"}
            />
            <Text
              style={{
                color: activeMode === "professional" ? "#ffffff" : isDark ? "#a8a29e" : "#78716c",
              }}
              className="text-[11px] font-semibold"
            >
              Pro
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
