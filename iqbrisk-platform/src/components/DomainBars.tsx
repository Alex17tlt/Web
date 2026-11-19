import { getTranslations } from "next-intl/server";
import { DOMAINS, type DomainScores } from "@/lib/types";

export async function DomainBars({ scores }: { scores: DomainScores }) {
  const t = await getTranslations("domains");
  return (
    <ul className="space-y-4">
      {DOMAINS.map((d) => (
        <li key={d}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{t(d)}</span>
            <span className="font-semibold">{scores[d]}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${scores[d]}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}