import "../global.css";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Toast, { BaseToast, ErrorToast } from "react-native-toast-message";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { StatusBar } from "expo-status-bar";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function AppToast() {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const bg = isDark ? "#131c2e" : "#ffffff";
  const fg = isDark ? "#f8fafc" : "#0f172a";
  const sub = isDark ? "#94a3b8" : "#64748b";
  const config = {
    success: (props: any) => (
      <BaseToast
        {...props}
        style={{
          borderLeftColor: isDark ? "#3b82f6" : "#1d4ed8",
          borderLeftWidth: 3,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: isDark ? "#1e3a8a" : "#bfdbfe",
          elevation: 4,
          shadowColor: "#0f172a",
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
          shadowColor: "#0f172a",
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
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: isDark ? "#0b1120" : "#f8fafc" },
        }}
      />
      <StatusBar style={isDark ? "light" : "dark"} />
      <AppToast />
    </>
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
