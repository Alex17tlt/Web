import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MetaPurchase } from "@/components/MetaPurchase";
import { requireMember } from "@/lib/auth/session";
import { config, offerFor } from "@/lib/config";
import { formatMoney, majorAmount } from "@/lib/format";
import { getLatestAttempt, getLatestSubscription, getPaidCheckout, getReportPurchase } from "@/lib/queries";
import { buyReport } from "./actions";
import { UpsellPaymentFailedModal } from "./UpsellPaymentFailedModal";
import styles from "./upsell.module.css";

/** Display-only reference from the funnel. The charge stays config.pricing.reportCents. */
const REFERENCE = { price: 9.99, old: 69.99, promo: "IQBRISK86" };
const CARD_COLORS = ["#17C3A2", "#6D3DF2", "#A68BFF"];
const LINE_WIDTHS = [80, 64, 72, 84, 58, 76, 50];
const LINE_Y = [48, 60, 72, 92, 104, 116, 128];

const ICONS: Record<"book" | "cal" | "tag", ReactNode> = {
  book: (
    <>
      <path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z" />
      <path d="M12 5.5V19" />
    </>
  ),
  cal: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4h8l10 10-8 8z" />
      <circle cx="7.5" cy="8.5" r="1.5" />
    </>
  ),
};

const BENEFITS = [
  { key: "guide", icon: "book" },
  { key: "workouts", icon: "cal" },
  { key: "price", icon: "tag" },
] as const;

type Props = { searchParams: Promise<{ error?: string; trial?: string; fbclid?: string }> };

export default async function UpsellPage({ searchParams }: Props) {
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt) redirect("/dashboard");
  if (getReportPurchase(attempt.id)) redirect("/ready");

  const { error, trial, fbclid } = await searchParams;
  const paidTrial = trial ? getPaidCheckout(trial, user.id, "subscription") : undefined;
  const isPrepaid = paidTrial?.cardFunding === "prepaid";
  const t = await getTranslations("upsell");
  const sub = getLatestSubscription(user.id);
  const currency = (sub?.currency ?? config.pricing.currency).toUpperCase();
  const price = formatMoney(offerFor(currency).reportCents, currency, user.locale);
  const pct = Math.round((1 - REFERENCE.price / REFERENCE.old) * 100);
  const cards = t.raw("cards") as string[];
  const leave = trial ? "/ready" : "/dashboard";

  return (
    <section className={styles.scr}>
      {error && <UpsellPaymentFailedModal fbclid={fbclid} />}
      {paidTrial && !isPrepaid && (
        <MetaPurchase
          value={majorAmount(paidTrial.amountCents, paidTrial.currency)}
          currency={paidTrial.currency.toUpperCase()}
          eventId={paidTrial.id}
          contentName="IQ trial"
          eventName="StartTrial"
          attemptId={paidTrial.attemptId ?? undefined}
        />
      )}
      <div className={styles.ups}>
        <Link href={leave} className={styles.upx} aria-label={t("close")}>
          ×
        </Link>
        <div className={styles.uph}>
          <svg className={styles.heroSvg} viewBox="0 0 360 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="upsellUg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#2F1A8F" />
                <stop offset=".6" stopColor="#6D3DF2" />
                <stop offset="1" stopColor="#17A88B" />
              </linearGradient>
              <linearGradient id="upsellUf" x1="0" y1="0" x2="0" y2="1">
                <stop offset=".2" stopColor="#4B26C9" stopOpacity="0" />
                <stop offset=".62" stopColor="#4B26C9" stopOpacity=".9" />
                <stop offset="1" stopColor="#4B26C9" />
              </linearGradient>
            </defs>
            <rect width="360" height="250" fill="url(#upsellUg)" />
            <g transform="rotate(14 180 125) translate(0 -10)">
              {cards.map((label, i) => {
                const x = (i % 3) * 124 - 20;
                const y = Math.floor(i / 3) * 170 - 30;
                const color = CARD_COLORS[i % 3];
                return (
                  <g key={label} transform={`translate(${x} ${y})`}>
                    <rect width="112" height="156" rx="14" fill="#fff" />
                    <rect x="10" y="10" width="92" height="26" rx="8" fill={color} />
                    <text x="16" y="28" fontFamily="inherit" fontWeight="800" fontSize="10" fill="#fff">
                      {label}
                    </text>
                    {LINE_Y.map((yy, k) => (
                      <rect key={yy} x="12" y={yy} width={LINE_WIDTHS[k]} height="5" rx="2.5" fill="#E6DEFF" />
                    ))}
                    <circle cx="88" cy="132" r="9" fill={color} fillOpacity=".25" />
                  </g>
                );
              })}
            </g>
            <rect width="360" height="250" fill="url(#upsellUf)" />
          </svg>
          <span className={styles.upchip}>{t("chip")}</span>
          <div className={styles.upt}>
            <h1 className={styles.title}>{t.rich("title", { em: (chunks) => <em>{chunks}</em> })}</h1>
            <p className={styles.lead}>{t("subtitle")}</p>
          </div>
        </div>
        <div className={styles.promo}>
          <span className={styles.pi}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 12v8H4v-8M2 7h20v5H2zM12 20V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z" />
            </svg>
          </span>
          <span>
            {t.rich("promo", {
              code: REFERENCE.promo,
              pct,
              b: (chunks) => <b>{chunks}</b>,
            })}
          </span>
        </div>
        <div className={styles.upb}>
          {BENEFITS.map((item) => (
            <div className={styles.upi} key={item.key}>
              <span className={styles.icon}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6D3DF2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {ICONS[item.icon]}
                </svg>
              </span>
              {t(`benefits.${item.key}`, { price })}
            </div>
          ))}
        </div>
        <div className={styles.upf}>
          {error && <p className={styles.err}>{error === "1" ? t("error") : error}</p>}
          <form action={buyReport}>
            {trial && (
              <>
                <input type="hidden" name="funnel" value="1" />
                <input type="hidden" name="trial" value={trial} />
              </>
            )}
            <button className={styles.cta} type="submit">
              {t("buy")}
            </button>
          </form>
          <Link href={leave} className={styles.upno}>
            {t("skip")}
          </Link>
          <p className={styles.note}>{t("note")}</p>
        </div>
      </div>
    </section>
  );
}
