import type { DynamicsDay, DynamicsReport } from "@/lib/funnel";

/** money = USD cents, currency = whole units in a given currency, ratio = a multiple such as ROAS. */
export type MetricKind = "count" | "percent" | "money" | "currency" | "ratio" | "minutes";

export type MetricId =
  | "visitors"
  | "completionRate"
  | "trialConversionRate"
  | "upsellTakeRate"
  | "arppu"
  | "revenue"
  | "payingUsers"
  | "trialRevenue"
  | "reportRevenue"
  | "renewalRevenue"
  | "trialCount"
  | "upsellCount"
  | "renewalCount";

type Metric = { kind: MetricKind; pick: (day: DynamicsDay) => number | null };

export const METRICS: Record<MetricId, Metric> = {
  visitors: { kind: "count", pick: (d) => d.visitors },
  completionRate: { kind: "percent", pick: (d) => d.completionRate },
  trialConversionRate: { kind: "percent", pick: (d) => d.trialConversionRate },
  upsellTakeRate: { kind: "percent", pick: (d) => d.upsellTakeRate },
  arppu: { kind: "money", pick: (d) => d.arppuUsdCents },
  revenue: { kind: "money", pick: (d) => d.revenueUsdCents },
  payingUsers: { kind: "count", pick: (d) => d.payingUsers },
  trialRevenue: { kind: "money", pick: (d) => d.trialUsdCents },
  reportRevenue: { kind: "money", pick: (d) => d.reportUsdCents },
  renewalRevenue: { kind: "money", pick: (d) => d.renewalUsdCents },
  trialCount: { kind: "count", pick: (d) => d.trialCount },
  upsellCount: { kind: "count", pick: (d) => d.upsellCount },
  renewalCount: { kind: "count", pick: (d) => d.renewalCount },
};

const usd = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });

export function formatMetric(kind: MetricKind, value: number | null, currency = "USD"): string {
  if (value === null) return "—";
  if (kind === "currency") return new Intl.NumberFormat("en", { style: "currency", currency }).format(value);
  if (kind === "ratio") return `${value.toFixed(2)}×`;
  if (kind === "money") return usd.format(value / 100);
  if (kind === "percent") {
    if (value > 0 && value < 0.005) return "<0.01%";
    return `${(Math.round(value * 100) / 100).toFixed(2)}%`;
  }
  if (kind === "minutes") {
    if (value < 1) return `${Math.round(value * 60)} sec`;
    return `${(Math.round(value * 10) / 10).toLocaleString("en")} min`;
  }
  return Math.round(value).toLocaleString("en");
}

/** Per-day numbers in the shape the cards read, whatever their source. */
export type DynamicsView = {
  days: string[];
  series: Record<string, (number | null)[]>;
  note: string | null;
  /** Calendar the days belong to, e.g. "UTC+3" or an ad account's timezone name. */
  timeZone: string;
};

export function viewFromReport(report: DynamicsReport): DynamicsView {
  const series: Record<string, (number | null)[]> = {};
  for (const [id, { pick }] of Object.entries(METRICS)) series[id] = report.days.map((d: DynamicsDay) => pick(d));
  return { days: report.days.map((d) => d.day), series, note: report.note, timeZone: "UTC+3" };
}

export type Delta = { label: string; dir: -1 | 0 | 1 };

/** The tile preview always compares the first and last of these calendar days, ending today. */
export const PREVIEW_DAYS = 7;

/**
 * Days and series between two inclusive keys, when the view already contains that exact span.
 * Returns null when either day is missing or the days in between are not contiguous.
 */
export function sliceView<T extends { days: string[]; series: object; note: string | null; timeZone: string }>(
  view: T,
  from: string,
  to: string,
  span = PREVIEW_DAYS,
): T | null {
  const start = view.days.indexOf(from);
  const end = view.days.indexOf(to);
  if (start < 0 || end < start || end - start !== span - 1) return null;
  const series: DynamicsView["series"] = {};
  for (const [id, values] of Object.entries(view.series as Record<string, (number | null)[]>)) {
    series[id] = values.slice(start, end + 1);
  }
  return { ...view, days: view.days.slice(start, end + 1), series: series as T["series"], note: null };
}

/** Change from the first reported day in a series to the last. Days with no value are skipped. */
export function spanDelta(kind: MetricKind, values: (number | null)[] | null): Delta | null {
  if (!values) return null;
  const real = values.filter((value): value is number => value !== null);
  if (real.length < 2) return null;
  return deltaOf(kind, real[real.length - 1], real[0]);
}

/** Change from one day to another. Rates move in percentage points, everything else in percent. */
export function deltaOf(kind: MetricKind, current: number | null, previous: number | null): Delta | null {
  if (current === null || previous === null) return null;
  if (kind === "percent") {
    const diff = current - previous;
    if (Math.abs(diff) < 0.005) return { label: "0.00 п.п.", dir: 0 };
    return { label: `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(2)} п.п.`, dir: diff > 0 ? 1 : -1 };
  }
  if (previous === 0) return current === 0 ? { label: "0%", dir: 0 } : null;
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.05) return { label: "0%", dir: 0 };
  return { label: `${pct > 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`, dir: pct > 0 ? 1 : -1 };
}

/** "Dec 14" for a YYYY-MM-DD key. Keys are already UTC+3 calendar days, so format them as-is. */
export function shortDay(key: string, weekday = false): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("ru", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    ...(weekday ? { weekday: "short" } : {}),
  });
}
