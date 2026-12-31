import { Tabs, Redirect } from "expo-router";
import { View, Text, Pressable, ActivityIndicator, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sparkles, CalendarDays, Target, Droplets, BookOpen } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { getGlassDockStyle } from "@/components/ui";
import { TAB_BAR_BOTTOM_MARGIN, TAB_BAR_HEIGHT } from "@/app/(tabs)/_layout";

function PersonalTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const safeBottom = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 8);
  const bottomOffset = safeBottom + TAB_BAR_BOTTOM_MARGIN;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: bottomOffset,
        paddingHorizontal: 16,
      }}
    >
      {safeBottom > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: safeBottom,
            backgroundColor: isDark ? "#12100e" : "#fffdf9",
            borderTopWidth: 1,
            borderTopColor: isDark ? "rgba(46, 40, 36, 0.9)" : "rgba(243, 232, 220, 0.85)",
          }}
        />
      )}
      <View
        style={[
          getGlassDockStyle(isDark),
          { height: TAB_BAR_HEIGHT, paddingHorizontal: 8 },
        ]}
        className="flex-row items-center justify-between rounded-[24px]"
      >
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const label = options.title ?? route.name;
          const activeColor = isDark ? "#f97316" : "#ea580c";
          const inactiveColor = isDark ? "#a8a29e" : "#78716c";
          const color = isFocused ? activeColor : inactiveColor;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              className="flex-1 items-center justify-center rounded-2xl py-2"
              style={
                isFocused
                  ? {
                      backgroundColor: isDark
                        ? "rgba(249,115,22,0.16)"
                        : "rgba(234,88,12,0.10)",
                    }
                  : undefined
              }
            >
              {route.name === "index" && <Sparkles size={19} color={color} strokeWidth={isFocused ? 2.2 : 1.75} />}
              {route.name === "plan" && <CalendarDays size={19} color={color} strokeWidth={isFocused ? 2.2 : 1.75} />}
              {route.name === "goals" && <Target size={19} color={color} strokeWidth={isFocused ? 2.2 : 1.75} />}
              {route.name === "wellness" && <Droplets size={19} color={color} strokeWidth={isFocused ? 2.2 : 1.75} />}
              {route.name === "journal" && <BookOpen size={19} color={color} strokeWidth={isFocused ? 2.2 : 1.75} />}
              <Text
                style={{ color }}
                className={`mt-1 text-[10px] ${isFocused ? "font-semibold" : "font-medium"}`}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function PersonalTabsLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      tabBar={(props) => <PersonalTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: "fade" }}
    >
      <Tabs.Screen name="index" options={{ title: "Today" }} />
      <Tabs.Screen name="plan" options={{ title: "Plan" }} />
      <Tabs.Screen name="goals" options={{ title: "Goals" }} />
      <Tabs.Screen name="wellness" options={{ title: "Wellness" }} />
      <Tabs.Screen name="journal" options={{ title: "Journal" }} />
    </Tabs>
  );
}
