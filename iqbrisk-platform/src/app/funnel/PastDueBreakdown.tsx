import "server-only";
import { outcomeCodeLabel } from "@/lib/funnel";
import { loadPastDueIssues } from "@/lib/past-due";

const SPECIAL: Record<string, string> = {
  recovered: "Already paid or canceled in Stripe (our status is out of date)",
  unknown: "Stripe recorded no decline reason",
  lookup_failed: "Could not reach Stripe for this member",
};

/** Why the payment-issue members could not be charged. Rendered inside the Active members hover card. */
export async function PastDueBreakdown() {
  const result = await loadPastDueIssues();
  if (result.status === "unavailable") {
    return <p className="text-muted">Stripe is not configured here, so failure reasons are unavailable.</p>;
  }
  if (result.total === 0) return <p className="text-muted">No payment issues right now.</p>;

  return (
    <div className="space-y-2">
      <p className="font-bold text-ink">Why {result.total.toLocaleString()} renewals failed</p>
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
          {result.noRetryLeft.toLocaleString()} have no further retry scheduled in Stripe.
        </p>
      )}
      <p className="text-muted">
        Saved when each renewal failed; failures from before that was tracked are read from Stripe. Refreshed every 10 minutes.
      </p>
    </div>
  );
}
