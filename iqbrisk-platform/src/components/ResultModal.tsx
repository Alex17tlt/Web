"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { markResultSeen } from "@/app/(platform)/dashboard/actions";
import type { CertificateData } from "@/lib/certificate";
import { CertificatePreview } from "./CertificatePreview";

type Props = {
  cert: CertificateData;
  certificateUrl: string;
  openOnLoad: boolean;
  triggerLabel: string;
  onClosed?: () => void;
};

export function ResultModal({ cert, certificateUrl, openOnLoad, triggerLabel, onClosed }: Props) {
  const t = useTranslations("result");
  const format = useFormatter();
  const router = useRouter();
  const [open, setOpen] = useState(openOnLoad);
  const [copied, setCopied] = useState(false);
  const closed = useRef(false);

  async function close() {
    // One tap can hit both the close control and the backdrop.
    if (closed.current) return;
    closed.current = true;
    setOpen(false);
    await markResultSeen();
    onClosed?.();
    router.replace("/dashboard", { scroll: false });
  }

  async function share() {
    const text = t("shareText", { iq: format.number(cert.iq) });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "IQBrisk", text, url: cert.verifyUrl });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(`${text} ${cert.verifyUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button type="button" onClick={() => { closed.current = false; setOpen(true); }} className="btn btn-ghost">
        {triggerLabel}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t("title")}
          aria-modal="true"
          onClick={close}
          className="iq-fade fixed inset-0 z-50 overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
        >
          <div className="mx-auto w-full max-w-3xl py-4">
            <button
              type="button"
              aria-label={t("dismiss")}
              onClick={(e) => {
                e.stopPropagation();
                void close();
              }}
              className="sticky top-[max(0.75rem,env(safe-area-inset-top))] z-10 mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink shadow-soft"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <div onClick={(e) => e.stopPropagation()} className="iq-pop">
              <CertificatePreview cert={cert} />
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <a href={certificateUrl} className="btn btn-primary">
                  {t("download")}
                </a>
                <button type="button" onClick={share} className="btn btn-secondary">
                  {copied ? t("copied") : t("share")}
                </button>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void close();
                }}
                className="mt-4 block w-full text-center text-sm font-semibold text-white"
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}