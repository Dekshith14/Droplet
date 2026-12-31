import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, AppState } from "react-native";
import "../global.css";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { BrandLogo } from "@/components/ui";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Toast, { BaseToast, ErrorToast } from "react-native-toast-message";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { StatusBar } from "expo-status-bar";
import { hydrateGoalMetaFromUser } from "@/lib/dropletMeta";
import { syncAllGoalReminders } from "@/lib/notifications";
import {
  attachQueryPersistence,
  flushOfflineEntries,
  hydrateQueryCache,
  syncNativeDoneDatesToCheckins,
} from "@/lib/offlineCache";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 60 * 24 * 30, // Keep cached data across offline periods (30 days)
      networkMode: "offlineFirst",
      retry: 1,
    },
    mutations: {
      networkMode: "offlineFirst",
    },
  },
});

attachQueryPersistence(queryClient);
const cacheHydrationPromise = hydrateQueryCache(queryClient);

SplashScreen.preventAutoHideAsync().catch(() => {});

function LaunchIntro({ onDone }: { onDone: () => void }) {
  const { isDark } = useTheme();
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const logoScale = useSharedValue(0.72);
  const logoOpacity = useSharedValue(0);
  const logoY = useSharedValue(18);
  const logoTilt = useSharedValue(-4);
  const ring1Scale = useSharedValue(0.6);
  const ring1Opacity = useSharedValue(0);
  const ring2Scale = useSharedValue(0.6);
  const ring2Opacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(10);
  const barScaleX = useSharedValue(0);
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);

  useEffect(() => {
    const easeOut = Easing.out(Easing.cubic);
    const easeInOut = Easing.inOut(Easing.cubic);

    logoOpacity.value = withTiming(1, { duration: 320, easing: easeOut });
    logoY.value = withSequence(
      withTiming(-4, { duration: 420, easing: easeOut }),
      withTiming(0, { duration: 220, easing: easeInOut })
    );
    logoScale.value = withSequence(
      withTiming(1.06, { duration: 420, easing: easeOut }),
      withTiming(1, { duration: 240, easing: easeInOut })
    );
    logoTilt.value = withSequence(
      withTiming(2.5, { duration: 380, easing: easeOut }),
      withTiming(0, { duration: 280, easing: easeInOut })
    );

    ring1Opacity.value = withDelay(
      80,
      withSequence(
        withTiming(0.55, { duration: 200, easing: easeOut }),
        withTiming(0, { duration: 700, easing: easeOut })
      )
    );
    ring1Scale.value = withDelay(80, withTiming(1.9, { duration: 900, easing: easeOut }));

    ring2Opacity.value = withDelay(
      260,
      withSequence(
        withTiming(0.38, { duration: 200, easing: easeOut }),
        withTiming(0, { duration: 720, easing: easeOut })
      )
    );
    ring2Scale.value = withDelay(260, withTiming(2.3, { duration: 920, easing: easeOut }));

    textOpacity.value = withDelay(200, withTiming(1, { duration: 340, easing: easeOut }));
    textY.value = withDelay(200, withTiming(0, { duration: 340, easing: easeOut }));
    barScaleX.value = withDelay(320, withTiming(1, { duration: 540, easing: easeOut }));

    overlayOpacity.value = withDelay(1160, withTiming(0, { duration: 320, easing: easeInOut }));
    overlayScale.value = withDelay(1160, withTiming(1.04, { duration: 320, easing: easeInOut }));

    const timer = setTimeout(() => onDoneRef.current(), 1500);
    return () => clearTimeout(timer);
    // Run intro once on mount; never reset timer if parent re-renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { translateY: logoY.value },
      { scale: logoScale.value },
      { rotate: `${logoTilt.value}deg` },
    ],
  }));
  const ring1Style = useAnimatedStyle(() => ({
    opacity: ring1Opacity.value,
    transform: [{ scale: ring1Scale.value }],
  }));
  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring2Scale.value }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: barScaleX.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={() => {
        SplashScreen.hideAsync().catch(() => {});
      }}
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
      <View style={{ alignItems: "center", justifyContent: "center" }}>
        {/* Soft sun aura behind logo */}
        <View
          style={{
            position: "absolute",
            width: 140,
            height: 140,
            borderRadius: 70,
            backgroundColor: isDark ? "rgba(234, 88, 12, 0.14)" : "rgba(255, 145, 0, 0.12)",
          }}
        />
        <Animated.View
          style={[
            ring1Style,
            {
              position: "absolute",
              width: 96,
              height: 96,
              borderRadius: 48,
              borderWidth: 1.5,
              borderColor: isDark ? "#f97316" : "#ea580c",
            },
          ]}
        />
        <Animated.View
          style={[
            ring2Style,
            {
              position: "absolute",
              width: 96,
              height: 96,
              borderRadius: 48,
              borderWidth: 1.25,
              borderColor: "#ffc400",
            },
          ]}
        />
        <Animated.View style={logoStyle}>
          <BrandLogo size={92} />
        </Animated.View>
      </View>

      <Animated.View style={[wordmarkStyle, { alignItems: "center", marginTop: 18 }]}>
        <Text
          className="font-serif"
          style={{
            fontSize: 32,
            fontWeight: "700",
            letterSpacing: -0.6,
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
        <View
          style={{
            marginTop: 16,
            width: 56,
            height: 3,
            borderRadius: 999,
            backgroundColor: isDark ? "#2e2824" : "#f3e8dc",
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={[
              barStyle,
              {
                width: "100%",
                height: "100%",
                borderRadius: 999,
                backgroundColor: isDark ? "#f97316" : "#ea580c",
              },
            ]}
          />
        </View>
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
  const { user, refreshOnlineSession } = useAuth();
  const qc = useQueryClient();
  const [introDone, setIntroDone] = useState(false);
  const handleIntroDone = useCallback(() => setIntroDone(true), []);

  useEffect(() => {
    const runForegroundSync = () => {
      hydrateGoalMetaFromUser(user?.user_metadata)
        .then(({ reminders }) => syncAllGoalReminders(reminders))
        .catch(() => {});
      syncNativeDoneDatesToCheckins()
        .then((changed) => {
          if (changed) {
            qc.invalidateQueries();
          }
        })
        .catch(() => {});
      if (user?.id) {
        refreshOnlineSession().catch(() => {});
        flushOfflineEntries(qc)
          .then((synced) => {
            if (synced > 0) {
              Toast.show({
                type: "success",
                text1: `Synced ${synced} offline ${synced === 1 ? "entry" : "entries"}`,
              });
            }
          })
          .catch(() => {});
      }
    };
    runForegroundSync();
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        runForegroundSync();
      }
    });
    return () => sub.remove();
  }, [user?.id, qc, refreshOnlineSession]);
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
      {!introDone && <LaunchIntro onDone={handleIntroDone} />}
    </View>
  );
}

export default function RootLayout() {
  const [cacheReady, setCacheReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.race([
      cacheHydrationPromise,
      new Promise<void>((resolve) => setTimeout(resolve, 250)),
    ]).finally(() => {
      if (active) setCacheReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!cacheReady) {
    return <View style={{ flex: 1, backgroundColor: "#fffdf9" }} />;
  }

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
