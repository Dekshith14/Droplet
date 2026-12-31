import { useEffect, useState } from "react";
import { Tabs, Redirect, useGlobalSearchParams } from "expo-router";
import { useAuth } from "@/lib/auth";
import { getChosenWorkspace, setChosenWorkspace } from "@/lib/workspace";
import { useTheme } from "@/lib/theme";
import { View, ActivityIndicator, Pressable, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Clock, RotateCcw, Activity, Settings, Home } from "lucide-react-native";
import { getGlassDockStyle } from "@/components/ui";

export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_BOTTOM_MARGIN = 16;

const MOTION = { duration: 220, easing: Easing.out(Easing.cubic) };

function TabButton({
  routeName,
  label,
  isFocused,
  isDark,
  onPress,
  onLongPress,
}: {
  routeName: string;
  label: string;
  isFocused: boolean;
  isDark: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const pressScale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const isHome = routeName === "index";
  const iconColor = isFocused
    ? isDark
      ? "#fafaf9"
      : "#1c1917"
    : isDark
    ? "#a8a29e"
    : "#78716c";

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => {
          pressScale.value = withTiming(0.92, { duration: 100, easing: Easing.out(Easing.cubic) });
        }}
        onPressOut={() => {
          pressScale.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) });
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={label}
        hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
        className="flex-1 items-center justify-center py-1"
      >
        {isHome ? (
          <View
            className={`h-11 w-11 items-center justify-center rounded-2xl border ${
              isFocused ? "border-primary bg-primary" : "border-border bg-muted"
            }`}
          >
            <Home
              size={20}
              color={isFocused ? "#ffffff" : isDark ? "#cbd5e1" : "#334155"}
              strokeWidth={isFocused ? 2.2 : 1.75}
            />
          </View>
        ) : (
          <>
            {routeName === "timeline" && (
              <Clock size={20} color={iconColor} strokeWidth={isFocused ? 2.2 : 1.75} />
            )}
            {routeName === "recap" && (
              <RotateCcw size={20} color={iconColor} strokeWidth={isFocused ? 2.2 : 1.75} />
            )}
            {routeName === "behaviours" && (
              <Activity size={20} color={iconColor} strokeWidth={isFocused ? 2.2 : 1.75} />
            )}
            {routeName === "settings" && (
              <Settings size={20} color={iconColor} strokeWidth={isFocused ? 2.2 : 1.75} />
            )}
            <Text
              className={`mt-1 text-[11px] ${
                isFocused
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground"
              }`}
              numberOfLines={1}
            >
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const [barWidth, setBarWidth] = useState(0);

  const safeBottom = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 8);
  const bottomOffset = safeBottom + TAB_BAR_BOTTOM_MARGIN;

  const horizontalPadding = 8;
  const tabCount = state.routes.length;
  const slotWidth = barWidth > 0 ? (barWidth - horizontalPadding * 2) / tabCount : 0;

  const indicatorX = useSharedValue(0);
  const indicatorOpacity = useSharedValue(0);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const isHome = state.routes[state.index]?.name === "index";
    indicatorX.value = withTiming(horizontalPadding + state.index * slotWidth, MOTION);
    indicatorOpacity.value = withTiming(isHome ? 0 : 1, { duration: 160 });
  }, [state.index, slotWidth, indicatorX, indicatorOpacity, state.routes]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    opacity: indicatorOpacity.value,
    width: slotWidth,
  }));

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
      {/* Clean theme-aware backing behind Android system navigation buttons */}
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
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - barWidth) > 1) setBarWidth(w);
        }}
        style={[
          getGlassDockStyle(isDark),
          {
            height: TAB_BAR_HEIGHT,
            paddingHorizontal: horizontalPadding,
          },
        ]}
        className="relative flex-row items-center justify-between rounded-[24px]"
      >
        {/* Sliding active indicator pill */}
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              indicatorStyle,
              {
                position: "absolute",
                left: 0,
                top: 8,
                bottom: 8,
                paddingHorizontal: 4,
              },
            ]}
          >
            <View className="flex-1 rounded-2xl bg-muted/90" />
            <View className="absolute bottom-0.5 left-1/2 -ml-1.5 h-[3px] w-3 rounded-full bg-primary" />
          </Animated.View>
        )}

        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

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

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <TabButton
              key={route.key}
              routeName={route.name}
              label={options.title ?? route.name}
              isFocused={isFocused}
              isDark={isDark}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { action } = useGlobalSearchParams<{ action?: string }>();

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

  // Deep links from home screen widget bypass the chooser into Professional
  if (action === "record" || action === "log") {
    if (!getChosenWorkspace()) setChosenWorkspace("professional");
  } else if (!getChosenWorkspace()) {
    return <Redirect href={"/home" as any} />;
  }

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      <Tabs.Screen name="timeline" options={{ title: "Timeline" }} />
      <Tabs.Screen name="recap" options={{ title: "Recaps" }} />
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="behaviours" options={{ title: "Patterns" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}
