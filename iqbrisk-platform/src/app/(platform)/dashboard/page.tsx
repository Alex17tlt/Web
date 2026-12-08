import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { BellCurve } from "@/components/BellCurve";
import { CertificatePreview } from "@/components/CertificatePreview";
import { DashboardPopups } from "@/components/DashboardPopups";
import { GoBeyondCards } from "@/components/GoBeyondCards";
import { InviteLink } from "@/components/InviteLink";
import { MetaPurchase } from "@/components/MetaPurchase";
import { RankingCard } from "@/components/RankingCard";
import { ReportSection } from "@/components/ReportSection";
import { ShareButton } from "@/components/ShareButton";
import { SkillCard } from "@/components/SkillCard";
import { StatCard } from "@/components/StatCard";
import { buyReport } from "@/app/(offer)/upsell/actions";
import { requireMember } from "@/lib/auth/session";
import { buildCertificate } from "@/lib/certificate";
import { config } from "@/lib/config";
import { majorAmount } from "@/lib/format";
import { recordFunnelStep } from "@/lib/funnel";
import { getFunnelSessionForUser, getLatestAttempt, getPaidCheckout, getReportPurchase, getUserCountry } from "@/lib/queries";
import { iqRange, localPercentile, MEAN, rankInRoom, referralCode, SKILL_ACTIONS, skillTier } from "@/lib/report-metrics";
import { getTest } from "@/lib/tests";
import { DOMAINS } from "@/lib/types";

type Props = { searchParams: Promise<{ welcome?: string; existing?: string; report?: string; error?: string }> };

const GAME_MINUTES = 3;

