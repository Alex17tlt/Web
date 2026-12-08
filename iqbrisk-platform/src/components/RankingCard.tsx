import { useFormatter } from "next-intl";

const SEGMENTS = 50;

type Props = {
  title: string;
  flag?: string;
  percent: number;
  bottomLabel: string;
  youLabel: string;
  line: React.ReactNode;
  roomTitle: string;
  roomLine: React.ReactNode;
};

/** Segmented bar: filled up to the member's percentile, with a marker at their position. */
export function RankingCard({ title, flag, percent, bottomLabel, youLabel, line, roomTitle, roomLine }: Props) {
  const format = useFormatter();
  const fraction = percent / 100;
  const filled = Math.round(fraction * SEGMENTS);
  return (
    <div className="card p-6">
      <p className="flex items-center gap-2 text-lg font-bold">
        {title}
        {flag && <span aria-hidden="true">{flag}</span>}
      </p>
      <p className="mt-4 text-4xl font-extrabold text-brand tabular-nums">{format.number(fraction, { style: "percent" })}</p>

      <div className="mt-4 flex h-6 items-end gap-[2px]" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i}
            className={`flex-1 rounded-sm ${i === filled - 1 ? "h-6 bg-ink" : i < filled ? "h-4 bg-brand/70" : "h-4 bg-surface-3"}`}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span className="text-muted">{bottomLabel}</span>
        <span className="font-semibold">{youLabel}</span>
      </div>

      <p className="mt-4 text-sm text-muted">{line}</p>
      <p className="mt-4 text-sm font-bold">{roomTitle}</p>
      <p className="text-sm text-muted">{roomLine}</p>
    </div>
  );
}
