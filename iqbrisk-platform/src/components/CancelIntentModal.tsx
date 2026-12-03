"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import posthog from "posthog-js";
import { requestCancellationEmail } from "@/app/(platform)/account/cancel/actions";

type Step = "ask" | "sent" | "already";

/** Two-step gate on the membership card: confirm leaving, then tell them the email went out. */
export function CancelIntentModal({ supportEmail, onClose }: { supportEmail: string; onClose: () => void }) {
  const t = useTranslations("cancel");
  const [step, setStep] = useState<Step>("ask");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !pending) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, pending]);

  function leave() {
    setError(false);
    startTransition(async () => {
      const res = await requestCancellationEmail();
      if (res.status === "sent") {
        posthog.capture("cancellation_email_requested");
        setStep("sent");
      } else if (res.status === "already") setStep("already");
      else setError(true);
    });
  }

  const title =
    step === "sent" ? t("intent.sentTitle") : step === "already" ? t("intent.alreadyTitle") : t("intent.title");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-intent-title"
      onClick={() => {
        if (!pending) onClose();
      }}
      className="iq-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
    >
      <div onClick={(e) => e.stopPropagation()} className="iq-pop card w-full max-w-sm p-6">
        <h2 id="cancel-intent-title" className="text-xl font-extrabold">
          {title}
        </h2>

        {step === "ask" && (
          <>
            <p className="mt-2 text-sm text-muted">{t("intent.body")}</p>
            {error && <p className="notice mt-4 bg-red-50 text-red-800">{t("error", { email: supportEmail })}</p>}
            <button type="button" disabled={pending} onClick={leave} className="btn btn-primary btn-block mt-6">
              {pending ? t("intent.sending") : t("intent.yes")}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={onClose}
              className="mt-3 block min-h-11 w-full text-center text-sm font-semibold text-muted"
            >
              {t("intent.stay")}
            </button>
          </>
        )}

        {step === "sent" && (
          <>
            <p className="mt-2 text-sm text-muted">{t("intent.sentBody")}</p>
            <button type="button" onClick={onClose} className="btn btn-primary btn-block mt-6">
              {t("intent.close")}
            </button>
          </>
        )}

        {step === "already" && (
          <>
            <p className="mt-2 text-sm text-muted">{t("intent.alreadyBody")}</p>
            <button type="button" onClick={onClose} className="btn btn-primary btn-block mt-6">
              {t("intent.close")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
