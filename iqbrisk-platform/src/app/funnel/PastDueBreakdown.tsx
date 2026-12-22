import "server-only";
import { outcomeCodeLabel } from "@/lib/funnel";
import { loadPastDueIssues } from "@/lib/past-due";

const SPECIAL: Record<string, string> = {
  recovered: "Уже оплачено или отменено в Stripe (наш статус устарел)",
  unknown: "Stripe не записал причину отказа",
  lookup_failed: "Не удалось обратиться к Stripe по этому участнику",
};

/** Why the payment-issue members could not be charged. Rendered inside the Active members hover card. */
export async function PastDueBreakdown({ flowId }: { flowId?: string | null }) {
  const result = await loadPastDueIssues(flowId);
  if (result.status === "unavailable") {
    return <p className="text-muted">Stripe здесь не настроен, поэтому причины сбоев недоступны.</p>;
  }
  if (result.total === 0) return <p className="text-muted">Сейчас проблем с оплатой нет.</p>;

  return (
    <div className="space-y-2">
      <p className="font-bold text-ink">Почему не прошли продления: {result.total.toLocaleString()}</p>
      <ul className="space-y-1.5">
        {result.groups.map((g) => (
          <li key={g.key} className="flex items-start justify-between gap-3">
            <span className="text-ink">{SPECIAL[g.key] ?? outcomeCodeLabel(g.key)}</span>
            <span className="shrink-0 font-bold tabular-nums text-ink">{g.count.toLocaleString()}</span>
          </li>
        ))}
      </ul>
      {result.noRetryLeft > 0 && (
        <p className="border-t border-line pt-2 text-rose-600">
          У {result.noRetryLeft.toLocaleString()} в Stripe больше не запланирован повтор.
        </p>
      )}
      <p className="text-muted">
        Сохраняется в момент сбоя продления; более ранние сбои читаются из Stripe. Обновляется каждые 10 минут.
      </p>
    </div>
  );
}
