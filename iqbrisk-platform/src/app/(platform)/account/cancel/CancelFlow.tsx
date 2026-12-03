"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import posthog from "posthog-js";
import { CANCEL_REASONS, type CancelReason } from "@/lib/cancel";
import { acceptRetentionOffer, confirmCancellation } from "./actions";

type Offer = { monthly: string; total: string; months: number } | null;
type Step = "reason" | "feedback" | "offer";
type Props = { accessUntil: string; offer: Offer; supportEmail: string };

export function CancelFlow({ accessUntil, offer, supportEmail }: Props) {
  const t = useTranslations("cancel");
  const steps: Step[] = offer ? ["reason", "feedback", "offer"] : ["reason", "feedback"];
  const [step, setStep] = useState<Step>("reason");
  const [reason, setReason] = useState<CancelReason>();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState(false);
  const [pendingKind, setPendingKind] = useState<"cancel" | "keep" | null>(null);
  const [pending, startTransition] = useTransition();

  const index = steps.indexOf(step);
  const nextStep = steps[index + 1];
  const prevStep = steps[index - 1];

  function goTo(next: Step) {
    setError(false);
    setStep(next);
  }

  function run(
    kind: "cancel" | "keep",
    event: "subscription_canceled" | "retention_offer_accepted",
    properties: Record<string, boolean | CancelReason | undefined>,
    action: () => Promise<{ error: true } | undefined>,
  ) {
    setError(false);
    setPendingKind(kind);
    startTransition(async () => {
      const res = await action();
      if (res?.error) {
        setError(true);
        setPendingKind(null);
      } else {
        posthog.capture(event, properties);
      }
    });
  }

  const cancelNow = (shown: boolean) =>
    run("cancel", "subscription_canceled", { cancellation_reason: reason, retention_offer_shown: shown }, () =>
      confirmCancellation({ reason, feedback, offerShown: shown }),
    );
  const keepWithOffer = () =>
    run("keep", "retention_offer_accepted", { cancellation_reason: reason }, () => acceptRetentionOffer({ reason, feedback }));

  return (
    <div className="mx-auto max-w-2xl">
      <span className="eyebrow">{t("title")}</span>

      <div className="card card-glow mt-4 p-6 md:p-8">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">
          {t("stepOf", { current: index + 1, total: steps.length })}
        </p>
        <div className="track mt-3">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${((index + 1) / steps.length) * 100}%`,
              background: "linear-gradient(90deg, var(--iq-primary), var(--iq-accent))",
            }}
          />
        </div>

        {step === "reason" && (
          <section className="mt-6">
            <h1 className="text-2xl font-extrabold">{t("reason.title")}</h1>
            <p className="mt-2 text-muted">{t("reason.subtitle")}</p>
            <div className="mt-6 grid gap-3">
              {CANCEL_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    reason === r ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2"
                  }`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-brand"
                  />
                  <span className="font-semibold">{t(`reason.options.${r}`)}</span>
                </label>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {nextStep && (
                <button type="button" onClick={() => nextStep && goTo(nextStep)} className="btn btn-primary">
                  {t("continue")}
                </button>
              )}
              <button type="button" onClick={() => goTo(offer ? "offer" : "feedback")} className="btn btn-secondary">
                {t("skip")}
              </button>
            </div>
          </section>
        )}

        {step === "feedback" && (
          <section className="mt-6">
            <h1 className="text-2xl font-extrabold">{t("feedback.title")}</h1>
            <p className="mt-2 text-muted">{t("feedback.subtitle")}</p>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder={t("feedback.placeholder")}
              className="input mt-6 min-h-32 py-3"
            />
            <div className="mt-8 flex flex-wrap gap-3">
              {offer && nextStep ? (
                <button type="button" onClick={() => nextStep && goTo(nextStep)} className="btn btn-primary">
                  {t("continue")}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => cancelNow(false)}
                  className="btn bg-danger text-white"
                >
                  {pending && pendingKind === "cancel" ? t("confirm.working") : t("confirm.button")}
                </button>
              )}
              {prevStep && (
                <button type="button" disabled={pending} onClick={() => prevStep && goTo(prevStep)} className="btn btn-ghost">
                  {t("back")}
                </button>
              )}
            </div>
            {!offer && <p className="mt-4 text-sm text-muted">{t("confirm.body", { date: accessUntil })}</p>}
          </section>
        )}

        {step === "offer" && offer && (
          <section className="mt-6 text-center">
            <h1 className="text-2xl font-extrabold">{t("offer.title")}</h1>
            <p className="mt-6 text-4xl font-extrabold text-brand">{t("offer.headline", { monthly: offer.monthly })}</p>
            <p className="mx-auto mt-4 max-w-md text-muted">
              {t("offer.body", { monthly: offer.monthly, total: offer.total, months: offer.months })}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" disabled={pending} onClick={keepWithOffer} className="btn btn-primary">
                {t("offer.accept")}
              </button>
              <button type="button" disabled={pending} onClick={() => cancelNow(true)} className="btn btn-secondary">
                {pending && pendingKind === "cancel" ? t("confirm.working") : t("offer.decline")}
              </button>
            </div>
          </section>
        )}

        {error && <p className="notice mt-6 bg-red-50 text-red-800">{t("error", { email: supportEmail })}</p>}
      </div>

      <div className="mt-6 text-center">
        <Link href="/dashboard" className="text-sm font-semibold text-muted hover:text-ink">
          {t("keep")}
        </Link>
      </div>
    </div>
  );
}
