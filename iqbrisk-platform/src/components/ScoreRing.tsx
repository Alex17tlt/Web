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
  marker,
  markerLabel,
}: {
  value: number;
  fill: number;
  size?: number;
  animate?: boolean;
  /** 0–100 position of a small tick on the ring, e.g. where the member started. */
  marker?: number;
  markerLabel?: string;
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
      {marker !== undefined && (
        <span
          className="pointer-events-none absolute inset-0"
          style={{ transform: `rotate(${Math.max(0, Math.min(100, marker)) * 3.6}deg)` }}
          title={markerLabel}
          aria-hidden="true"
        >
          <i className="absolute left-1/2 top-0 h-[13%] w-[4px] -translate-x-1/2 rounded-full bg-ink shadow-[0_0_0_2px_var(--iq-surface)]" />
        </span>
      )}
    </div>
  );
}
