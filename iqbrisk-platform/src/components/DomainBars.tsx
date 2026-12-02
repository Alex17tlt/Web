import { getTranslations } from "next-intl/server";
import { DOMAINS, type DomainScores } from "@/lib/types";

export async function DomainBars({ scores }: { scores: DomainScores }) {
  const t = await getTranslations("domains");
  return (
    <ul className="space-y-5">
      {DOMAINS.map((d, i) => (
        <li key={d} className="group">
          <div className="mb-2 flex items-baseline justify-between text-sm font-semibold">
            <span className="transition-colors group-hover:text-brand">{t(d)}</span>
            <span className="tabular-nums font-bold text-muted transition-colors group-hover:text-ink">
              {scores[d]}
            </span>
          </div>
          <div className="track">
            <div
              className="fill"
              style={{
                width: `${scores[d]}%`,
                animationDelay: `${i * 120}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
