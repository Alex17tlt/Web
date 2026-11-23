import type { QuizAttempt, User } from "@/db/schema";
import { translatorFor } from "@/i18n/translator";
import { displayName, ensureCertificateCode, verifyUrl } from "@/lib/certificate";
import { formatDate } from "@/lib/format";
import { DOMAINS, type Domain } from "@/lib/types";

export type Level = "strength" | "solid" | "grow";
export const levelFor = (score: number): Level => (score >= 75 ? "strength" : score >= 55 ? "solid" : "grow");

const BANDS = [
  { key: "b1", min: -Infinity, range: "< 85" },
  { key: "b2", min: 85, range: "85–99" },
  { key: "b3", min: 100, range: "100–114" },
  { key: "b4", min: 115, range: "115–129" },
  { key: "b5", min: 130, range: "130+" },
] as const;

/** Everything the report PDF needs, translated into the member's language. */
export async function buildReport(user: User, attempt: QuizAttempt) {
  const code = ensureCertificateCode(attempt);
  const { locale, t } = await translatorFor(user.locale);
  const iq = attempt.iqScore;
  const band = [...BANDS].reverse().find((b) => iq >= b.min)!;
  const diff = iq - 100;
  const scores = attempt.domainScores;
  const ranked = [...DOMAINS].sort((a, b) => scores[b] - scores[a]);
  const nameOf = (d: Domain) => t(`domains.${d}`);

  return {
    locale,
    name: displayName(user),
    date: formatDate(attempt.createdAt, locale),
    code,
    verifyUrl: verifyUrl(code),
    iq,
    percentile: attempt.percentile,
    band: { label: t(`report.bands.${band.key}.label`), text: t(`report.bands.${band.key}.text`) },
    bands: BANDS.map((b) => ({ range: b.range, label: t(`report.bands.${b.key}.label`), current: b.key === band.key })),
    diffText:
      diff === 0
        ? t("report.summary.average")
        : t(diff > 0 ? "report.summary.above" : "report.summary.below", { points: Math.abs(diff) }),
    percentileText: t("report.summary.percentile", { percentile: attempt.percentile }),
    strengths: ranked.slice(0, 2).map(nameOf),
    focus: ranked.slice(-2).reverse().map(nameOf),
    domains: DOMAINS.map((d) => {
      const level = levelFor(scores[d]);
      return {
        key: d,
        name: nameOf(d),
        score: scores[d],
        level,
        levelLabel: t(`report.levels.${level}`),
        about: t(`report.domain.${d}.about`),
        meaning: t(`report.domain.${d}.${level}`),
        tips: [t(`report.domain.${d}.tip1`), t(`report.domain.${d}.tip2`)],
      };
    }),
    labels: {
      title: t("report.title"),
      preparedFor: t("report.preparedFor"),
      date: t("report.date"),
      id: t("report.id"),
      page: t("report.page", { current: "{current}", total: "{total}" }), // filled per page in the PDF
      summaryTitle: t("report.summary.title"),
      score: t("report.summary.score"),
      curveTitle: t("report.curve.title"),
      you: t("report.curve.you"),
      curveCaption: t("report.curve.caption"),
      profileTitle: t("report.profile.title"),
      profileIntro: t("report.profile.intro"),
      strengths: t("report.profile.strengths"),
      focus: t("report.profile.focus"),
      detailsTitle: t("report.details.title"),
      about: t("report.details.about"),
      result: t("report.details.result"),
      tips: t("report.details.tips"),
      readTitle: t("report.read.title"),
      read: [t("report.read.p1"), t("report.read.p2"), t("report.read.p3")],
      bandsTitle: t("report.read.bands"),
      disclaimerTitle: t("report.disclaimer.title"),
      disclaimer: t("report.disclaimer.text"),
    },
  };
}

export type ReportData = Awaited<ReturnType<typeof buildReport>>;