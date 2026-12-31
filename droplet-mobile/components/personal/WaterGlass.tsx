import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { useTheme } from "@/lib/theme";

interface Props {
  fraction: number; // 0..1
  pourSignal: number;
  celebrateSignal?: number;
  onPourClick?: () => void;
  width?: number;
  height?: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  a: number;
}

const N = 22;

export function WaterGlass({
  fraction,
  pourSignal,
  celebrateSignal = 0,
  onPourClick,
  width = 112,
  height = 168,
}: Props) {
  const { isDark } = useTheme();
  const clamped = Math.max(0, Math.min(1, fraction));

  const animRef = useRef({
    target: clamped,
    level: clamped,
    h: new Float32Array(N),
    v: new Float32Array(N),
    pourT: -1, // -1 idle, 0..1 active
    pourDur: 0.95,
    bubbles: [] as Bubble[],
    glow: -1,
    clock: 0,
    lastMs: 0,
    raf: 0,
  });

  const [, setTick] = useState(0);

  // Glass geometry in SVG user-space matching our width x height viewBox
  const W = width;
  const H = height;
  const cx = W * 0.5;
  const a = W * 0.36;
  const b = W * 0.255;
  const top = H * 0.14;
  const bot = H * 0.92;
  const floor = bot - H * 0.042;
  const ry = Math.max(4, H * 0.036);
  const full = floor - top - 5;

  const rxAt = (y: number) => b + (a - b) * Math.max(0, Math.min(1, (bot - y) / Math.max(1, bot - top)));

  useEffect(() => {
    const S = animRef.current;
    const prevTarget = S.target;
    S.target = clamped;
    if (Math.abs(clamped - prevTarget) > 0.005) {
      // Ripple impulse on level change
      const mid = Math.floor(N / 2);
      for (let i = -3; i <= 3; i++) {
        const idx = mid + i;
        if (idx >= 0 && idx < N) {
          S.v[idx] += (clamped > prevTarget ? -0.9 : 0.7) * Math.cos((i / 3) * (Math.PI / 2));
        }
      }
      kickLoop();
    } else {
      setTick((t) => (t + 1) % 100000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clamped]);

  useEffect(() => {
    if (pourSignal <= 0) return;
    const S = animRef.current;
    S.pourT = 0;
    const mid = Math.floor(N * 0.56);
    S.v[mid] -= 2.2;
    if (mid > 0) S.v[mid - 1] -= 1.3;
    if (mid < N - 1) S.v[mid + 1] -= 1.3;
    kickLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pourSignal]);

  useEffect(() => {
    if (celebrateSignal <= 0) return;
    const S = animRef.current;
    S.glow = 0;
    kickLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrateSignal]);

  useEffect(() => {
    return () => {
      if (animRef.current.raf) cancelAnimationFrame(animRef.current.raf);
    };
  }, []);

  function kickLoop() {
    const S = animRef.current;
    if (S.raf) return;
    S.lastMs = Date.now();

    const step = () => {
      const now = Date.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - S.lastMs) / 1000));
      S.lastMs = now;
      S.clock += dt;

      // Smoothly move liquid level toward target
      S.level += (S.target - S.level) * Math.min(1, 0.14 * (dt * 60));

      // Wave spring physics
      for (let i = 0; i < N; i++) {
        S.v[i] += -0.025 * S.h[i] * (dt * 60);
        S.v[i] *= Math.pow(0.955, dt * 60);
        S.h[i] += S.v[i] * (dt * 60);
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < N; i++) {
          if (i > 0) S.h[i - 1] += 0.18 * (S.h[i] - S.h[i - 1]);
          if (i < N - 1) S.h[i + 1] += 0.18 * (S.h[i] - S.h[i + 1]);
        }
      }

      // Pouring stream + bubble spawning
      if (S.pourT >= 0) {
        S.pourT += dt / S.pourDur;
        if (S.pourT < 0.72) {
          const idx = Math.floor(N * 0.56);
          S.v[idx] -= 0.42 * (dt * 60);
          if (S.bubbles.length < 14 && Math.random() < 0.45) {
            const surfY = floor - S.level * full;
            const rSpan = Math.max(6, rxAt(surfY) * 0.55);
            S.bubbles.push({
              x: cx + (Math.random() - 0.5) * rSpan,
              y: surfY + 4 + Math.random() * 8,
              r: 1.2 + Math.random() * 1.8,
              vy: 28 + Math.random() * 24,
              ph: Math.random() * Math.PI * 2,
              a: 0.75,
            });
          }
        }
        if (S.pourT >= 1) S.pourT = -1;
      }

      // Rise bubbles
      const surfY = floor - S.level * full;
      for (let i = S.bubbles.length - 1; i >= 0; i--) {
        const bb = S.bubbles[i];
        bb.y -= bb.vy * dt;
        bb.x += Math.sin(S.clock * 7 + bb.ph) * 0.35;
        bb.a -= 0.85 * dt;
        if (bb.y < surfY - 2 || bb.y > floor || bb.a <= 0.05) {
          S.bubbles.splice(i, 1);
        }
      }

      if (S.glow >= 0) {
        S.glow += dt * 1.2;
        if (S.glow >= 1) S.glow = -1;
      }

      setTick((t) => (t + 1) % 100000);

      let energy = Math.abs(S.target - S.level) * 80;
      for (let i = 0; i < N; i++) {
        energy += Math.abs(S.h[i]) + Math.abs(S.v[i]);
      }
      if (S.pourT >= 0 || S.glow >= 0 || S.bubbles.length > 0 || energy > 0.12) {
        S.raf = requestAnimationFrame(step);
      } else {
        S.level = S.target;
        S.h.fill(0);
        S.v.fill(0);
        S.raf = 0;
        setTick((t) => (t + 1) % 100000);
      }
    };

    S.raf = requestAnimationFrame(step);
  }

  const S = animRef.current;
  const level = S.level;
  const baseSurfY = floor - level * full;
  const showWater = level > 0.004;

  // Build cavity clip path & glass outline
  const innerPath = `M ${cx - a + 2} ${top} L ${cx - b + 2} ${floor} Q ${cx} ${floor + ry * 0.8} ${cx + b - 2} ${floor} L ${cx + a - 2} ${top} Z`;
  const outerPath = `M ${cx - a} ${top} L ${cx - b} ${bot} Q ${cx} ${bot + ry * 0.9} ${cx + b} ${bot} L ${cx + a} ${top}`;

  // Build dynamic wave meniscus path across surface width
  let waveD = "";
  let fillD = "";
  if (showWater) {
    const rw = rxAt(baseSurfY) - 1.5;
    const pts: string[] = [];
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const px = cx - rw + f * 2 * rw;
      const py = baseSurfY + S.h[i] * 2.4 + Math.sin(f * Math.PI) * (ry * 0.28);
      pts.push(`${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    waveD = pts.join(" ");
    fillD = `${waveD} L ${cx + b} ${bot + ry} L ${cx - b} ${bot + ry} Z`;
  }

  // Pouring stream path when pouring
  const pouring = S.pourT >= 0 && S.pourT < 0.82;
  const streamAlpha = pouring ? (S.pourT > 0.62 ? (0.82 - S.pourT) / 0.2 : 1) : 0;
  const streamEndY = showWater ? baseSurfY + 2 : floor;
  const streamStartX = cx + a * 0.52;
  const streamEndX = cx + 4;
  const streamStartY = pouring && S.pourT < 0.14 ? (S.pourT / 0.14) * 6 : 2;
  const curTipY =
    pouring && S.pourT < 0.18
      ? streamStartY + (S.pourT / 0.18) * (streamEndY - streamStartY)
      : streamEndY;

  const rimStroke = isDark ? "rgba(255,255,255,0.34)" : "rgba(120,113,108,0.42)";
  const wallStroke = isDark ? "rgba(255,255,255,0.28)" : "rgba(120,113,108,0.36)";
  const glowOpacity = S.glow >= 0 ? Math.sin(S.glow * Math.PI) * 0.55 : clamped >= 1 ? 0.28 : 0;

  return (
    <Pressable
      onPress={onPourClick}
      accessibilityRole="button"
      accessibilityLabel="Pour water"
      style={{ width, height }}
      className="items-center justify-center active:scale-95"
    >
      <View style={{ width, height }}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <ClipPath id="mob-glass-clip">
              <Path d={innerPath} />
            </ClipPath>
            <LinearGradient id="mob-water-grad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#38bdf8" stopOpacity="0.92" />
              <Stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.88" />
              <Stop offset="100%" stopColor="#0369a1" stopOpacity="0.95" />
            </LinearGradient>
            <LinearGradient id="mob-glass-tint" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#ffffff" stopOpacity={isDark ? "0.10" : "0.28"} />
              <Stop offset="25%" stopColor="#ffffff" stopOpacity="0.02" />
              <Stop offset="85%" stopColor="#ffffff" stopOpacity="0.04" />
              <Stop offset="100%" stopColor="#ffffff" stopOpacity={isDark ? "0.12" : "0.24"} />
            </LinearGradient>
          </Defs>

          {/* Celebratory orange halo behind glass when target reached */}
          {glowOpacity > 0.02 && (
            <Ellipse
              cx={cx}
              cy={top + (bot - top) * 0.52}
              rx={a + 8}
              ry={(bot - top) * 0.46}
              fill="rgba(234, 88, 12, 0.14)"
              stroke="#ff9100"
              strokeWidth={2}
              opacity={glowOpacity}
            />
          )}

          {/* Glass body interior tint */}
          <Path d={innerPath} fill="url(#mob-glass-tint)" />

          {/* Back rim curve */}
          <Path
            d={`M ${cx - a} ${top} Q ${cx} ${top - ry * 0.72} ${cx + a} ${top}`}
            fill="none"
            stroke={rimStroke}
            strokeOpacity={0.5}
            strokeWidth={1.2}
          />

          {/* Clipped Water Body + Meniscus + Rising Bubbles */}
          {showWater && (
            <Rect x={0} y={0} width={0} height={0} opacity={0} />
          )}
          {showWater && (
            <>
              <Path d={fillD} fill="url(#mob-water-grad)" clipPath="url(#mob-glass-clip)" />
              <Path
                d={waveD}
                fill="none"
                stroke="#bae6fd"
                strokeWidth={2.1}
                strokeOpacity={0.9}
                clipPath="url(#mob-glass-clip)"
              />
              {S.bubbles.map((bb, idx) => (
                <Circle
                  key={idx}
                  cx={bb.x}
                  cy={bb.y}
                  r={bb.r}
                  fill="#e0f2fe"
                  opacity={bb.a}
                />
              ))}
            </>
          )}

          {/* Thick bottom glass base */}
          <Path
            d={`M ${cx - b + 1} ${floor} Q ${cx} ${floor + ry * 0.72} ${cx + b - 1} ${floor} L ${cx + b} ${bot} Q ${cx} ${bot + ry * 0.85} ${cx - b} ${bot} Z`}
            fill={isDark ? "rgba(255,255,255,0.08)" : "rgba(234,88,12,0.06)"}
          />

          {/* Subtle quarter measurement marks */}
          {[0.25, 0.5, 0.75].map((q) => {
            const my = floor - q * full;
            const mr = rxAt(my) - 3;
            return (
              <Path
                key={q}
                d={`M ${cx + mr - 5} ${my} L ${cx + mr} ${my}`}
                stroke={rimStroke}
                strokeWidth={1}
                strokeOpacity={0.55}
              />
            );
          })}

          {/* Pouring water stream */}
          {pouring && streamAlpha > 0.02 && (
            <>
              <Path
                d={`M ${streamStartX} ${streamStartY} Q ${streamStartX - 8} ${(streamStartY + curTipY) * 0.5} ${streamEndX} ${curTipY}`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={streamAlpha * 0.88}
              />
              <Path
                d={`M ${streamStartX - 0.6} ${streamStartY} Q ${streamStartX - 8.6} ${(streamStartY + curTipY) * 0.5} ${streamEndX - 0.5} ${curTipY}`}
                fill="none"
                stroke="#e0f2fe"
                strokeWidth={1.4}
                strokeLinecap="round"
                opacity={streamAlpha * 0.9}
              />
              {S.pourT > 0.16 && (
                <Ellipse
                  cx={streamEndX}
                  cy={curTipY}
                  rx={4 + (S.pourT - 0.16) * 14}
                  ry={2 + (S.pourT - 0.16) * 3}
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth={1.2}
                  opacity={Math.max(0, 0.75 - (S.pourT - 0.16))}
                />
              )}
            </>
          )}

          {/* Outer Glass Rim & Silhouette + Specular Highlight */}
          <Path d={outerPath} fill="none" stroke={wallStroke} strokeWidth={1.8} />
          <Path
            d={`M ${cx - a} ${top} Q ${cx} ${top + ry * 0.78} ${cx + a} ${top}`}
            fill="none"
            stroke={rimStroke}
            strokeWidth={1.8}
          />
          <Path
            d={`M ${cx - a + 6} ${top + 9} L ${cx - b + 5} ${floor - 6}`}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={isDark ? 0.16 : 0.45}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </Pressable>
  );
}
