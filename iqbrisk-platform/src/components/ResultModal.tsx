"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markResultSeen } from "@/app/(platform)/dashboard/actions";

type Props = {
  iq: number;
  percentile: number;
  shareUrl: string;
  certificateUrl: string;
  openOnLoad: boolean;
  triggerLabel: string;
};

export function ResultModal({ iq, percentile, shareUrl, certificateUrl, openOnLoad, triggerLabel }: Props) {
  const t = useTranslations("result");
  const router = useRouter();
  const [open, setOpen] = useState(openOnLoad);
  const [copied, setCopied] = useState(false);

  function close() {
    setOpen(false);
    void markResultSeen();
    router.replace("/dashboard", { scroll: false });
  }

  async function share() {
    const text = t("shareText", { iq });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "IQBrisk", text, url: shareUrl });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(`${text} ${shareUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
      >
        {triggerLabel}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{t("title")}</p>
            <p className="mt-6 text-sm text-slate-500">{t("subtitle")}</p>
            <p className="text-7xl font-bold text-indigo-600">{iq}</p>
            <p className="mt-2 text-slate-600">{t("percentile", { percentile })}</p>
            <div className="mt-8 grid gap-3">
              <a href={certificateUrl} className="rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">
                {t("download")}
              </a>
              <button
                type="button"
                onClick={share}
                className="rounded-lg border border-slate-300 py-3 font-semibold hover:bg-slate-50"
              >
                {copied ? t("copied") : t("share")}
              </button>
              <button type="button" onClick={close} className="mt-2 text-sm text-slate-500 underline">
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}