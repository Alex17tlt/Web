import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { DashboardPopups } from "@/components/DashboardPopups";
import { DomainBars } from "@/components/DomainBars";
import { MetaPurchase } from "@/components/MetaPurchase";
import { ScoreRing } from "@/components/ScoreRing";
import { buyReport } from "@/app/(offer)/upsell/actions";
import { requireMember } from "@/lib/auth/session";
import { buildCertificate } from "@/lib/certificate";
import { majorAmount } from "@/lib/format";
import { recordFunnelStep } from "@/lib/funnel";
import { getFunnelSessionForUser, getLatestAttempt, getPaidCheckout, getReportPurchase } from "@/lib/queries";

type Props = { searchParams: Promise<{ welcome?: string; existing?: string; report?: string; error?: string }> };

const EXPLORE = [
  { href: "/courses", key: "courses" },
  { href: "/tests", key: "tests" },
  { href: "/games", key: "games" },
] as const;

const ICONS: Record<(typeof EXPLORE)[number]["key"], React.ReactNode> = {
  courses: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  tests: (
    <>
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  games: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
};

export default async function DashboardPage({ searchParams }: Props) {
  const { user } = await requireMember(); // also checked per page: layouts don't re-run on client navigation
  const funnelSessionId = getFunnelSessionForUser(user.id);
  if (funnelSessionId) {
    try {
      recordFunnelStep(funnelSessionId, "dashboard");
    } catch (err) {
      console.error("[dashboard] funnel step failed", err);
    }
  }
  const { welcome, existing, report: reportId, error } = await searchParams;
  const paidReport = reportId ? getPaidCheckout(reportId, user.id, "report") : undefined;
  const tb = await getTranslations("billing");
  const attempt = getLatestAttempt(user.id);
  const t = await getTranslations("dashboard");
  const tn = await getTranslations("nav");
  const format = await getFormatter();

  if (!attempt) return <div className="card p-8 text-muted">{t("noResult")}</div>;
  const cert = await buildCertificate(user, attempt);
  const report = getReportPurchase(attempt.id);
  const ownsReport = !!report;

  return (
    <div className="space-y-8">
      {paidReport && (
        <MetaPurchase
          value={majorAmount(paidReport.amountCents, paidReport.currency)}
          currency={paidReport.currency.toUpperCase()}
          eventId={paidReport.id}
          contentName="Brain Booster Pack"
        />
      )}
      <div>
        <span className="eyebrow">{tn("dashboard")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("greeting", { name: user.username })}</h1>
      </div>

      {existing && <p className="notice">{tb("alreadyMember")}</p>}
      {error && (
        <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{error === "1" ? t("purchaseError") : error}</p>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card card-glow p-6 md:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing value={attempt.iqScore} fill={attempt.percentile} />
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("yourScore")}</p>
              <p className="mt-2 text-xl font-extrabold">{t("percentile", { percentile: attempt.percentile })}</p>
              <p className="mt-1 text-sm text-muted-2">
                {t("takenOn", { date: format.dateTime(attempt.createdAt, { dateStyle: "long" }) })}
              </p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/result" className="btn btn-primary">
              {t("viewCertificate")}
            </Link>
            {ownsReport ? (
              <a href={`/api/report/${attempt.id}`} className="btn btn-secondary">
                {t("downloadReport")}
              </a>
            ) : (
              <form action={buyReport}>
                <input type="hidden" name="from" value="dashboard" />
                <button className="btn btn-secondary" type="submit">
                  {t("unlockReport")}
                </button>
              </form>
            )}
            <DashboardPopups
              cert={cert}
              certificateUrl={`/api/certificate/${attempt.id}`}
              triggerLabel={t("showResult")}
              showCertificate={welcome === "1" || !user.resultSeenAt}
              showReport={!!report && !report.celebratedAt}
              reportUrl={`/api/report/${attempt.id}`}
            />
          </div>
        </div>

        <div className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("profileTitle")}</h2>
          <div className="mt-6">
            <DomainBars scores={attempt.domainScores} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {EXPLORE.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[item.key]}
              </svg>
            </span>
            <span className="font-bold">{tn(item.key)}</span>
            <span className="ml-auto inline-block text-muted-2 transition group-hover:translate-x-1 group-hover:text-brand">→</span>
          </Link>
        ))}
      </section>
    </div>
  );
}