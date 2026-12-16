import "server-only";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format";
import { loadAdProfit } from "@/lib/ad-profit";
import type { BalanceBucket } from "@/lib/revenue-metrics";
import { loadStripeBalance } from "@/lib/stripe-balance";

function usd(cents: number) {
  return formatMoney(cents, "USD", "en");
}

function nativeMoney(amount: number, currency: string) {
  try {
    return formatMoney(amount, currency, "en");
  } catch {
    return `${amount} ${currency}`;
  }
}

export function MetricCard({ label, value, sub, corner }: { label: string; value: string; sub?: string; corner?: ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-muted">{label}</div>
        {corner}
      </div>
      <div className="mt-2 text-2xl font-black tracking-tight text-ink">{value}</div>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function balanceValue(bucket: BalanceBucket) {
  if (bucket.missing) return "—";
  if (bucket.usdCents != null) return usd(bucket.usdCents);
  if (!bucket.byCurrency.length) return "—";
  return bucket.byCurrency.map((row) => nativeMoney(row.amount, row.currency)).join(" · ");
}

function balanceSub(bucket: BalanceBucket, caption: string) {
  const mixed = bucket.usdCents != null && bucket.byCurrency.some((row) => row.currency !== "USD");
  if (!mixed) return caption;
  return `${caption} ${bucket.byCurrency.map((row) => nativeMoney(row.amount, row.currency)).join(" · ")}.`;
}

export async function ProfitCard(input: {
  revenueUsdCents: number;
  country: string;
  flow: string;
  fromKey: string;
  toKey: string;
  isAllTime: boolean;
}) {
  const profit = await loadAdProfit(input);
  const sub =
    profit.reason ??
    `Revenue minus ${usd(profit.spendUsdCents ?? 0)} Meta ad spend. Stripe fees are not subtracted.`;
  return <MetricCard label="Profit" value={profit.usdCents == null ? "—" : usd(profit.usdCents)} sub={sub} />;
}

export function ProfitFallback() {
  return <MetricCard label="Profit" value="…" sub="Loading Meta ad spend…" />;
}

export async function StripeBalanceSection() {
  const balance = await loadStripeBalance();
  return (
    <section aria-labelledby="stripe-balance-heading" className="space-y-3">
      <div>
        <h2 id="stripe-balance-heading" className="text-lg font-extrabold text-ink">Stripe balance</h2>
        <p className="mt-1 max-w-prose text-xs text-muted">
          Live account balance. Date, flow, and country filters do not apply. Amounts use the same USD list rates as revenue.
        </p>
      </div>
      {balance.status !== "ready" ? (
        <p className="card p-4 text-sm text-muted">Stripe balance is unavailable right now.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard label="Available" value={balanceValue(balance.available)} sub={balanceSub(balance.available, "Ready to pay out.")} />
          <MetricCard label="Expected" value={balanceValue(balance.pending)} sub={balanceSub(balance.pending, "Pending, not yet available.")} />
          <MetricCard
            label="Reserve"
            value={balanceValue(balance.reserve)}
            sub={balanceSub(
              balance.reserve,
              balance.reserve.missing ? "Reserve balance was not on the Stripe response." : "Held in reserve.",
            )}
          />
        </div>
      )}
    </section>
  );
}

export function StripeBalanceFallback() {
  return (
    <section aria-labelledby="stripe-balance-heading" className="space-y-3">
      <h2 id="stripe-balance-heading" className="text-lg font-extrabold text-ink">Stripe balance</h2>
      <p className="card p-4 text-sm text-muted">Loading Stripe balance…</p>
    </section>
  );
}
