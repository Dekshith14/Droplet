import React from "react";
import { View, Text, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Circle, G, Text as SvgText } from "react-native-svg";
import { Compass, Rocket, Users, BookOpen, Tag } from "lucide-react-native";
import { categoryLabel } from "@/lib/categories";

export function BrandLogo({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none" accessibilityLabel="Droplet logo">
      <G transform="translate(13, 5)">
        <Path
          d="M22.5752 87.933C26.3634 89.4568 30.4722 90.3615 34.7873 90.5132C40.6261 90.717 46.1816 89.5089 51.1455 87.2147C45.1923 84.8757 39.8009 81.4554 35.1974 77.2024C32.2171 81.9798 27.805 85.7506 22.5752 87.933Z"
          fill="#FF9100"
        />
        <Path
          d="M35.1996 77.2049C24.6952 67.4909 18.3219 53.4295 18.8613 38.0059C18.8787 37.5063 18.906 37.0042 18.9359 36.5046C17.0542 36.0174 15.0905 35.7216 13.0697 35.6495C10.1764 35.5476 7.37501 35.908 4.73026 36.6512C1.92643 41.5629 0.233686 47.1979 0.0224039 53.2356C-0.521958 68.8158 8.90619 82.4273 22.5749 87.9331C27.8047 85.7532 32.2168 81.9849 35.1996 77.2049Z"
          fill="#FFC400"
        />
        <Path
          d="M35.1998 77.2047C37.6433 73.2973 39.1222 68.7137 39.2962 63.7772C39.7486 50.792 31.019 39.6214 18.9361 36.5044C18.9063 37.004 18.8789 37.5061 18.8615 38.0057C18.3246 53.4268 24.6954 67.4883 35.1998 77.2047Z"
          fill="#FF9100"
        />
        <Path
          d="M37.9435 0C31.0632 5.51321 25.6271 12.7813 22.341 21.1555C20.4594 25.9529 19.2762 31.1032 18.9307 36.5045C31.0135 39.6216 39.7432 50.7922 39.2883 63.7798C39.1168 68.7163 37.6304 73.2949 35.1919 77.2074C39.7929 81.4653 45.1868 84.8806 51.14 87.2196C63.0911 81.6965 71.5697 69.81 72.0594 55.7511C72.3775 46.6411 68.8777 38.5229 63.9337 31.6699C58.7113 24.4242 37.9435 0 37.9435 0Z"
          fill="#DD2C00"
        />
        <Path d="M25 45 Q28 48, 31 45" stroke="#1a1a1a" strokeWidth={2.5} strokeLinecap="round" fill="none" />
        <Path d="M41 45 Q44 48, 47 45" stroke="#1a1a1a" strokeWidth={2.5} strokeLinecap="round" fill="none" />
        <Path d="M30 58 Q36 63, 42 58" stroke="#1a1a1a" strokeWidth={2} strokeLinecap="round" fill="none" />
      </G>
      <SvgText x="70" y="25" fontWeight="bold" fontSize="14" fill="#FF6F00">
        z
      </SvgText>
      <SvgText x="78" y="18" fontWeight="bold" fontSize="11" fill="#FFC400">
        z
      </SvgText>
      <SvgText x="84" y="12" fontWeight="bold" fontSize="8" fill="#FF9100">
        z
      </SvgText>
    </Svg>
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
        color={isAccent ? "#ea580c" : "#64748b"}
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
  shadowColor: "#1c1917",
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.04,
  shadowRadius: 4,
  elevation: 1,
};

export const HERO_SHADOW = {
  shadowColor: "#ea580c",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.22,
  shadowRadius: 16,
  elevation: 5,
};
