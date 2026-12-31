import React from "react";
import { View, Text, Platform, Pressable, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, G, Text as SvgText, Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import { Compass, Rocket, Users, BookOpen, Tag, Sun, Moon } from "lucide-react-native";
import { categoryLabel } from "@/lib/categories";
import { useTheme } from "@/lib/theme";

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

/**
 * Full-bleed directional ambient glow positioned behind top edge & hero glass surfaces.
 */
export function AmbientHeroGlow({ height = 360 }: { height?: number }) {
  const { isDark } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, height }}
    >
      <Svg width="100%" height={height} preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="dropletAmbientTop" cx="50%" cy="18%" rx="68%" ry="68%">
            <Stop
              offset="0%"
              stopColor={isDark ? "#f97316" : "#ff9100"}
              stopOpacity={isDark ? "0.22" : "0.18"}
            />
            <Stop
              offset="52%"
              stopColor={isDark ? "#dd2c00" : "#ffc400"}
              stopOpacity={isDark ? "0.10" : "0.10"}
            />
            <Stop offset="100%" stopColor={isDark ? "#12100e" : "#fffdf9"} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="dropletAmbientSide" cx="86%" cy="54%" rx="48%" ry="52%">
            <Stop
              offset="0%"
              stopColor={isDark ? "#fb923c" : "#ea580c"}
              stopOpacity={isDark ? "0.12" : "0.09"}
            />
            <Stop offset="100%" stopColor={isDark ? "#12100e" : "#fffdf9"} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill="url(#dropletAmbientTop)" />
        <Rect x="0" y="0" width="100%" height={height} fill="url(#dropletAmbientSide)" />
      </Svg>
    </View>
  );
}

// Strict 8-point grid tokens
export const GRID_8 = {
  s1: 8,
  s2: 16,
  s3: 24,
  s4: 32,
  s6: 48,
  s8: 64,
} as const;

export const TAB_BAR_CLEARANCE = 64 + 16 + 16; // 96px (12 x 8pt)

export function useTabScrollPadding() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 8);
  return bottomInset + TAB_BAR_CLEARANCE;
}

export function getGlassPanelStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? "rgba(28, 25, 23, 0.78)" : "rgba(255, 255, 255, 0.84)",
    borderColor: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(28, 25, 23, 0.08)",
    borderWidth: 1,
    shadowColor: isDark ? "#000000" : "#1c1917",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.35 : 0.06,
    shadowRadius: 16,
    elevation: isDark ? 4 : 2,
  };
}

export function getGlassElevatedStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? "rgba(38, 33, 29, 0.88)" : "rgba(255, 255, 255, 0.92)",
    borderColor: isDark ? "rgba(249, 115, 22, 0.28)" : "rgba(234, 88, 12, 0.18)",
    borderWidth: 1,
    shadowColor: isDark ? "#000000" : "#ea580c",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: isDark ? 0.48 : 0.12,
    shadowRadius: 24,
    elevation: 6,
  };
}

export function getGlassDockStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? "rgba(28, 25, 23, 0.92)" : "rgba(255, 253, 249, 0.92)",
    borderColor: isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(28, 25, 23, 0.09)",
    borderWidth: 1,
    shadowColor: isDark ? "#000000" : "#1c1917",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: isDark ? 0.42 : 0.10,
    shadowRadius: 24,
    elevation: 10,
  };
}

export function useGlassStyles() {
  const { isDark } = useTheme();
  return {
    isDark,
    panel: getGlassPanelStyle(isDark),
    elevated: getGlassElevatedStyle(isDark),
    dock: getGlassDockStyle(isDark),
  };
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  includeSafeTop = true,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  includeSafeTop?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { isDark, toggle } = useTheme();
  return (
    <View
      style={{
        paddingTop: includeSafeTop ? insets.top + 8 : 16,
        paddingHorizontal: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark
          ? "rgba(255, 255, 255, 0.08)"
          : "rgba(28, 25, 23, 0.06)",
      }}
      className="flex-row items-center justify-between"
    >
      <View className="flex-1 pr-4">
        <Text
          className="text-[28px] font-serif leading-tight tracking-tight text-foreground"
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-1 text-[13px] text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2 shrink-0">
        <Pressable
          onPress={toggle}
          accessibilityLabel="Toggle theme"
          style={getGlassPanelStyle(isDark)}
          className="h-9 w-9 items-center justify-center rounded-full active:opacity-75"
        >
          {isDark ? (
            <Sun size={15} color="#f97316" strokeWidth={2} />
          ) : (
            <Moon size={15} color="#57534e" strokeWidth={2} />
          )}
        </Pressable>
        {right ? <View>{right}</View> : null}
      </View>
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
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 2,
};

export const HERO_SHADOW = {
  shadowColor: "#ea580c",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.24,
  shadowRadius: 20,
  elevation: 6,
};
