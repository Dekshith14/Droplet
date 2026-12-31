import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Droplets,
  FileText,
  Flame,
  Moon,
  Sparkles,
  Sun,
  Target,
  Timer,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo, getGlassElevatedStyle, getGlassPanelStyle } from "@/components/ui";
import { usePersonalPlanner } from "@/lib/usePersonalPlanner";
import { formatWater, getTodayPersonalSummary, todayISO } from "@/lib/personalPlanner";
import {
  calculateGoalStreak,
  getGoalCheckins,
  getGoalFreezes,
  hydrateGoalMetaFromUser,
  type GoalCheckinsMap,
} from "@/lib/dropletMeta";
import { setChosenWorkspace } from "@/lib/workspace";

function greetingByHour(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DropletHomeChooser() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { isDark, toggle } = useTheme();
  const { state: personalState } = usePersonalPlanner();
  const [goalCheckins, setGoalCheckins] = useState<GoalCheckinsMap>({});
  const [frozenDates, setFrozenDates] = useState<string[]>([]);

  useEffect(() => {
    getGoalCheckins().then(setGoalCheckins).catch(() => {});
    getGoalFreezes().then(setFrozenDates).catch(() => {});
    if (user?.user_metadata) {
      hydrateGoalMetaFromUser(user.user_metadata)
        .then(({ checkins, freezes }) => {
          setGoalCheckins(checkins);
          setFrozenDates(freezes);
        })
        .catch(() => {});
    }
  }, [user?.id, user?.user_metadata]);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: entries } = useQuery({
    queryKey: ["entries", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("id, entry_date")
        .eq("user_id", user!.id)
        .order("entry_date", { ascending: false })
        .limit(120);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const today = todayISO();
  const personalSummary = useMemo(
    () => getTodayPersonalSummary(personalState, today),
    [personalState, today]
  );
  const personalStreak = useMemo(
    () => calculateGoalStreak(goalCheckins, frozenDates),
    [goalCheckins, frozenDates]
  );

  const proSummary = useMemo(() => {
    const rows = entries ?? [];
    const loggedToday = rows.some((e) => e.entry_date === today);
    return { total: rows.length, loggedToday };
  }, [entries, today]);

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

  const handle =
    profile?.display_name?.trim() ||
    (user?.user_metadata?.display_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "there";

  function openPersonal() {
    setChosenWorkspace("personal");
    router.replace("/(personal)" as any);
  }

  function openProfessional() {
    setChosenWorkspace("professional");
    router.replace("/(tabs)");
  }

  const accentColor = isDark ? "#f97316" : "#ea580c";

  return (
    <View className="flex-1 bg-background">
      {/* Unified Droplet warm sunlit ambient background */}
      <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="homeWarm" cx="50%" cy="14%" rx="78%" ry="46%">
              <Stop
                offset="0%"
                stopColor={isDark ? "#f97316" : "#ffc400"}
                stopOpacity={isDark ? "0.24" : "0.26"}
              />
              <Stop
                offset="55%"
                stopColor={isDark ? "#ea580c" : "#ff9100"}
                stopOpacity={isDark ? "0.08" : "0.10"}
              />
              <Stop offset="100%" stopColor={isDark ? "#12100e" : "#fffdf9"} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="homeWarmLeft" cx="15%" cy="68%" rx="55%" ry="38%">
              <Stop
                offset="0%"
                stopColor="#ff9100"
                stopOpacity={isDark ? "0.12" : "0.12"}
              />
              <Stop offset="100%" stopColor={isDark ? "#12100e" : "#fffdf9"} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="homeWarmRight" cx="85%" cy="82%" rx="55%" ry="36%">
              <Stop
                offset="0%"
                stopColor="#ea580c"
                stopOpacity={isDark ? "0.16" : "0.12"}
              />
              <Stop offset="100%" stopColor={isDark ? "#12100e" : "#fffdf9"} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeWarm)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeWarmLeft)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeWarmRight)" />
        </Svg>
      </View>

      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="flex-row justify-end px-5 pt-2">
          <Pressable
            onPress={toggle}
            accessibilityLabel="Toggle theme"
            style={getGlassPanelStyle(isDark)}
            className="h-10 w-10 items-center justify-center rounded-xl active:opacity-75"
          >
            {isDark ? (
              <Sun size={18} color="#fafaf9" strokeWidth={1.8} />
            ) : (
              <Moon size={18} color="#1c1917" strokeWidth={1.8} />
            )}
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 20,
            paddingBottom: 32,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-9 items-center">
            <View
              style={getGlassElevatedStyle(isDark)}
              className="mb-4 h-20 w-20 items-center justify-center rounded-[26px]"
            >
              <BrandLogo size={54} />
            </View>
            <Text className="text-[36px] font-serif font-bold tracking-tight text-foreground">
              Droplet
            </Text>
            <Text className="mt-2 text-[14px] text-muted-foreground">
              {greetingByHour()},{" "}
              <Text className="capitalize font-semibold text-foreground">{handle}</Text> ·{" "}
              {format(new Date(), "EEE, MMM d")}
            </Text>
            <Text className="mt-1 text-[13px] text-muted-foreground">
              Where would you like to focus?
            </Text>
          </View>

          {/* Option A: Personal */}
          <Pressable
            onPress={openPersonal}
            style={getGlassElevatedStyle(isDark)}
            className="mb-4 rounded-[28px] p-5 active:opacity-90"
          >
            <View className="flex-row items-center justify-between">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft">
                <Sparkles size={24} color={accentColor} strokeWidth={1.9} />
              </View>
              <View
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(28,25,23,0.06)",
                }}
                className="h-9 w-9 items-center justify-center rounded-full"
              >
                <ArrowRight size={17} color={accentColor} />
              </View>
            </View>

            <Text className="mt-4 text-[24px] font-serif font-semibold text-foreground">
              Personal
            </Text>
            <Text className="mt-1 text-[13px] leading-5 text-muted-foreground">
              Daily goal streaks, habits, reminders, planner, water, workouts, focus, and journal.
            </Text>

            <View className="mt-4 flex-row flex-wrap gap-2">
              {[
                { icon: Flame, label: "Streaks & Habits" },
                { icon: Target, label: "Daily Goals" },
                { icon: Droplets, label: "Wellness" },
              ].map((tag) => {
                const Icon = tag.icon;
                return (
                  <View
                    key={tag.label}
                    className="flex-row items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                  >
                    <Icon size={12} color={accentColor} />
                    <Text className="text-[11px] font-medium text-primary">{tag.label}</Text>
                  </View>
                );
              })}
            </View>

            <View className="mt-4 flex-row items-center justify-between border-t border-border pt-3">
              <Text className="text-[12px] text-muted-foreground">
                {formatWater(personalSummary.waterMl, personalState.profile.unit)} water ·{" "}
                {personalSummary.activeGoals} {personalSummary.activeGoals === 1 ? "goal" : "goals"}
              </Text>
              <Text className="text-[12px] font-semibold text-primary">
                {personalStreak}d streak
              </Text>
            </View>
          </Pressable>

          {/* Option B: Professional */}
          <Pressable
            onPress={openProfessional}
            style={getGlassElevatedStyle(isDark)}
            className="rounded-[28px] p-5 active:opacity-90"
          >
            <View className="flex-row items-center justify-between">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft">
                <Briefcase size={24} color={accentColor} strokeWidth={1.9} />
              </View>
              <View
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(28,25,23,0.06)",
                }}
                className="h-9 w-9 items-center justify-center rounded-full"
              >
                <ArrowRight size={17} color={accentColor} />
              </View>
            </View>

            <Text className="mt-4 text-[24px] font-serif font-semibold text-foreground">
              Professional
            </Text>
            <Text className="mt-1 text-[13px] leading-5 text-muted-foreground">
              Daily work wins, summary, weekly recaps, behaviour patterns, and review drafts.
            </Text>

            <View className="mt-4 flex-row flex-wrap gap-2">
              {[
                { icon: FileText, label: "Summary" },
                { icon: Timer, label: "Recaps" },
                { icon: CheckCircle2, label: "Reviews" },
              ].map((tag) => {
                const Icon = tag.icon;
                return (
                  <View
                    key={tag.label}
                    className="flex-row items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1"
                  >
                    <Icon size={12} color={accentColor} />
                    <Text className="text-[11px] font-medium text-primary">{tag.label}</Text>
                  </View>
                );
              })}
            </View>

            <View className="mt-4 flex-row items-center justify-between border-t border-border pt-3">
              <Text className="text-[12px] text-muted-foreground">
                {proSummary.loggedToday ? "Logged today" : "Ready to log"}
              </Text>
              <Text className="text-[12px] font-semibold text-primary">
                {proSummary.total} {proSummary.total === 1 ? "entry" : "entries"}
              </Text>
            </View>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
