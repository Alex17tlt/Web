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
        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold leading-none transition-colors ${
          open
            ? "border-brand bg-brand text-white"
            : "border-brand/30 bg-brand/10 text-brand hover:border-brand/60 hover:bg-brand/20"
        }`}
      >
        <svg aria-hidden className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 11v6" />
          <circle cx="12" cy="7.5" r="0.6" fill="currentColor" />
        </svg>
        Детали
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
