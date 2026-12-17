import { eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AchievementsTeaser } from "@/components/AchievementsTeaser";
import { BadgeToast } from "@/components/BadgeToast";
import { BellCurve } from "@/components/BellCurve";
import { CertificatePreview } from "@/components/CertificatePreview";
import { DailySessionCard } from "@/components/DailySessionCard";
import { DashboardPopups } from "@/components/DashboardPopups";
import { GoBeyondCards } from "@/components/GoBeyondCards";
import { InviteLink } from "@/components/InviteLink";
import { MetaPurchase } from "@/components/MetaPurchase";
import { ProgressSection } from "@/components/ProgressSection";
import { RankingCard } from "@/components/RankingCard";
import { ShareButton } from "@/components/ShareButton";
import { SkillCard } from "@/components/SkillCard";
import { buyReport } from "@/app/(offer)/upsell/actions";
import { awardAchievements, buildMetrics, getEarned, getUnseenBadges } from "@/lib/achievements-db";
import { requireMember } from "@/lib/auth/session";
import { buildCertificate } from "@/lib/certificate";
import { config } from "@/lib/config";
import { getDailySession } from "@/lib/daily-session";
import { getUserDailyStreak } from "@/lib/game-results";
import { getProgress } from "@/lib/progress";
import { getSkillScores } from "@/lib/skills";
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
  const tp = await getTranslations("progress");
  const tk = await getTranslations("skills");
  const skills = getSkillScores(user.id);
  const oneDecimal = (n: number) => format.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const td = await getTranslations("domains");
  const locale = await getLocale();
  const format = await getFormatter();

  if (!attempt) return <div className="card p-8 text-muted">{t("noResult")}</div>;
  const cert = await buildCertificate(user, attempt, locale);
  const report = getReportPurchase(attempt.id);
  const ownsReport = !!report;
  const isPrepaid = paidReport?.cardFunding === "prepaid";

  const iq = attempt.iqScore;
  const percentile = attempt.percentile;
  const percent = percentile / 100;
  const points = iq - MEAN;
  const country = getUserCountry(user.id);
  const countryName = country ? (new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country) : null;
  const local = country ? localPercentile(percentile, country) : null;
  const room = (p: number) => tr("roomLine", { rank: rankInRoom(p) });
  awardAchievements(user.id); // also unlocks anything earned before badges existed
  const earnedBadges = getEarned(user.id);
  const unseenBadges = getUnseenBadges(user.id);
  const ta = await getTranslations("achievements");
  const inviteUrl = `${config.siteUrl}/?ref=${referralCode(user.id)}`;
  const firstVisit = !user.dashboardSeenAt;
  if (firstVisit) {
    db.update(users).set({ dashboardSeenAt: new Date() }).where(eq(users.id, user.id)).run();
  }

  const reportBlock = (
    <div className="space-y-5 sm:space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{tr("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{tr("subtitle")}</p>
      </header>

      {existing && <p className="notice">{tb("alreadyMember")}</p>}
      {error && (
        <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{t("purchaseError")}</p>
      )}

      <div className="rounded-3xl border border-line bg-surface">
        <section aria-labelledby="dashboard-score" className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="rounded-t-3xl border-b border-line bg-brand-soft p-5 sm:p-8 lg:rounded-tr-none lg:border-r lg:border-b-0">
            <h2 id="dashboard-score" className="font-semibold text-muted">{tr("yourScore")}</h2>
            <p className="mt-1 text-6xl leading-none font-extrabold tracking-tight tabular-nums sm:text-7xl">{format.number(iq)}</p>
            <p className="mt-2 font-semibold">{tr(`range.${iqRange(iq)}`)}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:mt-6">
              <div className="min-w-0">
                <dt className="text-sm font-semibold">{tr("betterThan")}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{format.number(percent, { style: "percent" })}</dd>
                <dd className="mt-1 text-sm text-muted">{tr("betterThanBody", { percent })}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm font-semibold">{tr("aboveAverage")}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{format.number(points, { signDisplay: "exceptZero" })}</dd>
                <dd className="mt-1 text-sm text-muted">{tr("aboveAverageBody", { points })}</dd>
              </div>
            </dl>
          </div>
          <div className="grid min-w-0 place-items-center px-2 py-4 sm:p-6">
            <BellCurve iq={iq} youLabel={tr("youLabel", { iq })} xLabel={tr("xAxis")} yLabel={tr("yAxis")} />
          </div>
          <div className="border-t border-line px-5 py-4 sm:px-8 lg:col-span-2">
            <h3 className="font-bold">{tr("meaningTitle")}</h3>
            <p className="mt-1 max-w-4xl text-sm text-muted">{tr("meaningBody", { iq, percent, points })}</p>
          </div>
        </section>

        <section className="grid gap-3 rounded-b-3xl border-t border-line bg-surface-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-8">
          <div>
            <h2 className="font-bold">{tr("packTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{ownsReport ? tr("packBodyOwned") : tr("packBody")}</p>
          </div>
          {ownsReport ? (
            <a href={`/api/report/${attempt.id}`} className="btn btn-primary justify-self-start">
              {t("downloadReport")}
            </a>
          ) : (
            <form action={buyReport}>
              <input type="hidden" name="from" value="dashboard" />
              <button className="btn btn-primary" type="submit">
                {t("unlockReport")}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );

  return (
    <div className="space-y-10 sm:space-y-14">
      {paidReport && !isPrepaid && (
        <MetaPurchase
          value={majorAmount(paidReport.amountCents, paidReport.currency)}
          currency={paidReport.currency.toUpperCase()}
          eventId={paidReport.id}
          contentName="Brain Booster Pack"
          attemptId={paidReport.attemptId ?? undefined}
        />
      )}

      <BadgeToast badges={unseenBadges.map((b) => ({ id: b.id, icon: b.icon, xp: b.xp, name: ta(`badges.${b.id}.name`) }))} />

      {firstVisit && reportBlock}

      <DailySessionCard session={getDailySession(user.id)} streak={getUserDailyStreak(user.id)} />

      <AchievementsTeaser earned={earnedBadges} metrics={buildMetrics(user.id)} />

      {!firstVisit && reportBlock}

      <DashboardSection title={tr("standingTitle")} blurb={tr("standingBlurb")}>
        <div className={country && countryName && local !== null ? "grid gap-4 md:grid-cols-2" : undefined}>
          <RankingCard
            title={tr("globalRanking")}
            percent={percentile}
            bottomLabel={tr("bottom")}
            youLabel={tr("you", { percentile })}
            line={tr("globalLine", { percent })}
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
              line={tr("localLine", { percent: local / 100, country: countryName })}
              roomTitle={tr("roomTitle")}
              roomLine={room(local)}
            />
          )}
        </div>
      </DashboardSection>

      <DashboardSection title={tp("title")} blurb={tp("blurb")}>
        <ProgressSection progress={getProgress(user.id)} />
      </DashboardSection>

      <DashboardSection title={tr("blueprintTitle")} blurb={tr("blueprintBlurb")}>
        <div className="grid gap-4 lg:grid-cols-2 lg:[&>article]:grid lg:[&>article]:min-w-0 lg:[&>article]:grid-rows-[1fr_auto]">
          {DOMAINS.map((d) => {
            const score = skills[d].current;
            const tier = skillTier(score);
            const action = SKILL_ACTIONS[d];
            const test = action.kind === "test" ? getTest(action.slug) : undefined;
            const isTest = action.kind === "test";
            return (
              <SkillCard
                key={d}
                score={score}
                scaleLabel={tr("skillScale", { max: 100 })}
                name={td(d)}
                tier={tr(`tier.${tier}`)}
                about={tr(`about.${d}`)}
                feedback={tr(`feedback.${tier}`, { score })}
                actionName={isTest ? tt(`${action.msg}.name`) : tg(`${action.msg}.name`)}
                actionLabel={isTest ? tr("start", { minutes: test?.minutes ?? 10 }) : tr("play", { minutes: GAME_MINUTES })}
                href={isTest ? `/tests/${action.slug}/index.html` : `/games/${action.slug}`}
                plainLink={isTest}
                primary={tier === "building" || tier === "solid"}
                baseline={skills[d].baseline}
                joinedLabel={tk("joined")}
                nowLabel={tk("now")}
                recentGainLabel={
                  skills[d].todayGain > 0
                    ? tk("gainToday", { points: oneDecimal(skills[d].todayGain) })
                    : skills[d].recentGain > 0
                      ? tk("recentGain", { points: oneDecimal(skills[d].recentGain) })
                      : undefined
                }
                fraction={skills[d].fraction}
                fractionLabel={tk("toNextPoint", { percent: Math.round(skills[d].fraction * 100), next: Math.min(99, skills[d].current + 1) })}
              />
            );
          })}
        </div>
      </DashboardSection>

      <DashboardSection title={tr("certTitle")} blurb={tr("certBlurb")}>
        <div className="max-w-3xl space-y-4">
          <CertificatePreview cert={cert} />
          <div className="flex flex-wrap gap-3">
            <a href={`/api/certificate/${attempt.id}`} className="btn btn-primary">
              {tres("download")}
            </a>
            <ShareButton url={cert.verifyUrl} text={tres("shareText", { iq: format.number(iq) })} label={tres("share")} copiedLabel={tr("copied")} />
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
      </DashboardSection>

      <DashboardSection title={tr("beyondTitle")} blurb={tr("beyondBlurb")}>
        <GoBeyondCards />
      </DashboardSection>

      {/* Link carries a stable ?ref= code; attribution isn't tracked yet. */}
      <section className="max-w-3xl space-y-4 rounded-2xl border border-line bg-surface-2 p-5 sm:p-6">
        <div>
          <p className="text-xs font-semibold text-muted">{tr("inviteBadge")}</p>
          <h2 className="mt-1 text-xl font-bold">{tr("inviteTitle")}</h2>
          <p className="mt-1 text-sm text-muted">{tr("inviteBody")}</p>
        </div>
        <InviteLink url={inviteUrl} display={inviteUrl.replace(/^https?:\/\//, "")} copyLabel={tr("copyLink")} copiedLabel={tr("copied")} />
      </section>
    </div>
  );
}

function DashboardSection({ title, blurb, children }: { title: string; blurb: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 border-t border-line pt-6 sm:pt-8">
      <header className="max-w-2xl">
        <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
        <p className="mt-2 text-muted">{blurb}</p>
      </header>
      {children}
    </section>
  );
}
