import { getTranslations } from "next-intl/server";
import { DOMAINS, type DomainScores } from "@/lib/types";

export async function DomainBars({ scores }: { scores: DomainScores }) {
  const t = await getTranslations("domains");
  return (
    <ul className="space-y-5">
      {DOMAINS.map((d) => (
        <li key={d}>
          <div className="mb-2 flex items-baseline justify-between text-sm font-semibold">
            <span>{t(d)}</span>
            <span className="tabular-nums text-muted">{scores[d]}</span>
          </div>
          <div className="track">
            <div className="fill" style={{ width: `${scores[d]}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}