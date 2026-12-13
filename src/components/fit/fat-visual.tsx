import type { CSSProperties } from "react";

import type { FatState } from "@/lib/calories";
import { cn } from "@/lib/utils";

const TONE: Record<FatState, string> = {
  deficit: "text-loss",
  surplus: "text-surplus",
  even: "text-neutral-state",
  empty: "text-neutral-state",
};

const PARTICLES = [
  { x: 62, y: 150, dx: -46, dy: -30, delay: 0 },
  { x: 138, y: 146, dx: 46, dy: -26, delay: 0.5 },
  { x: 76, y: 132, dx: -52, dy: 10, delay: 1 },
  { x: 124, y: 160, dx: 52, dy: 16, delay: 1.5 },
  { x: 92, y: 140, dx: -30, dy: 44, delay: 0.8 },
  { x: 110, y: 152, dx: 34, dy: 46, delay: 2 },
];

/**
 * Body figure whose waist slims on a deficit and widens on a surplus.
 * `balance` is calories against daily needs: negative = deficit.
 */
export function FatVisual({
  state,
  balance,
  className,
}: {
  state: FatState;
  balance: number;
  className?: string;
}) {
  const active = state === "deficit" || state === "surplus";
  const intensity = active ? Math.max(-1, Math.min(1, balance / 1000)) : 0;
  const w = 31 + intensity * (intensity > 0 ? 17 : 9);
  const sh = 44;
  const hip = 34 + (w - 31) * 0.5;
  const c = 100;
  const torso = `M ${c - sh} 84 C ${c - sh} 70, ${c + sh} 70, ${c + sh} 84 C ${c + sh + 2} 116, ${c + w} 126, ${c + w} 150 C ${c + w} 170, ${c + hip} 172, ${c + hip} 192 L ${c - hip} 192 C ${c - hip} 172, ${c - w} 170, ${c - w} 150 C ${c - w} 126, ${c - sh - 2} 116, ${c - sh} 84 Z`;
  const limb = 14 + (w - 31) * 0.25;
  const strong = state === "surplus" && balance > 500;

  return (
    <svg
      viewBox="0 0 200 270"
      role="img"
      aria-label={
        state === "deficit"
          ? "Figure slimming down: calorie deficit"
          : state === "surplus"
            ? "Figure filling out: calorie surplus"
            : "Figure at rest"
      }
      className={cn(TONE[state], strong && "text-surplus-strong", className)}
    >
      <circle cx="100" cy="140" r="92" fill="currentColor" className="fat-glow" opacity="0.3" />
      <circle cx="100" cy="140" r="84" className="fill-background" opacity="0.8" />

      <g className="stroke-foreground/25" strokeLinecap="round" fill="none">
        <path
          className="fat-shape"
          d={`M ${c - sh + 2} 92 L ${c - sh - 16} 162`}
          strokeWidth={limb}
        />
        <path
          className="fat-shape"
          d={`M ${c + sh - 2} 92 L ${c + sh + 16} 162`}
          strokeWidth={limb}
        />
        <path className="fat-shape" d={`M ${c - 17} 196 L ${c - 21} 252`} strokeWidth={limb + 8} />
        <path className="fat-shape" d={`M ${c + 17} 196 L ${c + 21} 252`} strokeWidth={limb + 8} />
      </g>
      <circle cx="100" cy="42" r="22" className="fill-foreground/25" />
      <rect x="92" y="60" width="16" height="16" rx="6" className="fill-foreground/25" />
      <path
        className="fat-shape fill-secondary"
        d={torso}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <ellipse
        className="fat-shape"
        cx="100"
        cy="150"
        rx={w * 0.72}
        ry="24"
        fill="currentColor"
        opacity={active ? 0.38 : 0.12}
      />

      {active &&
        PARTICLES.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={i % 2 === 0 ? 4 : 3}
            fill="currentColor"
            className={cn(
              "fat-particle",
              state === "deficit" ? "fat-particle-rise" : "fat-particle-gather",
            )}
            style={
              {
                animationDelay: `${p.delay}s`,
                "--dx": `${p.dx}px`,
                "--dy": `${p.dy}px`,
              } as CSSProperties
            }
          />
        ))}
    </svg>
  );
}
