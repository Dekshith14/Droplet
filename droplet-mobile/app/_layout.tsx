import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import "../global.css";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { BrandLogo } from "@/components/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Toast, { BaseToast, ErrorToast } from "react-native-toast-message";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { StatusBar } from "expo-status-bar";
import { getGoalReminders } from "@/lib/dropletMeta";
import { syncAllGoalReminders } from "@/lib/notifications";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

SplashScreen.preventAutoHideAsync().catch(() => {});

function LaunchIntro({ onDone }: { onDone: () => void }) {
  const { isDark } = useTheme();
  const logoScale = useSharedValue(0.84);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(8);
  const overlayOpacity = useSharedValue(1);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    logoOpacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
    textOpacity.value = withDelay(
      140,
      withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) })
    );
    textY.value = withDelay(
      140,
      withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) })
    );
    overlayOpacity.value = withDelay(
      760,
      withTiming(0, { duration: 260, easing: Easing.inOut(Easing.cubic) })
    );
    const timer = setTimeout(onDone, 1040);
    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, textOpacity, textY, overlayOpacity, onDone]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        containerStyle,
        {
          position: "absolute",
          inset: 0,
          zIndex: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: isDark ? "#12100e" : "#fffdf9",
        },
      ]}
    >
      <Animated.View style={logoStyle}>
        <BrandLogo size={84} />
      </Animated.View>
      <Animated.View style={[wordmarkStyle, { alignItems: "center", marginTop: 14 }]}>
        <Text
          style={{
            fontSize: 28,
            fontWeight: "700",
            letterSpacing: -0.5,
            color: isDark ? "#fafaf9" : "#1c1917",
          }}
        >
          Droplet
        </Text>
        <Text
          style={{
            marginTop: 4,
            fontSize: 13,
            color: isDark ? "#a8a29e" : "#78716c",
          }}
        >
          Daily wins, compounded
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

function AppToast() {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const bg = isDark ? "#1c1917" : "#ffffff";
  const fg = isDark ? "#fafaf9" : "#1c1917";
  const sub = isDark ? "#a8a29e" : "#78716c";
  const config = {
    success: (props: any) => (
      <BaseToast
        {...props}
        style={{
          borderLeftColor: isDark ? "#f97316" : "#ea580c",
          borderLeftWidth: 3,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: isDark ? "#9a3412" : "#fed7aa",
          elevation: 4,
          shadowColor: "#1c1917",
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}
        contentContainerStyle={{ paddingHorizontal: 14 }}
        text1Style={{ fontSize: 13, fontWeight: "600", color: fg }}
        text2Style={{ fontSize: 12, color: sub }}
      />
    ),
    error: (props: any) => (
      <ErrorToast
        {...props}
        style={{
          borderLeftColor: "#dc2626",
          borderLeftWidth: 3,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: isDark ? "#7f1d1d" : "#fecaca",
          elevation: 4,
          shadowColor: "#1c1917",
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}
        contentContainerStyle={{ paddingHorizontal: 14 }}
        text1Style={{ fontSize: 13, fontWeight: "600", color: fg }}
        text2Style={{ fontSize: 12, color: sub }}
      />
    ),
  };
  return <Toast config={config} topOffset={Math.max(insets.top + 8, 24)} />;
}

function ThemedShell() {
  const { isDark } = useTheme();
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    getGoalReminders()
      .then((reminders) => syncAllGoalReminders(reminders))
      .catch(() => {});
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#12100e" : "#fffdf9" }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: isDark ? "#12100e" : "#fffdf9" },
        }}
      />
      <StatusBar style={isDark ? "light" : "dark"} />
      <AppToast />
      {!introDone && <LaunchIntro onDone={() => setIntroDone(true)} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ThemeProvider>
              <ThemedShell />
            </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
