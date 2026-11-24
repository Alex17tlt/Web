"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { markReportCelebrated } from "@/app/(platform)/dashboard/actions";
import type { CertificateData } from "@/lib/certificate";
import { ResultModal } from "./ResultModal";

type Props = {
  cert: CertificateData;
  certificateUrl: string;
  triggerLabel: string;
  showCertificate: boolean;
  showReport: boolean;
  reportUrl: string;
};

/** Certificate first. The report congratulations opens after that closes, or immediately if the certificate was already seen. */
export function DashboardPopups({ cert, certificateUrl, triggerLabel, showCertificate, showReport, reportUrl }: Props) {
  const [reportOpen, setReportOpen] = useState(showReport && !showCertificate);
  const [reportDismissed, setReportDismissed] = useState(false);

  return (
    <>
      <ResultModal
        cert={cert}
        certificateUrl={certificateUrl}
        openOnLoad={showCertificate}
        triggerLabel={triggerLabel}
        onClosed={() => {
          if (showReport && !reportDismissed) setReportOpen(true);
        }}
      />
      <ReportReadyModal
        open={reportOpen}
        reportUrl={reportUrl}
        onClose={() => {
          setReportOpen(false);
          setReportDismissed(true);
          void markReportCelebrated();
        }}
      />
    </>
  );
}

function ReportReadyModal({ open, reportUrl, onClose }: { open: boolean; reportUrl: string; onClose: () => void }) {
  const t = useTranslations("dashboard");
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-ready-title"
      onClick={onClose}
      className="iq-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
    >
      <div onClick={(e) => e.stopPropagation()} className="iq-pop card w-full max-w-sm p-6">
        <h2 id="report-ready-title" className="text-xl font-extrabold">
          {t("reportReadyTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted">{t("reportReadyBody")}</p>
        <a href={reportUrl} className="btn btn-primary btn-block mt-6">
          {t("downloadReport")}
        </a>
        <button type="button" onClick={onClose} className="mt-3 block min-h-11 w-full text-center text-sm font-semibold text-muted">
          {t("reportReadyClose")}
        </button>
      </div>
    </div>
  );
}
