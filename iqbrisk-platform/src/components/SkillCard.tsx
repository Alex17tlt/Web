import Link from "next/link";
import { ScoreRing } from "@/components/ScoreRing";

type Props = {
  score: number;
  scaleLabel: string;
  name: string;
  tier: string;
  about: string;
  feedback: string;
  actionName: string;
  actionLabel: string;
  href: string;
  /** Tests are full HTML documents, so they need a plain anchor instead of client-side routing. */
  plainLink?: boolean;
  primary?: boolean;
  /** Score when the member joined. Shown only when the current score is higher. */
  baseline?: number;
  joinedLabel?: string;
  nowLabel?: string;
  /** Whole points gained recently, with its label, e.g. "+3 in the last 2 weeks". */
  recentGainLabel?: string;
};

export function SkillCard({ score, scaleLabel, name, tier, about, feedback, actionName, actionLabel, href, plainLink, primary, baseline, joinedLabel, nowLabel, recentGainLabel }: Props) {
  const grown = baseline !== undefined && score > baseline;
  const btn = `btn btn-sm shrink-0 ${primary ? "btn-primary" : "btn-secondary"}`;
  return (
    <article className="card p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:gap-6">
        <div className="flex items-center gap-4 sm:flex-col sm:items-center sm:gap-2">
          <div className="flex flex-col items-center">
            <ScoreRing value={score} fill={score} size={88} marker={grown ? baseline : undefined} markerLabel={joinedLabel} />
            <span className="mt-1 text-xs text-muted-2">{scaleLabel}</span>
            {grown && (
              <span className="mt-1 text-xs font-semibold text-ink">
                {joinedLabel} {baseline} → {nowLabel} {score}
              </span>
            )}
            {recentGainLabel && (
              <span className="mt-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {recentGainLabel}
              </span>
            )}
          </div>
          <div className="sm:text-center">
            <h3 className="text-lg font-bold">{name}</h3>
            <span className="mt-1 inline-block rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold">{tier}</span>
          </div>
        </div>
        <div className="space-y-3 text-sm text-muted">
          <p>{about}</p>
          <p className="text-ink">{feedback}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-surface-2 p-3">
        <span className="font-semibold">{actionName}</span>
        {plainLink ? (
          <a href={href} className={btn}>
            {actionLabel}
          </a>
        ) : (
          <Link href={href} className={btn}>
            {actionLabel}
          </Link>
        )}
      </div>
    </article>
  );
}
