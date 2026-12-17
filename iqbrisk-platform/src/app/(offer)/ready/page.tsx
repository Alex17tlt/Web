import { getTranslations } from "next-intl/server";
import { MetaPurchase } from "@/components/MetaPurchase";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { majorAmount } from "@/lib/format";
import { getPaidCheckout } from "@/lib/queries";
import { continueFromReady } from "./actions";
import styles from "../upsell/upsell.module.css";

const ID = /^[A-Za-z0-9-]{1,80}$/;
const FBCLID = /^[A-Za-z0-9_-]{1,200}$/;

type Props = { searchParams: Promise<{ report?: string; fbclid?: string }> };

export default async function ReadyPage({ searchParams }: Props) {
  const { user } = await requireMember();
  const { report, fbclid } = await searchParams;
  const paidReport = report ? getPaidCheckout(report, user.id, "report") : undefined;
  const isPrepaid = paidReport?.cardFunding === "prepaid";
  const t = await getTranslations("ready");

  return (
    <div className={styles.appw}>
      {paidReport && !isPrepaid && (
        <MetaPurchase
          value={majorAmount(paidReport.amountCents, paidReport.currency)}
          currency={paidReport.currency.toUpperCase()}
          eventId={paidReport.id}
          contentName="Brain Booster Pack"
          attemptId={paidReport.attemptId ?? undefined}
        />
      )}
      <div className={styles.appic}>
        <svg width="132" height="96" viewBox="0 0 132 96" aria-hidden="true">
          <defs>
            <linearGradient id="readyBolt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6D3DF2" />
              <stop offset=".6" stopColor="#5D49EE" />
              <stop offset="1" stopColor="#17C3A2" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="128" height="92" rx="14" fill="#fff" stroke="#DCD0FF" strokeWidth="2" />
          <path d="M2 16a14 14 0 0 1 14-14h100a14 14 0 0 1 14 14v8H2z" fill="#F1ECFF" />
          <circle cx="16" cy="13" r="3" fill="#F0506E" />
          <circle cx="26" cy="13" r="3" fill="#F5B731" />
          <circle cx="36" cy="13" r="3" fill="#17C3A2" />
          <rect x="48" y="8" width="72" height="10" rx="5" fill="#fff" />
          <g transform="translate(50 36)">
            <rect width="32" height="32" rx="9" fill="url(#readyBolt)" />
            <path d="M18 6l-8 11h6l-2 9 8-11h-6z" fill="#fff" />
          </g>
        </svg>
        <span className={styles.appok}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </div>
      <h1 className={styles.readyTitle}>{t.rich("title", { em: (chunks) => <em>{chunks}</em> })}</h1>
      <p className={styles.sub}>{t("subtitle")}</p>
      <ol className={styles.appst}>
        <li>
          <span className={styles.stepNum}>1</span>
          <p>{t("steps.tap")}</p>
        </li>
        <li>
          <span className={styles.stepNum}>2</span>
          <p>{t.rich("steps.login", { email: user.email, b: (chunks) => <b>{chunks}</b> })}</p>
        </li>
        <li>
          <span className={styles.stepNum}>3</span>
          <p>{t("steps.score")}</p>
        </li>
      </ol>
      <form action={continueFromReady}>
        {report && ID.test(report) && <input type="hidden" name="report" value={report} />}
        {fbclid && FBCLID.test(fbclid) && <input type="hidden" name="fbclid" value={fbclid} />}
        <button type="submit" className={styles.open}>
          {t("open")}
        </button>
      </form>
      <p className={`${styles.small} ${styles.tip}`}>{t("tip")}</p>
      <p className={`${styles.small} ${styles.help}`}>
        {t("help")}{" "}
        <a href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a>
      </p>
    </div>
  );
}