/** ISO country code to flag emoji (shows as letters on platforms without flag glyphs). */
const flagOf = (code: string) => String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));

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
  const tr = await getTranslations("dashboard.report");
  const tres = await getTranslations("result");
  const tg = await getTranslations("games");
  const tt = await getTranslations("tests");
  const td = await getTranslations("domains");
  const locale = await getLocale();
  const format = await getFormatter();

  if (!attempt) return <div className="card p-8 text-muted">{t("noResult")}</div>;
  const cert = await buildCertificate(user, attempt);
  const report = getReportPurchase(attempt.id);
  const ownsReport = !!report;
  const isPrepaid = paidReport?.cardFunding === "prepaid";

  const iq = attempt.iqScore;
  const percentile = attempt.percentile;
  const points = iq - MEAN;
  const country = getUserCountry(user.id);
  const countryName = country ? (new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country) : null;
  const local = country ? localPercentile(percentile, country) : null;
  const room = (p: number) => tr("roomLine", { rank: rankInRoom(p) });
  const inviteUrl = `${config.siteUrl}/?ref=${referralCode(user.id)}`;

  return (
    <div className="space-y-14">
      {paidReport && !isPrepaid && (
        <MetaPurchase
          value={majorAmount(paidReport.amountCents, paidReport.currency)}
          currency={paidReport.currency.toUpperCase()}
          eventId={paidReport.id}
          contentName="Brain Booster Pack"
        />
      )}

      <header className="text-center">
        <h1 className="text-3xl font-extrabold md:text-4xl">{tr("title")}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted">{tr("subtitle")}</p>
      </header>

      {existing && <p className="notice">{tb("alreadyMember")}</p>}
      {error && (
        <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{error === "1" ? t("purchaseError") : error}</p>
      )}

      {/* Bell curve + the three headline numbers */}
      <section className="space-y-6">
        <div className="card p-4 sm:p-6">
          <BellCurve iq={iq} youLabel={tr("youLabel", { iq })} xLabel={tr("xAxis")} yLabel={tr("yAxis")} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard title={tr("betterThan")} value={`${percentile}%`} body={tr("betterThanBody", { percent: percentile })} />
          <StatCard title={tr("yourScore")} value={String(iq)} body={tr(`range.${iqRange(iq)}`)} highlight />
          <StatCard title={tr("aboveAverage")} value={`+${points}`} body={tr("aboveAverageBody", { points })} />
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-bold">{tr("meaningTitle")}</h2>
          <p className="mt-2 text-sm text-muted">{tr("meaningBody", { iq, percent: percentile, points })}</p>
        </div>
      </section>

      {/* Brain Booster Pack: keeps the existing buy / download logic */}
      <section className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">{tr("packTitle")}</h2>
          <p className="mt-1 text-sm text-muted">{ownsReport ? tr("packBodyOwned") : tr("packBody")}</p>
        </div>
        {ownsReport ? (
          <a href={`/api/report/${attempt.id}`} className="btn btn-primary shrink-0">
            {t("downloadReport")}
          </a>
        ) : (
          <form action={buyReport} className="shrink-0">
            <input type="hidden" name="from" value="dashboard" />
            <button className="btn btn-primary" type="submit">
              {t("unlockReport")}
            </button>
          </form>
        )}
      </section>

      {/* Invite friends. Link carries a stable ?ref= code; attribution isn't tracked yet. */}
      <section className="card card-glow grid gap-6 p-6 md:p-8 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="eyebrow">{tr("inviteBadge")}</span>
          <h2 className="mt-3 text-2xl font-extrabold">{tr("inviteTitle")}</h2>
          <p className="mt-2 text-muted">{tr("inviteBody")}</p>
        </div>
        <InviteLink url={inviteUrl} display={inviteUrl.replace(/^https?:\/\//, "")} copyLabel={tr("copyLink")} copiedLabel={tr("copied")} />
      </section>

      {/* One card per skill, each with a way to train it */}
      <ReportSection title={tr("blueprintTitle")} blurb={tr("blueprintBlurb")}>
        <div className="space-y-5">
          {DOMAINS.map((d) => {
            const score = attempt.domainScores[d];
            const tier = skillTier(score);
            const action = SKILL_ACTIONS[d];
            const test = action.kind === "test" ? getTest(action.slug) : undefined;
            const isTest = action.kind === "test";
            return (
              <SkillCard
                key={d}
                score={score}
                name={td(d)}
                tier={tr(`tier.${tier}`)}
                about={tr(`about.${d}`)}
                feedback={tr(`feedback.${tier}`, { score })}
                actionName={isTest ? tt(`${action.msg}.name`) : tg(`${action.msg}.name`)}
                actionLabel={isTest ? tr("start", { minutes: test?.minutes ?? 10 }) : tr("play", { minutes: GAME_MINUTES })}
                href={isTest ? `/tests/${action.slug}/index.html` : `/games/${action.slug}`}
                plainLink={isTest}
                primary={tier === "building" || tier === "solid"}
              />
            );
          })}
        </div>
      </ReportSection>

      {/* Certificate, inline */}
      <ReportSection title={tr("certTitle")} blurb={tr("certBlurb")}>
        <div className="space-y-5">
          <CertificatePreview cert={cert} />
          <div className="flex flex-wrap gap-3">
            <a href={`/api/certificate/${attempt.id}`} className="btn btn-primary">
              {tres("download")}
            </a>
            <ShareButton url={cert.verifyUrl} text={tres("shareText", { iq })} label={tres("share")} copiedLabel={tr("copied")} />
            <DashboardPopups
              cert={cert}
              certificateUrl={`/api/certificate/${attempt.id}`}
              triggerLabel={t("showResult")}
              showCertificate={welcome === "1" || !user.resultSeenAt}
              showReport={!!report && !report.celebratedAt}
              reportUrl={`/api/report/${attempt.id}`}
            />
          </div>
          <p className="text-xs text-muted-2">{format.dateTime(attempt.createdAt, { dateStyle: "long" })}</p>
        </div>
      </ReportSection>

      {/* Standing */}
      <ReportSection title={tr("standingTitle")} blurb={tr("standingBlurb")}>
        <div className="grid gap-4 md:grid-cols-2">
          <RankingCard
            title={tr("globalRanking")}
            percent={percentile}
            bottomLabel={tr("bottom")}
            youLabel={tr("you", { percentile })}
            line={tr("globalLine", { percent: percentile })}
            roomTitle={tr("roomTitle")}
            roomLine={room(percentile)}
          />
          {country && countryName && local !== null && (
            <RankingCard
              title={tr("localRanking")}
              flag={flagOf(country)}
              percent={local}
              bottomLabel={tr("bottom")}
              youLabel={tr("you", { percentile: local })}
              line={tr("localLine", { percent: local, country: countryName })}
              roomTitle={tr("roomTitle")}
              roomLine={room(local)}
            />
          )}
        </div>
      </ReportSection>

      <ReportSection title={tr("beyondTitle")} blurb={tr("beyondBlurb")}>
        <GoBeyondCards />
      </ReportSection>
    </div>
  );
}
