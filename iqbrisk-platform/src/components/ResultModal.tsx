"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markResultSeen } from "@/app/(platform)/dashboard/actions";
import { ScoreRing } from "./ScoreRing";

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
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost">
        {triggerLabel}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={close}
          className="iq-fade fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/55 p-4 backdrop-blur-sm"
        >
          <div onClick={(e) => e.stopPropagation()} className="iq-pop card card-glow w-full max-w-md p-8 text-center">
            <span className="eyebrow">{t("title")}</span>
            <p className="mt-5 text-sm font-semibold text-muted">{t("subtitle")}</p>
            <div className="mt-4 flex justify-center">
              <ScoreRing value={iq} fill={percentile} size={184} />
            </div>
            <p className="mt-5 font-semibold">{t("percentile", { percentile })}</p>
            <div className="mt-8 grid gap-3">
              <a href={certificateUrl} className="btn btn-primary btn-block">
                {t("download")}
              </a>
              <button type="button" onClick={share} className="btn btn-secondary btn-block">
                {copied ? t("copied") : t("share")}
              </button>
            </div>
            <button type="button" onClick={close} className="mt-5 text-sm font-semibold text-muted hover:text-ink">
              {t("close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}