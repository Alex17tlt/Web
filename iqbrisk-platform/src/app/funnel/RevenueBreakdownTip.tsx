"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { placePaymentTip } from "./PaymentIssuesTip";

type Box = ReturnType<typeof placePaymentTip>;

/** Small "i" button that opens a click-to-toggle info tile; closes on outside click or Escape. */
export function RevenueBreakdownTip({ label, children }: { label: string; children: ReactNode }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setBox(null);
      return;
    }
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

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="inline-flex">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold italic leading-none transition-colors ${
          open ? "bg-brand text-white" : "bg-surface-3 text-muted hover:bg-brand/15 hover:text-brand"
        }`}
      >
        i
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={label}
            style={{
              position: "fixed",
              top: box?.top ?? 0,
              left: box?.left ?? 0,
              width: box?.width ?? 320,
              maxHeight: box?.maxHeight,
              opacity: box ? 1 : 0,
              transform: box ? "translateY(0) scale(1)" : "translateY(-4px) scale(0.98)",
              transition: "opacity 150ms ease-out, transform 150ms ease-out",
            }}
            className="z-50 overflow-y-auto rounded-2xl border border-line bg-surface p-4 text-left text-xs font-normal normal-case tracking-normal shadow-lg"
          >
            {children}
          </div>,
          document.body,
        )}
    </span>
  );
}
