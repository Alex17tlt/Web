import type { BadgeDef } from "@/lib/achievements";

type Props = {
  badge: BadgeDef;
  name: string;
  description: string;
  xpLabel: string;
  /** Set when earned. */
  earnedLabel?: string;
  /** Set when locked. */
  progress?: { current: number; target: number; label: string };
};

/** One badge: full colour when earned, muted with a progress bar while locked. */
export function BadgeTile({ badge, name, description, xpLabel, earnedLabel, progress }: Props) {
  const earned = !!earnedLabel;
  return (
    <article className={`card flex gap-4 p-4 ${earned ? "" : "bg-surface-2"}`}>
      <span
        aria-hidden="true"
        className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl ${
          earned ? "bg-brand-soft" : "bg-surface-3 opacity-50 grayscale"
        }`}
      >
        {badge.icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-extrabold ${earned ? "" : "text-muted"}`}>{name}</h3>
          <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-black text-amber-600 dark:text-amber-400">
            {xpLabel}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
        {earned ? (
          <p className="mt-2 text-xs font-bold text-accent">{earnedLabel}</p>
        ) : progress ? (
          <div className="mt-2">
            <div className="track h-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={progress.target} aria-valuenow={progress.current} aria-label={name}>
              <div className="fill" style={{ width: `${(progress.current / progress.target) * 100}%`, animation: "none" }} />
            </div>
            <p className="mt-1 text-xs font-semibold text-muted">{progress.label}</p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
