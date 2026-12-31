import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import Toast from "react-native-toast-message";
import { Eye, EyeOff } from "lucide-react-native";
import { AmbientHeroGlow, BrandLogo, getGlassElevatedStyle, getGlassPanelStyle } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export default function SignUpScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.replace("/home" as any);
  }, [user, router]);

  async function onSubmit() {
    if (!email.trim() || !password || password.length < 6) return;
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      Toast.show({ type: "error", text1: error.message });
      return;
    }
    Toast.show({ type: "success", text1: "Account created" });
    router.replace("/home" as any);
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <AmbientHeroGlow height={380} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingVertical: 32,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-8 items-center">
            <View
              style={getGlassPanelStyle(isDark)}
              className="h-16 w-16 items-center justify-center rounded-2xl"
            >
              <BrandLogo size={46} />
            </View>
            <Text className="mt-4 text-[28px] font-serif text-foreground">
              Droplet
            </Text>
          </View>

          <View
            style={getGlassElevatedStyle(isDark)}
            className="w-full max-w-sm rounded-3xl p-6"
          >
            <Text className="text-[22px] font-serif text-foreground">
              Create account
            </Text>
            <Text className="mt-1 text-[13px] text-muted-foreground">
              Start logging your daily wins.
            </Text>

            <View className="mt-6 gap-4">
              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Email
                </Text>
                <TextInput
                  className="h-12 rounded-xl border border-border bg-background px-4 text-[15px] text-foreground"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholder="you@example.com"
                  placeholderTextColor="#8a837b"
                />
              </View>

              <View>
                <Text className="mb-1.5 text-[13px] font-medium text-foreground">
                  Password
                </Text>
                <View className="flex-row items-center rounded-xl border border-border bg-background">
                  <TextInput
                    className="h-12 flex-1 px-4 text-[15px] text-foreground"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!show}
                    autoComplete="new-password"
                    placeholder="Min. 6 characters"
                    placeholderTextColor="#8a837b"
                  />
                  <Pressable
                    onPress={() => setShow((s) => !s)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel={show ? "Hide password" : "Show password"}
                    className="px-3.5"
                  >
                    {show ? (
                      <EyeOff size={18} color="#6b655e" />
                    ) : (
                      <Eye size={18} color="#6b655e" />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={onSubmit}
                disabled={loading || !email.trim() || password.length < 6}
                className="mt-1 h-12 items-center justify-center rounded-xl bg-primary active:opacity-85 disabled:opacity-45"
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-[15px] font-semibold text-white">
                    Create account
                  </Text>
                )}
              </Pressable>
            </View>
          </View>

          <View className="mt-6 flex-row items-center gap-1.5">
            <Text className="text-[13px] text-muted-foreground">
              Already have an account?
            </Text>
            <Link
              href="/(auth)/login"
              className="text-[13px] font-semibold text-primary"
            >
              Log in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
