import { getFormatter, getTranslations } from "next-intl/server";
import { TESTS } from "@/lib/tests";

const ICONS: Record<(typeof TESTS)[number]["slug"], React.ReactNode> = {
  "quick-iq": (
    <>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </>
  ),
  "spatial-thinking": (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </>
  ),
  "matrix-reasoning": (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" strokeDasharray="2 2" />
    </>
  ),
  "memory-capacity": (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </>
  ),
  "verbal-intelligence": (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M8 7h8M8 11h6" />
    </>
  ),
  "visual-memory": (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "focus-concentration": (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  "emotional-intelligence": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <path d="M9 9h.01M15 9h.01" />
    </>
  ),
  "decision-style": (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="M12 16V8" />
      <path d="M12 8L6 6" />
      <path d="M12 8l6-2" />
    </>
  ),
  "planning-strategy": (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 16c4-1 4-7 8-8" />
    </>
  ),
  mastermind: (
    <>
      <path d="M8 20h8" />
      <path d="M9 20l1-6c-2-1-3-3.2-2-5.5L12 4l1 2.2c3 .4 4.5 3 4.5 6.3V20" />
      <circle cx="11.2" cy="8.4" r=".6" />
    </>
  ),
  "blind-spots": (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M4 4l16 16" />
    </>
  ),
  "leadership-style": (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M5.5 20v-1.5A4.5 4.5 0 0 1 10 14h4a4.5 4.5 0 0 1 4.5 4.5V20" />
      <path d="M4 11.5a2.5 2.5 0 0 1 2.2-2.4" />
      <path d="M20 11.5a2.5 2.5 0 0 0-2.2-2.4" />
    </>
  ),
  "negotiation-style": (
    <>
      <path d="M8 12h8" />
      <path d="M7 8l-3 4 3 4" />
      <path d="M17 8l3 4-3 4" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  "mental-flexibility": (
    <>
      <path d="M4 8h11" />
      <path d="M12 5l3 3-3 3" />
      <path d="M20 16H9" />
      <path d="M12 13l-3 3 3 3" />
    </>
  ),
};

/** Links to the tests we already have. */
export async function GoBeyondCards() {
  const t = await getTranslations("tests");
  const td = await getTranslations("dashboard");
  const format = await getFormatter();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {TESTS.map((test) => (
        // Tests are full HTML documents, so a plain anchor is needed (same as the Tests page).
        <a key={test.slug} href={`/tests/${test.slug}/index.html`} className="card group flex flex-col p-6">
          <span className="icon-tile">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[test.slug]}
            </svg>
          </span>
          <h3 className="mt-4 text-lg font-bold">{t(`${test.msg}.name`)}</h3>
          <p className="mt-2 flex-1 text-sm text-muted">{t(`${test.msg}.description`)}</p>
          <p className="mt-1 text-xs text-muted-2">{t("meta", { questions: format.number(test.questions), minutes: format.number(test.minutes) })}</p>
          <span className="mt-4 text-sm font-bold text-brand">
            {td("report.startTest")} <span className="inline-block transition group-hover:translate-x-1">→</span>
          </span>
        </a>
      ))}
    </div>
  );
}
