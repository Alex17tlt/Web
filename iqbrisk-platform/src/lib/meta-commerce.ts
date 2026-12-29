import type Database from "better-sqlite3";
import type { MetaDateRange, MetaWeekRange } from "./meta-insights";
import { TEST_SPLIT_FLOWS } from "./test-flows";

const DAY_MS = 86_400_000;
const TEST_FLOWS_SQL = TEST_SPLIT_FLOWS.map((flow) => `'${flow.replaceAll("'", "''")}'`).join(", ");

type PaymentRow = {
  kind: "subscription" | "report";
  payment_at: number;
  amount_minor: number;
  currency: string;
};

export type PaymentTotals = {
  paidTrials: number;
  paidReports: number;
  reportUsdCents: number | null;
};

// Rank duplicate report rows before filtering by flow or dates. A recorded refund
// on any row for the checkout excludes that checkout from retained report sales.
const PAYMENTS_SQL = `
  WITH ranked_reports AS (
    SELECT COALESCE(c.fulfilled_at, p.created_at) AS payment_at,
           p.attempt_id, p.amount_cents, p.currency,
           MAX(p.refunded_at) OVER (PARTITION BY c.id) AS refunded_at,
           ROW_NUMBER() OVER (
             PARTITION BY c.id ORDER BY (p.amount_cents > 0) DESC, p.created_at, p.id
           ) AS row_number
    FROM report_purchases p
    JOIN checkouts c ON c.id = p.checkout_id
    WHERE c.kind = 'report' AND c.provider = 'stripe' AND c.status = 'fulfilled'
      AND (c.fulfilled_at IS NULL OR (c.fulfilled_at >= @fromMs AND c.fulfilled_at < @untilMs))
  )
  SELECT 'subscription' AS kind, c.fulfilled_at AS payment_at,
         c.amount_cents AS amount_minor, c.currency
  FROM checkouts c
  JOIN quiz_attempts a ON a.id = c.attempt_id
  WHERE c.kind = 'subscription' AND c.provider = 'stripe' AND c.status = 'fulfilled'
    AND c.amount_cents > 0 AND (
      (@flow = 'test' AND a.quiz_version IN (${TEST_FLOWS_SQL}))
      OR (@flow <> 'test' AND a.quiz_version = @flow)
    )
    AND c.fulfilled_at >= @fromMs AND c.fulfilled_at < @untilMs
  UNION ALL
  SELECT 'report' AS kind, p.payment_at, p.amount_cents AS amount_minor, p.currency
  FROM ranked_reports p
  JOIN quiz_attempts a ON a.id = p.attempt_id
  WHERE p.row_number = 1 AND p.refunded_at IS NULL AND p.amount_cents > 0 AND (
      (@flow = 'test' AND a.quiz_version IN (${TEST_FLOWS_SQL}))
      OR (@flow <> 'test' AND a.quiz_version = @flow)
    )
    AND p.payment_at >= @fromMs AND p.payment_at < @untilMs
`;

const emptyTotals = (): PaymentTotals => ({ paidTrials: 0, paidReports: 0, reportUsdCents: 0 });

function addPayment(totals: PaymentTotals, kind: PaymentRow["kind"], usdCents: number | null) {
  if (kind === "subscription") {
    totals.paidTrials++;
  } else {
    totals.paidReports++;
    totals.reportUsdCents = totals.reportUsdCents === null || usdCents === null ? null : totals.reportUsdCents + usdCents;
  }
}

type CommerceOptions = {
  range: MetaDateRange;
  weeks: MetaWeekRange[];
  timeZone: string;
  flow: string;
  toUsdCents: (amountMinor: number, currency: string) => number | null;
};

/** Match verified payments to recorded flows and the exact local day in the account calendar. */
export function readMetaCommerce(sqlite: Pick<Database.Database, "prepare">, options: CommerceOptions) {
  const { range, weeks, timeZone, flow, toUsdCents } = options;
  const formatter = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  // Pad the SQL prefilter for timezone offsets; test each row against its actual
  // local date below. That avoids assuming every local day is 24 hours long.
  const rows = sqlite.prepare(PAYMENTS_SQL).all({
    flow,
    fromMs: Date.parse(`${range.from}T00:00:00Z`) - DAY_MS,
    untilMs: Date.parse(`${range.to}T00:00:00Z`) + 2 * DAY_MS,
  }) as PaymentRow[];
  const total = emptyTotals();
  const weekly = new Map(weeks.map((week) => [week.from, emptyTotals()]));
  const daily = new Map<string, PaymentTotals>();
  for (const row of rows) {
    const parts = formatter.formatToParts(row.payment_at);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
    const day = `${part("year")}-${part("month")}-${part("day")}`;
    const usdCents = row.kind === "report" ? toUsdCents(row.amount_minor, row.currency) : null;
    if (day >= range.from && day <= range.to) {
      if (!daily.has(day)) daily.set(day, emptyTotals());
      addPayment(daily.get(day)!, row.kind, usdCents);
    }
    const week = weeks.find(({ from, to }) => day >= from && day <= to);
    if (!week) continue;
    addPayment(weekly.get(week.from)!, row.kind, usdCents);
    addPayment(total, row.kind, usdCents);
  }
  return { total, weekly, daily };
}

export function blendedAdRatios(spend: number | null, payments: PaymentTotals | null, spendUsdCents: number | null) {
  return {
    trialCpa: spend !== null && payments && payments.paidTrials > 0 ? spend / payments.paidTrials : null,
    reportRoas: spendUsdCents !== null && spendUsdCents > 0 && payments && payments.reportUsdCents !== null
      ? payments.reportUsdCents / spendUsdCents
      : null,
  };
}
