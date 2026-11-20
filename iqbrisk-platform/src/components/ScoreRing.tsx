import type { CSSProperties } from "react";

/** Circular score badge. `fill` (0–100) sets how much of the ring is colored; we pass the percentile. */
export function ScoreRing({ value, fill, size = 168 }: { value: number; fill: number; size?: number }) {
  const style = { "--p": Math.max(0, Math.min(100, fill)), width: size, height: size } as CSSProperties;
  return (
    <div className="score-ring" style={style}>
      <strong style={{ fontSize: Math.round(size * 0.3) }}>{value}</strong>
    </div>
  );
}