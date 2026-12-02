import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Logo } from "@/components/Logo";
import { ScoreRing } from "@/components/ScoreRing";
import { displayName, findCertificate } from "@/lib/certificate";
import { config } from "@/lib/config";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const found = findCertificate(code);
  const t = await getTranslations("certificate.verify");
  if (!found) return { title: t("notFound") };

  const title = t("metaTitle", { name: displayName(found.user), iq: found.attempt.iqScore });
  const description = t("percentile", { percentile: found.attempt.percentile });
  // No `images` here on purpose: the colocated opengraph-image.tsx provides it
  return {
    title,
    description,
    openGraph: { title, description, siteName: "IQBrisk", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function VerifyPage({ params }: Props) {
  const { code } = await params;
  const found = findCertificate(code);
  const t = await getTranslations("certificate.verify");
  const tc = await getTranslations("common");
  const format = await getFormatter();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Logo />

      {found ? (
        <div className="card card-glow mt-8 w-full max-w-md p-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {t("verified")}
          </span>
          <h1 className="mt-5 text-2xl font-extrabold break-words">{displayName(found.user)}</h1>
          <p className="mt-2 text-muted">
            {t("body", { date: format.dateTime(found.attempt.createdAt, { dateStyle: "long" }) })}
          </p>
          <div className="mt-6 flex justify-center">
            <ScoreRing value={found.attempt.iqScore} fill={found.attempt.percentile} />
          </div>
          <p className="mt-4 text-xs font-bold tracking-wider text-muted uppercase">{t("score")}</p>
          <p className="mt-1 font-semibold">{t("percentile", { percentile: found.attempt.percentile })}</p>
          <p className="mt-6 text-xs text-muted-2">{t("id", { code: found.attempt.certificateCode ?? "" })}</p>
          <a href={config.quizUrl} className="btn btn-primary btn-block mt-8">
            {t("cta")}
          </a>
        </div>
      ) : (
        <div className="card mt-8 w-full max-w-md p-8 text-center">
          <h1 className="text-xl font-extrabold">{t("notFound")}</h1>
          <p className="mt-3 text-muted">{t("notFoundBody")}</p>
          <a href={config.quizUrl} className="btn btn-secondary mt-6">
            {t("cta")}
          </a>
        </div>
      )}

      <p className="mt-6 max-w-md text-center text-xs text-muted-2">{tc("disclaimer")}</p>
    </main>
  );
}