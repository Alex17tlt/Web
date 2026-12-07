"use client";

import { useEffect, useRef, useTransition } from "react";
import { useTranslations } from "next-intl";
import { continueToLogin } from "./actions";

type Props = {
  fbclid?: string;
};

export function UpsellPaymentFailedModal({ fbclid }: Props) {
  const t = useTranslations("upsell");
  const [pending, startTransition] = useTransition();
  const submittedRef = useRef(false);

  function proceed() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    startTransition(async () => {
      await continueToLogin(fbclid);
    });
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      proceed();
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-failed-title"
      className="iq-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="iq-pop card relative w-full max-w-sm p-6 text-center"
      >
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
          disabled={pending}
          onClick={proceed}
          className="btn btn-primary btn-block mt-6"
        >
          {t("paymentFailedContinue")}
        </button>
      </div>
    </div>
  );
}
