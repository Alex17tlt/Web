import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { DomainBars } from "@/components/DomainBars";
import { ResultModal } from "@/components/ResultModal";
import { requireMember } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";
import { getLatestAttempt } from "@/lib/queries";

type Props = { searchParams: Promise<{ welcome?: string }> };

export default async function DashboardPage({ searchParams }: Props) {
  const { user } = await requireMember(); // also checked per page: layouts don't re-run on client navigation
  const { welcome } = await searchParams;
  const attempt = getLatestAttempt(user.id);
  const t = await getTranslations("dashboard");
  const format = await getFormatter();

  if (!attempt) return <p className="text-slate-600">{t("noResult")}</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">{t("greeting", { name: user.username })}</h1>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm font-medium text-slate-500">{t("yourScore")}</p>
          <p className="mt-2 text-6xl font-bold text-indigo-600">{attempt.iqScore}</p>
          <p className="mt-2 text-sm text-slate-600">{t("percentile", { percentile: attempt.percentile })}</p>
          <p className="mt-1 text-xs text-slate-400">
            {t("takenOn", { date: format.dateTime(attempt.createdAt, { dateStyle: "long" }) })}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/result" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {t("viewCertificate")}
            </Link>
            <a
              href={`/api/report/${attempt.id}`}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              {t("downloadReport")}
            </a>
            <ResultModal
              iq={attempt.iqScore}
              percentile={attempt.percentile}
              shareUrl={appUrl(`/share/${attempt.id}`)}
              certificateUrl={`/api/certificate/${attempt.id}`}
              openOnLoad={welcome === "1" || !user.resultSeenAt}
              triggerLabel={t("showResult")}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-4 font-semibold">{t("profileTitle")}</h2>
          <DomainBars scores={attempt.domainScores} />
        </div>
      </section>
    </div>
  );
}