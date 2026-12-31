import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/theme";

interface Props {
  fraction: number; // 0..1
  pourSignal: number; // increment whenever water is poured to trigger stream + splash
  celebrateSignal?: number; // increment when daily target is newly hit
  onPourClick?: () => void;
  className?: string;
  title?: string;
}

const N = 46;
const STEP = 1000 / 60;
const K = 0.018;
const SPREAD = 0.22;
const DAMP = 0.034;

export function WaterGlass({
  fraction,
  pourSignal,
  celebrateSignal = 0,
  onPourClick,
  className = "h-44 w-32",
  title = "Tap to pour a glass of water",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const stateRef = useRef<{
    target: number;
    level: number;
    h: Float32Array;
    v: Float32Array;
    pour: { t: number; dur: number; x: number } | null;
    bubbles: { x: number; y: number; r: number; vy: number; ph: number; a: number }[];
    glow: number;
    spawn: number;
    clock: number;
    acc: number;
    last: number;
    raf: number;
    W: number;
    H: number;
    dpr: number;
    isDark: boolean;
    g: {
      cx: number;
      a: number;
      b: number;
      top: number;
      bot: number;
      wall: number;
      floor: number;
      ry: number;
      rc: number;
      s: number;
      full: number;
    } | null;
  }>({
    target: Math.max(0, Math.min(1, fraction)),
    level: Math.max(0, Math.min(1, fraction)),
    h: new Float32Array(N),
    v: new Float32Array(N),
    pour: null,
    bubbles: [],
    glow: -1,
    spawn: 0,
    clock: 0,
    acc: 0,
    last: 0,
    raf: 0,
    W: 0,
    H: 0,
    dpr: 1,
    isDark,
    g: null,
  });

  stateRef.current.isDark = isDark;

  const drawRef = useRef<() => void>(() => {});
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const S = stateRef.current;
    const calm =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function measure() {
      if (!c) return false;
      const w = c.clientWidth;
      const hh = c.clientHeight;
      if (!w || !hh) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === S.W && hh === S.H && c.width === Math.round(w * dpr)) return true;
      S.W = w;
      S.H = hh;
      S.dpr = dpr;
      c.width = Math.round(w * dpr);
      c.height = Math.round(hh * dpr);
      const a = w * 0.4;
      const b = w * 0.305;
      const top = hh * 0.085;
      const bot = hh * 0.955;
      const floor = bot - hh * 0.07;
      S.g = {
        cx: w / 2,
        a,
        b,
        top,
        bot,
        wall: Math.max(1.5, w * 0.02),
        floor,
        ry: w * 0.034,
        rc: w * 0.09,
        s: w / 160,
        full: top + (floor - top) * 0.11,
      };
      return true;
    }

    function half(y: number) {
      const g = S.g!;
      return g.b + (g.a - g.b) * ((g.bot - y) / (g.bot - g.top));
    }
    function inner(y: number) {
      return half(y) - S.g!.wall;
    }
    function surfaceY(l: number) {
      const g = S.g!;
      return g.floor - Math.max(0, Math.min(1, l)) * (g.floor - g.full);
    }

    function cavity() {
      const g = S.g!;
      const x = ctx!;
      const t = g.top - g.ry;
      const f = g.floor;
      const wi = inner(f);
      const r = g.rc * 0.72;
      x.beginPath();
      x.moveTo(g.cx - inner(t), t);
      x.lineTo(g.cx - inner(f - r), f - r);
      x.quadraticCurveTo(g.cx - wi, f + g.ry * 0.5, g.cx - wi + r, f + g.ry * 0.55);
      x.quadraticCurveTo(g.cx, f + g.ry * 0.95, g.cx + wi - r, f + g.ry * 0.55);
      x.quadraticCurveTo(g.cx + wi, f + g.ry * 0.5, g.cx + inner(f - r), f - r);
      x.lineTo(g.cx + inner(t), t);
      x.closePath();
    }

    function curve(pts: [number, number][], start: boolean) {
      const x = ctx!;
      if (start) x.moveTo(pts[0][0], pts[0][1]);
      else x.lineTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      x.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    }

    function draw() {
      if (!S.g || !ctx) return;
      const g = S.g;
      const x = ctx;
      const W = S.W;
      const H = S.H;
      const ys = surfaceY(S.level);
      const cx = g.cx;
      const glassStroke = S.isDark ? "rgba(255,255,255," : "rgba(120,113,108,";
      const glassSpecular = S.isDark ? "rgba(255,255,255," : "rgba(255,255,255,";

      x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      x.lineCap = "round";
      x.lineJoin = "round";

      // Back rim
      x.beginPath();
      x.ellipse(cx, g.top, g.a, g.ry, 0, Math.PI, Math.PI * 2);
      x.strokeStyle = glassStroke + (S.isDark ? ".26)" : ".30)");
      x.lineWidth = 1;
      x.stroke();

      // Pouring stream
      if (S.pour) {
        const p = Math.min(1, S.pour.t / 140);
        const q = Math.max(0, 1 - Math.max(0, S.pour.t - S.pour.dur + 160) / 160);
        const sw = W * 0.036 * q;
        const sx = S.pour.x;
        const y0 = -4;
        const y1 = y0 + (ys + 6 - y0) * p;
        const wob = Math.sin(S.clock / 70) * W * 0.004;

        const gr = x.createLinearGradient(sx - sw / 2, 0, sx + sw / 2, 0);
        gr.addColorStop(0, "rgba(147, 197, 253, 0.85)");
        gr.addColorStop(0.35, "rgba(56, 189, 248, 0.55)");
        gr.addColorStop(0.72, "rgba(14, 165, 233, 0.45)");
        gr.addColorStop(1, "rgba(147, 197, 253, 0.78)");
        x.beginPath();
        x.moveTo(sx - sw / 2, y0);
        x.quadraticCurveTo(sx - sw * 0.4 + wob, (y0 + y1) / 2, sx - sw * 0.27, y1);
        x.lineTo(sx + sw * 0.27, y1);
        x.quadraticCurveTo(sx + sw * 0.4 + wob, (y0 + y1) / 2, sx + sw / 2, y0);
        x.closePath();
        x.fillStyle = gr;
        x.fill();

        if (q > 0.2) {
          x.beginPath();
          x.moveTo(sx - sw * 0.2, y0);
          x.quadraticCurveTo(sx - sw * 0.16 + wob, (y0 + y1) / 2, sx - sw * 0.1, y1);
          x.strokeStyle = `rgba(255,255,255,${0.6 * q})`;
          x.lineWidth = Math.max(0.8, sw * 0.14);
          x.stroke();
        }
      }

      // Water body
      if (S.level > 0.003) {
        const lw = inner(ys) + 3;
        const front: [number, number][] = [];
        const back: [number, number][] = [];
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1);
          const bow = Math.sin(Math.PI * u) * g.ry * (lw / g.a);
          const off = S.h[i] * g.s + Math.pow(Math.abs(u - 0.5) * 2, 7) * g.s * 2.4;
          front.push([cx - lw + 2 * lw * u, ys + bow * 0.9 - off]);
          back.push([cx - lw + 2 * lw * u, ys - bow * 0.9 - off * 0.45]);
        }

        x.save();
        cavity();
        x.clip();

        x.beginPath();
        curve(front, true);
        x.lineTo(cx + lw, g.bot);
        x.lineTo(cx - lw, g.bot);
        x.closePath();

        let gr = x.createLinearGradient(0, ys, 0, g.floor + g.ry);
        gr.addColorStop(0, "rgba(56, 189, 248, 0.86)");
        gr.addColorStop(0.55, "rgba(14, 165, 233, 0.72)");
        gr.addColorStop(1, "rgba(2, 132, 199, 0.92)");
        x.fillStyle = gr;
        x.fill();

        gr = x.createLinearGradient(cx - lw, 0, cx + lw, 0);
        gr.addColorStop(0, "rgba(255,255,255,.26)");
        gr.addColorStop(0.22, "rgba(255,255,255,0)");
        gr.addColorStop(0.7, "rgba(12,74,110,0)");
        gr.addColorStop(1, "rgba(12,74,110,.26)");
        x.fillStyle = gr;
        x.fill();

        if (S.glow >= 0) {
          const e = Math.sin(Math.PI * S.glow);
          const rad = H * (0.25 + S.glow * 0.9);
          gr = x.createRadialGradient(cx, g.floor, 0, cx, g.floor, rad);
          gr.addColorStop(0, `rgba(234, 88, 12, ${0.55 * e})`);
          gr.addColorStop(0.7, `rgba(255, 145, 0, ${0.28 * e})`);
          gr.addColorStop(1, "rgba(255, 145, 0, 0)");
          x.globalCompositeOperation = "lighter";
          x.fillStyle = gr;
          x.fill();
          x.globalCompositeOperation = "source-over";
        }

        // Bubbles
        for (const bb of S.bubbles) {
          x.beginPath();
          x.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
          x.fillStyle = `rgba(255,255,255,${0.18 * bb.a})`;
          x.fill();
          x.strokeStyle = `rgba(255,255,255,${0.6 * bb.a})`;
          x.lineWidth = 0.8;
          x.stroke();
        }

        // Top meniscus plane
        x.beginPath();
        curve(front, true);
        curve(back.slice().reverse(), false);
        x.closePath();
        gr = x.createLinearGradient(cx - lw, 0, cx + lw, 0);
        gr.addColorStop(0, "rgba(186, 230, 253, 0.95)");
        gr.addColorStop(0.55, "rgba(125, 211, 252, 0.65)");
        gr.addColorStop(1, "rgba(186, 230, 253, 0.8)");
        x.fillStyle = gr;
        x.fill();

        x.beginPath();
        curve(back, true);
        x.strokeStyle = "rgba(255,255,255,.35)";
        x.lineWidth = 0.8;
        x.stroke();

        // Splash ripple rings
        if (S.pour && S.pour.t > 140 && S.pour.t < S.pour.dur - 100) {
          for (let i = 0; i < 2; i++) {
            const ph = ((S.clock + i * 170) % 340) / 340;
            x.beginPath();
            x.ellipse(
              S.pour.x,
              ys - S.h[Math.round(N / 2)] * g.s * 0.5,
              W * (0.02 + ph * 0.085),
              g.ry * (0.12 + ph * 0.42),
              0,
              0,
              Math.PI * 2
            );
            x.strokeStyle = `rgba(255,255,255,${0.62 * (1 - ph)})`;
            x.lineWidth = 1;
            x.stroke();
          }
        }

        x.beginPath();
        curve(front, true);
        x.strokeStyle =
          S.glow >= 0
            ? "rgba(234, 88, 12, 0.9)"
            : "rgba(255,255,255,.85)";
        x.lineWidth = 1.3;
        x.stroke();
        x.restore();
      }

      // Outer glass tumbler walls
      const ti = g.top;
      const bo = g.bot;
      const r = g.rc;
      x.beginPath();
      x.moveTo(cx - g.a, ti);
      x.lineTo(cx - half(bo - r), bo - r);
      x.quadraticCurveTo(cx - g.b, bo + g.ry * 0.3, cx - g.b + r, bo + g.ry * 0.38);
      x.quadraticCurveTo(cx, bo + g.ry * 0.8, cx + g.b - r, bo + g.ry * 0.38);
      x.quadraticCurveTo(cx + g.b, bo + g.ry * 0.3, cx + half(bo - r), bo - r);
      x.lineTo(cx + g.a, ti);
      let gr = x.createLinearGradient(cx - g.a, 0, cx + g.a, 0);
      gr.addColorStop(0, glassStroke + (S.isDark ? ".72)" : ".55)"));
      gr.addColorStop(0.5, glassStroke + (S.isDark ? ".22)" : ".22)"));
      gr.addColorStop(1, glassStroke + (S.isDark ? ".48)" : ".42)"));
      x.strokeStyle = gr;
      x.lineWidth = 1.5;
      x.stroke();

      // Thick base
      const wi = inner(g.floor);
      x.beginPath();
      x.moveTo(cx - wi, g.floor - r * 0.3);
      x.quadraticCurveTo(cx - wi, g.floor + g.ry * 0.5, cx - wi + r * 0.7, g.floor + g.ry * 0.55);
      x.quadraticCurveTo(cx, g.floor + g.ry * 0.95, cx + wi - r * 0.7, g.floor + g.ry * 0.55);
      x.quadraticCurveTo(cx + wi, g.floor + g.ry * 0.5, cx + wi, g.floor - r * 0.3);
      x.strokeStyle = glassStroke + (S.isDark ? ".34)" : ".30)");
      x.lineWidth = 1;
      x.stroke();

      // Glass wall highlights
      function streak(side: number, inset: number, width: number, y0: number, y1: number, alpha: number) {
        const xa = cx + side * (half(y0) - inset);
        const xb = cx + side * (half(y1) - inset);
        const sg = x.createLinearGradient(0, y0, 0, y1);
        sg.addColorStop(0, glassSpecular + "0)");
        sg.addColorStop(0.25, glassSpecular + alpha + ")");
        sg.addColorStop(0.8, glassSpecular + alpha * 0.6 + ")");
        sg.addColorStop(1, glassSpecular + "0)");
        x.beginPath();
        x.moveTo(xa, y0);
        x.lineTo(xb, y1);
        x.strokeStyle = sg;
        x.lineWidth = width;
        x.stroke();
      }
      streak(-1, W * 0.065, W * 0.03, ti + H * 0.07, g.floor - H * 0.1, S.isDark ? 0.34 : 0.65);
      streak(-1, W * 0.115, W * 0.01, ti + H * 0.12, g.floor - H * 0.2, S.isDark ? 0.22 : 0.45);
      streak(1, W * 0.05, W * 0.012, ti + H * 0.1, g.floor - H * 0.16, S.isDark ? 0.22 : 0.45);

      // Quarter measure ticks on right wall
      for (let i = 1; i <= 4; i++) {
        const ty = surfaceY(i / 4);
        const tx = cx + inner(ty) - W * 0.012;
        x.beginPath();
        x.moveTo(tx, ty);
        x.lineTo(tx - W * (i === 4 ? 0.085 : 0.045), ty);
        x.strokeStyle = glassStroke + (i === 4 ? "0.52)" : "0.26)");
        x.lineWidth = 1;
        x.stroke();
      }

      // Front rim
      x.beginPath();
      x.ellipse(cx, ti, g.a, g.ry, 0, 0, Math.PI);
      x.strokeStyle =
        S.glow >= 0
          ? `rgba(234, 88, 12, ${0.65 + 0.3 * Math.sin(Math.PI * S.glow)})`
          : glassStroke + (S.isDark ? ".64)" : ".46)");
      x.lineWidth = 1.4;
      x.stroke();
    }

    function step() {
      S.clock += STEP;
      S.level += (S.target - S.level) * 0.08;
      if (S.pour && S.g) {
        S.pour.t += STEP;
        const ys = surfaceY(S.level);
        const lw = Math.max(8, inner(ys));
        const idx = Math.round(((S.pour.x - (S.g.cx - lw)) / (2 * lw)) * (N - 1));
        if (S.pour.t < S.pour.dur - 120) {
          for (let i = Math.max(0, idx - 4); i <= Math.min(N - 1, idx + 4); i++) {
            S.v[i] += -0.55 * Math.exp(-Math.pow(i - idx, 2) / 3) + (Math.random() - 0.5) * 0.3;
          }
          S.spawn += STEP;
          if (S.spawn > 45 && S.bubbles.length < 26 && S.level > 0.02) {
            S.spawn = 0;
            S.bubbles.push({
              x: S.pour.x + (Math.random() - 0.5) * S.W * 0.09,
              y: ys + 6 + Math.random() * Math.min(S.H * 0.16, Math.max(6, S.g.floor - ys - 6)),
              r: (0.9 + Math.random() * 2.2) * S.g.s,
              vy: 0.28 + Math.random() * 0.5,
              ph: Math.random() * 6,
              a: 1,
            });
          }
        }
        if (S.pour.t >= S.pour.dur) S.pour = null;
      }

      for (let i = 0; i < N; i++) {
        const l = S.h[i > 0 ? i - 1 : i];
        const r = S.h[i < N - 1 ? i + 1 : i];
        S.v[i] += -K * S.h[i] + SPREAD * (l + r - 2 * S.h[i]) - DAMP * S.v[i];
      }
      let mean = 0;
      for (let i = 0; i < N; i++) {
        S.h[i] += S.v[i];
        mean += S.h[i];
      }
      mean /= N;
      for (let i = 0; i < N; i++) {
        S.h[i] = Math.max(-14, Math.min(14, S.h[i] - mean * 0.2));
      }

      const ys = surfaceY(S.level);
      for (let i = S.bubbles.length - 1; i >= 0; i--) {
        const b = S.bubbles[i];
        b.y -= b.vy * (S.g?.s ?? 1);
        b.x += Math.sin(S.clock / 160 + b.ph) * 0.18;
        if (b.y - b.r < ys + 3) b.a -= 0.2;
        if (b.a <= 0) S.bubbles.splice(i, 1);
      }

      if (S.glow >= 0) {
        S.glow += STEP / 1800;
        if (S.glow >= 1) S.glow = -1;
      }
    }

    function settled() {
      if (S.pour || S.bubbles.length || S.glow >= 0 || Math.abs(S.target - S.level) > 0.0006)
        return false;
      for (let i = 0; i < N; i++) {
        if (Math.abs(S.h[i]) > 0.06 || Math.abs(S.v[i]) > 0.012) return false;
      }
      return true;
    }

    function rest() {
      S.level = S.target;
      S.pour = null;
      S.bubbles = [];
      S.glow = -1;
      S.h.fill(0);
      S.v.fill(0);
    }

    function frame(t: number) {
      S.raf = 0;
      if (!measure()) return;
      S.acc += Math.min(60, t - (S.last || t));
      S.last = t;
      while (S.acc >= STEP) {
        step();
        S.acc -= STEP;
      }
      if (settled()) {
        rest();
        draw();
        S.last = 0;
        S.acc = 0;
        return;
      }
      draw();
      S.raf = requestAnimationFrame(frame);
    }

    function kick() {
      if (!measure()) return;
      if (calm) {
        rest();
        draw();
        return;
      }
      if (!S.raf && !document.hidden) {
        S.last = 0;
        S.raf = requestAnimationFrame(frame);
      }
    }

    drawRef.current = () => {
      if (measure()) draw();
    };
    kickRef.current = kick;

    if (measure()) draw();

    const ro = new ResizeObserver(() => {
      if (measure() && !S.raf) draw();
    });
    ro.observe(c);

    return () => {
      ro.disconnect();
      if (S.raf) cancelAnimationFrame(S.raf);
      S.raf = 0;
    };
  }, []);

  // Redraw when light/dark theme changes
  useEffect(() => {
    drawRef.current();
  }, [isDark]);

  // Update target water level + trigger pour/slosh physics
  const prevSignal = useRef(pourSignal);
  const prevFrac = useRef(fraction);
  useEffect(() => {
    const S = stateRef.current;
    const clamped = Math.max(0, Math.min(1, fraction));
    const poured = pourSignal !== prevSignal.current;
    const delta = clamped - prevFrac.current;
    prevSignal.current = pourSignal;
    prevFrac.current = clamped;
    S.target = clamped;

    const dir = Math.random() < 0.5 ? -1 : 1;
    if (poured) {
      S.pour = {
        t: 0,
        dur: 720 + Math.min(600, Math.abs(delta) * 2400),
        x: (S.g?.cx ?? S.W / 2) + (S.W || 120) * 0.06 * dir,
      };
      for (let i = 0; i < N; i++) {
        S.v[i] += 1.2 * (i / (N - 1) - 0.5) * 2 * dir;
      }
      kickRef.current();
    } else if (Math.abs(delta) > 0.001) {
      for (let i = 0; i < N; i++) {
        S.v[i] += 0.8 * (i / (N - 1) - 0.5) * 2 * dir;
      }
      kickRef.current();
    } else {
      drawRef.current();
    }
  }, [fraction, pourSignal]);

  const prevCel = useRef(celebrateSignal);
  useEffect(() => {
    if (celebrateSignal !== prevCel.current) {
      prevCel.current = celebrateSignal;
      stateRef.current.glow = 0;
      kickRef.current();
    }
  }, [celebrateSignal]);

  return (
    <button
      type="button"
      onClick={onPourClick}
      title={title}
      aria-label={title}
      className={`group relative flex items-center justify-center focus:outline-none tap ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full transition-transform duration-150 group-active:scale-[0.97]"
        style={{ filter: "drop-shadow(0 0 18px rgba(56, 189, 248, 0.25))" }}
      />
    </button>
  );
}
