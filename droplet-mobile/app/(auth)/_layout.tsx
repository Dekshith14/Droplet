import { Stack, Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { View, ActivityIndicator } from "react-native";

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  // Already logged in → go to Droplet Homepage chooser
  if (user) {
    return <Redirect href={"/home" as any} />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }} />
  );
}
