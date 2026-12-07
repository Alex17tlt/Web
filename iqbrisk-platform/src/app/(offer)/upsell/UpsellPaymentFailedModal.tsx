"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type Props = {
  trial?: string;
};

export function UpsellPaymentFailedModal({ trial }: Props) {
  const t = useTranslations("upsell");
  const [open, setOpen] = useState(true);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function close() {
    setOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      window.history.replaceState({}, "", url.toString());
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-failed-title"
      onClick={close}
      className="iq-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="iq-pop card relative w-full max-w-sm p-6 text-center"
      >
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/40">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-red-600 dark:text-red-400"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M15 9l-6 6M9 9l6 6" />
          </svg>
        </div>

        <h2 id="payment-failed-title" className="mt-4 text-xl font-extrabold text-foreground">
          {t("paymentFailedTitle")}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          {t("paymentFailedBody")}
        </p>

        <button
          type="button"
          onClick={close}
          className="btn btn-primary btn-block mt-6"
        >
          {t("paymentFailedClose")}
        </button>
      </div>
    </div>
  );
}
