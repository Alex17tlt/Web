import "server-only";
import { Suspense, type ReactNode } from "react";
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

type ProfitInput = {
  revenueUsdCents: number;
  country: string;
  flow: string;
  fromKey: string;
  toKey: string;
  isAllTime: boolean;
};

async function ProfitHalf(input: ProfitInput) {
  const profit = await loadAdProfit(input);
  const sub =
    profit.reason ??
    `Выручка минус ${usd(profit.spendUsdCents ?? 0)} расхода Meta. Комиссии Stripe не вычтены.`;
  return (
    <div className="md:border-l md:border-line md:pl-6">
      <div className="text-xs font-bold uppercase tracking-wider text-muted">Прибыль</div>
      <div className="mt-2 text-4xl font-black tracking-tight text-ink">{profit.usdCents == null ? "—" : usd(profit.usdCents)}</div>
      <p className="mt-2 text-sm text-muted">{sub}</p>
    </div>
  );
}

function ProfitHalfFallback() {
  return (
    <div className="md:border-l md:border-line md:pl-6">
      <div className="text-xs font-bold uppercase tracking-wider text-muted">Прибыль</div>
      <div className="mt-2 text-4xl font-black tracking-tight text-ink">…</div>
      <p className="mt-2 text-sm text-muted">Загрузка расхода Meta…</p>
    </div>
  );
}

/** Top revenue tile: revenue and profit are logically connected, so they share one card. */
export function RevenueProfitCard({ revenueUsdCents, ...input }: ProfitInput) {
  return (
    <section className="card p-6" aria-label="Выручка и прибыль">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Вся выручка</div>
          <div className="mt-2 text-4xl font-black tracking-tight text-brand">{usd(revenueUsdCents)}</div>
          <p className="mt-2 text-sm text-muted">Подтверждённые списания за выбранный период.</p>
        </div>
        <Suspense fallback={<ProfitHalfFallback />}>
          <ProfitHalf {...input} revenueUsdCents={revenueUsdCents} />
        </Suspense>
      </div>
    </section>
  );
}

export async function ProfitCard(input: ProfitInput) {
  const profit = await loadAdProfit(input);
  const sub =
    profit.reason ??
    `Выручка минус ${usd(profit.spendUsdCents ?? 0)} расхода Meta. Комиссии Stripe не вычтены.`;
  return <MetricCard label="Прибыль" value={profit.usdCents == null ? "—" : usd(profit.usdCents)} sub={sub} />;
}

export function ProfitFallback() {
  return <MetricCard label="Прибыль" value="…" sub="Загрузка расхода Meta…" />;
}

export async function StripeBalanceSection() {
  const balance = await loadStripeBalance();
  return (
    <section aria-labelledby="stripe-balance-heading" className="space-y-3">
      <div>
        <h2 id="stripe-balance-heading" className="text-lg font-extrabold text-ink">Баланс Stripe</h2>
        <p className="mt-1 max-w-prose text-xs text-muted">
          Живой баланс аккаунта. Фильтры даты, потока и страны не действуют. Суммы используют те же курсы USD, что и выручка.
        </p>
      </div>
      {balance.status !== "ready" ? (
        <p className="card p-4 text-sm text-muted">Баланс Stripe сейчас недоступен.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard label="Доступно" value={balanceValue(balance.available)} sub={balanceSub(balance.available, "Можно вывести.")} />
          <MetricCard label="Ожидается" value={balanceValue(balance.pending)} sub={balanceSub(balance.pending, "В обработке, ещё недоступно.")} />
          <MetricCard
            label="Резерв"
            value={balanceValue(balance.reserve)}
            sub={balanceSub(
              balance.reserve,
              balance.reserve.missing ? "Резерв не пришёл в ответе Stripe." : "Удержано в резерве.",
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
      <h2 id="stripe-balance-heading" className="text-lg font-extrabold text-ink">Баланс Stripe</h2>
      <p className="card p-4 text-sm text-muted">Загрузка баланса Stripe…</p>
    </section>
  );
}
