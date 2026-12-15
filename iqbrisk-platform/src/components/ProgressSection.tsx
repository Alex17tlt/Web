import { getFormatter, getTranslations } from "next-intl/server";
import type { Progress } from "@/lib/progress";

/** Personal growth only: wins and totals, never declines or comparisons with other people. */
export async function ProgressSection({ progress }: { progress: Progress }) {
  const t = await getTranslations("progress");
  const td = await getTranslations("domains");
  const format = await getFormatter();

  if (!progress.hasActivity) return <p className="card p-6 text-muted">{t("empty")}</p>;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-3">
        {[
          [t("statDays"), progress.activeDays],
          [t("statSessions"), progress.sessions],
          [t("statXp"), progress.xp],
        ].map(([label, value]) => (
          <div key={String(label)} className="card p-4 text-center">
            <dd className="text-2xl font-black">{format.number(Number(value))}</dd>
            <dt className="mt-1 text-xs font-semibold text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      {progress.growth.length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold">{t("growthTitle")}</h3>
          <ul className="mt-3 space-y-3">
            {progress.growth.map((g) => (
              <li key={g.domain}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">{td(g.domain)}</span>
                  <span className="font-bold text-accent">{t("growthRow", { points: format.number(g.gained, { maximumFractionDigits: 1 }) })}</span>
                </div>
                <div className="track mt-1.5 h-2">
                  <div className="fill h-full rounded-full" style={{ width: `${Math.min(100, 20 + g.gained)}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">{t("sessionsN", { count: g.sessions })}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {progress.iq && (
        <div className="card p-5">
          <h3 className="font-bold">{t("iqTitle")}</h3>
          <p className="mt-1 text-sm text-muted">{t("iqBody", { baseline: progress.iq.baseline, latest: progress.iq.latest })}</p>
        </div>
      )}

      {progress.retestDue && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h3 className="font-bold">{t("retestTitle")}</h3>
            <p className="mt-1 text-sm text-muted">{t("retestBody")}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- static test page, not a Next route */}
          <a href="/tests/quick-iq/index.html" className="btn btn-primary btn-sm">{t("retestCta")}</a>
        </div>
      )}
    </div>
  );
}
