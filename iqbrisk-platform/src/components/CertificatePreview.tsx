import { Logo } from "@/components/Logo";
import { ScoreRing } from "@/components/ScoreRing";
import type { CertificateData } from "@/lib/certificate";

/** HTML look-alike of the certificate PDF. */
export function CertificatePreview({ cert }: { cert: CertificateData }) {
  const l = cert.labels;
  return (
    <div className="card overflow-hidden">
      <div className="flex h-2">
        <div className="flex-1 bg-brand" />
        <div className="flex-1 bg-brand-2" />
        <div className="flex-1 bg-accent" />
      </div>
      <div className="flex flex-col items-center px-6 py-8 text-center md:px-12 md:py-10">
        <div className="flex w-full items-center justify-between">
          <Logo />
          <span className="text-xs tracking-wider text-muted">{cert.code}</span>
        </div>
        <p className="mt-8 text-2xl font-extrabold tracking-[0.25em] uppercase md:text-4xl">{l.title}</p>
        <p className="mt-1 text-xs font-bold tracking-[0.2em] text-muted uppercase">{l.subtitle}</p>
        <p className="mt-6 text-sm text-muted">{l.certifies}</p>
        <p className="mt-2 text-3xl font-extrabold break-words text-brand md:text-4xl">{cert.name}</p>
        <div className="mt-3 h-px w-64 max-w-full bg-line" />
        <p className="mt-3 max-w-md text-sm text-muted">{l.completed}</p>
        <div className="mt-5">
          <ScoreRing value={cert.iq} fill={cert.percentile} size={128} />
        </div>
        <p className="mt-4 text-sm font-bold">{l.percentile}</p>
        <div className="mt-8 grid w-full gap-4 border-t border-line pt-4 text-left text-sm sm:grid-cols-3">
          <Field label={l.date} value={cert.date} />
          <Field label={l.id} value={cert.code} />
          <Field label={l.verify} value={cert.verifyUrlShort} />
        </div>
        <p className="mt-5 text-xs text-muted-2">{l.disclaimer}</p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs tracking-wider text-muted uppercase">{label}</p>
      <p className="mt-1 font-bold break-all">{value}</p>
    </div>
  );
}
