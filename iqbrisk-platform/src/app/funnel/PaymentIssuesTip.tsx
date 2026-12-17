"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Box = { top: number; left: number; width: number; maxHeight: number };

const MARGIN = 12;
const GAP = 8;

/** Keep the payment-issue card inside the viewport, under the button when it fits, otherwise above it. */
export function placePaymentTip(
  rect: { top: number; right: number; bottom: number },
  viewport: { width: number; height: number },
  height: number,
): Box {
  const width = Math.min(320, Math.max(160, viewport.width - MARGIN * 2));
  const left = Math.min(Math.max(rect.right - width, MARGIN), viewport.width - width - MARGIN);
  const spaceBelow = viewport.height - rect.bottom - GAP - MARGIN;
  const spaceAbove = rect.top - GAP - MARGIN;
  const openAbove = height > spaceBelow && spaceAbove > spaceBelow;
  const maxHeight = Math.max(96, Math.floor(openAbove ? spaceAbove : spaceBelow));
  const shown = Math.min(height, maxHeight);
  const top = openAbove ? Math.max(MARGIN, rect.top - GAP - shown) : rect.bottom + GAP;
  return { top, left, width, maxHeight };
}

export function PaymentIssuesTip({ label, children }: { label: string; children: ReactNode }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const open = hover || pinned;

  function show() {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    setHover(true);
  }

  function hide() {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setHover(false), 160);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const button = buttonRef.current;
      const panel = panelRef.current;
      if (!button || !panel) return;
      setBox(placePaymentTip(button.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }, panel.scrollHeight));
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setPinned(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [pinned]);

  return (
    <span className="inline-flex" onMouseEnter={show} onMouseLeave={hide}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setPinned((value) => !value)}
        className="inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full bg-rose-500/15 text-xs font-black leading-none text-rose-600 dark:text-rose-400"
      >
        !
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="tooltip"
            style={{
              position: "fixed",
              top: box?.top ?? 0,
              left: box?.left ?? 0,
              width: box?.width ?? 320,
              maxHeight: box?.maxHeight,
              visibility: box ? "visible" : "hidden",
            }}
            className="z-50 overflow-y-auto rounded-2xl border border-line bg-surface p-4 text-left text-xs font-normal normal-case tracking-normal shadow-lg"
            onMouseEnter={show}
            onMouseLeave={hide}
          >
            {children}
          </div>,
          document.body,
        )}
    </span>
  );
}
