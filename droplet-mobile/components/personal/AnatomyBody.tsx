import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/lib/theme";
import {
  BACK_TRAINABLE,
  BODY_PATHS,
  BODY_VIEWBOX,
  FRONT_TRAINABLE,
  MUSCLE_LABELS,
  type MuscleId,
} from "@/lib/bodyAnatomy";

interface Props {
  activeMuscles?: MuscleId[];
  side?: "front" | "back";
  onSideChange?: (side: "front" | "back") => void;
  onToggleMuscle?: (muscle: MuscleId) => void;
  interactive?: boolean;
  showToggle?: boolean;
  height?: number;
}

const FRONT_BASE = require("@/assets/images/body-front-base.webp");
const BACK_BASE = require("@/assets/images/body-back-base.webp");

export function AnatomyBody({
  activeMuscles = [],
  side: controlledSide,
  onSideChange,
  onToggleMuscle,
  interactive = false,
  showToggle = false,
  height = 176,
}: Props) {
  const { isDark } = useTheme();
  const [internalSide, setInternalSide] = useState<"front" | "back">("front");
  const [lastTapped, setLastTapped] = useState<MuscleId | null>(null);

  const side = controlledSide ?? internalSide;
  const setSide = (next: "front" | "back") => {
    if (onSideChange) onSideChange(next);
    else setInternalSide(next);
  };

  // Preserve exact 652:1298 aspect ratio matching BODY_VIEWBOX & extracted WebP sprites
  const width = Math.round((height * 652) / 1298);
  const activeSet = new Set(activeMuscles);
  const paths = BODY_PATHS[side];
  const trainable = side === "front" ? FRONT_TRAINABLE : BACK_TRAINABLE;
  const accent = isDark ? "#f97316" : "#ea580c";

  return (
    <View className="items-center">
      {showToggle && (
        <View
          style={{
            backgroundColor: isDark ? "rgba(38,34,32,0.85)" : "rgba(245,239,230,0.85)",
            borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(28,25,23,0.1)",
            borderWidth: 1,
          }}
          className="mb-2.5 flex-row rounded-full p-0.5"
        >
          {(["front", "back"] as const).map((s) => {
            const active = side === s;
            return (
              <Pressable
                key={s}
                onPress={() => setSide(s)}
                style={active ? { backgroundColor: accent } : undefined}
                className="rounded-full px-3.5 py-1"
              >
                <Text
                  style={{ color: active ? "#ffffff" : isDark ? "#a8a29e" : "#78716c" }}
                  className="text-[11px] font-semibold capitalize"
                >
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={{ width, height, position: "relative" }}>
        <Image
          source={side === "front" ? FRONT_BASE : BACK_BASE}
          style={{ width, height }}
          resizeMode="stretch"
        />

        <Svg
          viewBox={BODY_VIEWBOX[side]}
          width={width}
          height={height}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {trainable.map((m) => {
            const d = paths[m];
            if (!d) return null;
            const lit = activeSet.has(m);
            return (
              <Path
                key={m}
                d={d}
                fill={lit ? "#ea580c" : "transparent"}
                fillOpacity={lit ? 0.54 : 0}
                stroke={lit ? "#ff9100" : "transparent"}
                strokeOpacity={lit ? 0.92 : 0}
                strokeWidth={lit ? 4 : 0}
                onPress={
                  interactive && onToggleMuscle
                    ? () => {
                        setLastTapped(m);
                        onToggleMuscle(m);
                      }
                    : undefined
                }
              />
            );
          })}
        </Svg>
      </View>

      {interactive && lastTapped && (
        <View
          style={{
            backgroundColor: isDark ? "rgba(28,25,23,0.94)" : "rgba(255,253,249,0.96)",
            borderColor: "rgba(234,88,12,0.35)",
            borderWidth: 1,
          }}
          className="mt-1.5 rounded-full px-2.5 py-0.5"
        >
          <Text className="text-[10px] font-semibold text-primary">
            {MUSCLE_LABELS[lastTapped]}
          </Text>
        </View>
      )}
    </View>
  );
}
