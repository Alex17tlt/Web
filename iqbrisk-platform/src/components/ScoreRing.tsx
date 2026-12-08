"use client";

import { useFormatter } from "next-intl";
import { useEffect, useState, type CSSProperties } from "react";

/**
 * Circular score badge with smooth entry animation.
 * `fill` (0–100) sets how much of the ring is colored (e.g. percentile).
 */
export function ScoreRing({
  value,
  fill,
  size = 168,
  animate = true,
}: {
  value: number;
  fill: number;
  size?: number;
  animate?: boolean;
}) {
  const format = useFormatter();
  const [currentValue, setCurrentValue] = useState(animate ? 0 : value);
  const [currentFill, setCurrentFill] = useState(animate ? 0 : fill);

  useEffect(() => {
    if (!animate) return;

    let frameId: number;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      frameId = requestAnimationFrame(() => {
        setCurrentValue(value);
        setCurrentFill(fill);
      });
      return () => cancelAnimationFrame(frameId);
    }

    const duration = 1100;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);

      setCurrentValue(Math.round(eased * value));
      setCurrentFill(eased * fill);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setCurrentValue(value);
        setCurrentFill(fill);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, fill, animate]);

  const style = {
    "--p": Math.max(0, Math.min(100, currentFill)),
    width: size,
    height: size,
  } as CSSProperties;

  return (
    <div className="score-ring relative select-none" style={style}>
      <strong style={{ fontSize: Math.round(size * 0.3) }}>{format.number(currentValue)}</strong>
    </div>
  );
}
