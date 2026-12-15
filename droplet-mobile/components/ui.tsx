import React from "react";
import { View, Text, Image, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Compass, Rocket, Users, BookOpen, Tag } from "lucide-react-native";
import { categoryLabel } from "@/lib/categories";

const LOGO_SOURCE = require("@/assets/logo.png");

export function BrandLogo({ size = 40 }: { size?: number }) {
  return (
    <Image
      source={LOGO_SOURCE}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="Droplet logo"
    />
  );
}

export const TAB_BAR_CLEARANCE = 64 + 12 + 20;

export function useTabScrollPadding() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 8);
  return bottomInset + TAB_BAR_CLEARANCE;
}

export function ScreenHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between border-b border-border bg-background px-5 pb-4 pt-3">
      <View className="flex-1 pr-3">
        <Text className="text-[28px] font-serif leading-tight text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-0.5 text-[13px] text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="shrink-0">{right}</View> : null}
    </View>
  );
}

export function CategoryIcon({
  category,
  size = 12,
  color = "#334155",
}: {
  category: string;
  size?: number;
  color?: string;
}) {
  switch (category) {
    case "leadership":
      return <Compass size={size} color={color} strokeWidth={1.8} />;
    case "delivery":
      return <Rocket size={size} color={color} strokeWidth={1.8} />;
    case "collaboration":
      return <Users size={size} color={color} strokeWidth={1.8} />;
    case "learning":
      return <BookOpen size={size} color={color} strokeWidth={1.8} />;
    default:
      return <Tag size={size} color={color} strokeWidth={1.8} />;
  }
}

export function CategoryBadge({
  category,
  tone = "neutral",
}: {
  category: string;
  tone?: "neutral" | "accent";
}) {
  const isAccent = tone === "accent";
  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
        isAccent
          ? "border-primary-border bg-primary-soft"
          : "border-border bg-muted"
      }`}
    >
      <CategoryIcon
        category={category}
        size={12}
        color={isAccent ? "#1d4ed8" : "#64748b"}
      />
      <Text
        className={`text-[12px] font-medium ${
          isAccent ? "text-primary" : "text-secondary"
        }`}
      >
        {categoryLabel(category)}
      </Text>
    </View>
  );
}

export const CARD_SHADOW = {
  shadowColor: "#0f172a",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.04,
  shadowRadius: 4,
  elevation: 1,
};

export const HERO_SHADOW = {
  shadowColor: "#1d4ed8",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.22,
  shadowRadius: 16,
  elevation: 5,
};
