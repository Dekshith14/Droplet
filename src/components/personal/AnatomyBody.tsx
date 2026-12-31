import { useId, useState } from "react";
import {
  BACK_TRAINABLE,
  BODY_IMAGE_BOX,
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
  className?: string;
}

export function AnatomyBody({
  activeMuscles = [],
  side: controlledSide,
  onSideChange,
  onToggleMuscle,
  interactive = false,
  showToggle = false,
  className = "h-44 w-24",
}: Props) {
  const uid = useId().replace(/:/g, "");
  const [internalSide, setInternalSide] = useState<"front" | "back">("front");
  const [hovered, setHovered] = useState<MuscleId | null>(null);

  const side = controlledSide ?? internalSide;
  const setSide = (next: "front" | "back") => {
    if (onSideChange) onSideChange(next);
    else setInternalSide(next);
  };

  const activeSet = new Set(activeMuscles);
  const paths = BODY_PATHS[side];
  const trainable = side === "front" ? FRONT_TRAINABLE : BACK_TRAINABLE;
  const box = BODY_IMAGE_BOX[side];
  const baseImg = side === "front" ? "/images/body-front-base.webp" : "/images/body-back-base.webp";
  const litImg = side === "front" ? "/images/body-front-lit.webp" : "/images/body-back-lit.webp";

  return (
    <div className="relative flex flex-col items-center">
      {showToggle && (
        <div className="mb-2 inline-flex rounded-full border border-border bg-muted/60 p-0.5 text-[11px]">
          {(["front", "back"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSide(s)}
              className={`rounded-full px-3 py-1 font-medium capitalize transition-colors tap ${
                side === s
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className={`relative select-none ${className}`}>
        <svg
          viewBox={BODY_VIEWBOX[side]}
          className="h-full w-full overflow-visible"
          style={{ filter: "drop-shadow(0 10px 22px rgba(28, 25, 23, 0.25))" }}
        >
          <image
            href={baseImg}
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
          />

          {/* Lit muscles using clipped shaded sprite + Droplet Sunkissed Orange glow */}
          <defs>
            {trainable.map((m) =>
              paths[m] ? (
                <clipPath key={m} id={`${uid}-${side}-${m}`}>
                  <path d={paths[m]} />
                </clipPath>
              ) : null
            )}
          </defs>

          <g>
            {trainable.map((m) => {
              const d = paths[m];
              if (!d) return null;
              const lit = activeSet.has(m);
              const isHover = hovered === m;
              if (!lit && !isHover) return null;
              return (
                <g
                  key={m}
                  opacity={lit ? 1 : 0.42}
                  style={{
                    filter: lit
                      ? "drop-shadow(0 0 12px rgba(234, 88, 12, 0.72))"
                      : undefined,
                  }}
                >
                  <image
                    href={litImg}
                    x={box.x}
                    y={box.y}
                    width={box.width}
                    height={box.height}
                    clipPath={`url(#${uid}-${side}-${m})`}
                  />
                  <path
                    d={d}
                    fill="#ea580c"
                    fillOpacity={lit ? 0.34 : 0.18}
                    stroke="#ff9100"
                    strokeOpacity={lit ? 0.85 : 0.4}
                    strokeWidth={lit ? 3 : 2}
                  />
                </g>
              );
            })}
          </g>

          {/* Interactive hit regions */}
          {interactive && onToggleMuscle && (
            <g>
              {trainable.map((m) => {
                const d = paths[m];
                if (!d) return null;
                return (
                  <path
                    key={`hit-${m}`}
                    d={d}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(m)}
                    onMouseLeave={() => setHovered((cur) => (cur === m ? null : cur))}
                    onClick={() => onToggleMuscle(m)}
                  >
                    <title>{MUSCLE_LABELS[m]}</title>
                  </path>
                );
              })}
            </g>
          )}
        </svg>

        {interactive && hovered && (
          <div className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-primary/30 bg-card/95 px-2.5 py-0.5 text-[11px] font-medium text-primary shadow-sm">
            {MUSCLE_LABELS[hovered]}
          </div>
        )}
      </div>
    </div>
  );
}
