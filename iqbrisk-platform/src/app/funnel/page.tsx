import { unlockFunnel } from "./actions";
import { hasFunnelAccess } from "@/lib/funnel-access";
import { checkoutFormReport, funnelReport, paymentMethodReport, type CheckoutFormReport, type FunnelRow, type PaymentMethodGroup } from "@/lib/funnel";

type Range = "7" | "30" | "all";

const RANGES: { id: Range; label: string }[] = [
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "all", label: "All time" },
];

function rangeOf(value: string | undefined): Range {
  return value === "7" || value === "30" ? value : "all";
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Midnight UTC of a real calendar day. Invalid dates are ignored. */
function utcDay(value: string | undefined): Date | null {
  if (!value) return null;
  const match = DAY.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

function dayKey(date: Date) {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

function nextUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1));
}

/** Share of the comparison step. Sub-1% stays visible instead of rounding to 0%. */
function continuedLabel(value: number | null) {
  if (value === null) return "—";
  if (value > 0 && value < 0.5) return "<1%";
  return `${Math.round(value)}%`;
}

function StepRows({ rows }: { rows: FunnelRow[] }) {
  return rows.map((row) => {
    const reach = row.continued === null ? 0 : Math.min(row.continued, 100);
    return (
      <tr key={row.id} className="border-t border-line">
        <td className="px-3 py-1.5">
          <div className="relative min-h-8 overflow-hidden rounded-lg bg-surface-2">
            <div
              className="absolute inset-y-0 left-0 bg-brand/20"
              style={{ width: `${reach}%`, minWidth: row.people > 0 && reach < 100 ? 2 : undefined }}
              aria-hidden
            />
            <span className="relative flex min-h-8 items-center px-2">{row.label}</span>
          </div>
        </td>
        <td className="px-4 py-2.5 text-right tabular-nums">{row.people}</td>
        <td className="px-4 py-2.5 text-right tabular-nums">{continuedLabel(row.continued)}</td>
      </tr>
    );
  });
}

function CheckoutForm({ report }: { report: CheckoutFormReport }) {
  return (
    <>
      <h2 className="mt-10 text-xl font-extrabold">Checkout form</h2>
      <p className="mt-2 text-sm text-muted">
        Time the payment form stayed open, and whether someone clicked the card number, card date, card CVC, or Pay. Clicked Pay is the button press, whether or not the payment went through. Share is of people who opened payment. These rows start with this change, so earlier visits remain only in the tables above.
      </p>
      <p className="mt-3 text-sm">
        Median time on the form: <span className="font-extrabold">{report.median}</span>
      </p>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="w-[68%] px-4 py-3 font-semibold">Time on the form</th>
              <th className="px-4 py-3 text-right font-semibold">People</th>
              <th className="px-4 py-3 text-right font-semibold">Share</th>
            </tr>
          </thead>
          <tbody>
            <StepRows rows={report.buckets} />
          </tbody>
        </table>
      </div>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="w-[68%] px-4 py-3 font-semibold">Click</th>
              <th className="px-4 py-3 text-right font-semibold">People</th>
              <th className="px-4 py-3 text-right font-semibold">Share</th>
            </tr>
          </thead>
          <tbody>
            <StepRows rows={report.clicks} />
          </tbody>
        </table>
      </div>
    </>
  );
}

function PaymentGroups({ groups }: { groups: PaymentMethodGroup[] }) {
  return groups.map((group) => (
    <tbody key={group.id}>
      <tr className="border-t border-line">
        <th colSpan={3} className="px-4 pt-4 pb-1 text-left">
          <div className="font-extrabold text-ink">{group.title}</div>
          <div className="text-xs font-medium text-muted">{group.note}</div>
        </th>
      </tr>
      <StepRows rows={group.rows} />
    </tbody>
  ));
}

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ range?: string; error?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  if (!(await hasFunnelAccess())) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-12">
        <form action={unlockFunnel} className="card w-full max-w-sm space-y-4 p-6">
          <h1 className="text-xl font-extrabold">Quiz funnel</h1>
          <p className="text-sm text-muted">Enter the analytics password to see where people leave the quiz.</p>
          {sp.error && <p className="text-sm font-semibold text-red-700">That password is not right.</p>}
          <input
            name="secret"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-line bg-white px-3 py-2"
            aria-label="Analytics password"
          />
          <button className="btn btn-primary btn-block">Open</button>
        </form>
      </main>
    );
  }

  const fromDay = utcDay(sp.from);
  const toDay = utcDay(sp.to);
  const custom = fromDay && toDay ? (fromDay.getTime() <= toDay.getTime() ? { from: fromDay, to: toDay } : { from: toDay, to: fromDay }) : null;
  const range = custom ? null : rangeOf(sp.range);
  const since = custom ? custom.from : range === "all" ? null : new Date(Date.now() - Number(range) * 86_400_000);
  const until = custom ? nextUtcDay(custom.to) : null;
  const rows = funnelReport(since, until);
  const methods = paymentMethodReport(since, until);
  const checkout = checkoutFormReport(since, until);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-2xl font-extrabold">Quiz funnel</h1>
      <p className="mt-2 text-sm text-muted">
        People who reached each step. Continued is the share of the first step, and the bar shows that same share. Bought the trial and Bought the upsell count completed payments. Logged into the dashboard is the last step.
      </p>
      <nav className="mt-4 flex gap-4 text-sm">
        {RANGES.map((item) => (
          <a key={item.id} href={item.id === "all" ? "/funnel" : `/funnel?range=${item.id}`} className={item.id === range ? "font-extrabold text-brand" : "text-muted hover:text-ink"}>
            {item.label}
          </a>
        ))}
      </nav>
      <form action="/funnel" className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1 text-muted">
          From
          <input type="date" name="from" defaultValue={custom ? dayKey(custom.from) : ""} className="rounded-xl border border-line bg-white px-3 py-2 text-ink" />
        </label>
        <label className="flex flex-col gap-1 text-muted">
          To
          <input type="date" name="to" defaultValue={custom ? dayKey(custom.to) : ""} className="rounded-xl border border-line bg-white px-3 py-2 text-ink" />
        </label>
        <button className="btn btn-primary">Show</button>
      </form>
      <p className="mt-2 text-xs text-muted">Days run from midnight to midnight UTC. The same date in both fields is that one day.</p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="w-[68%] px-4 py-3 font-semibold">Step</th>
              <th className="px-4 py-3 text-right font-semibold">Reached</th>
              <th className="px-4 py-3 text-right font-semibold">Continued</th>
            </tr>
          </thead>
          <tbody>
            <StepRows rows={rows} />
          </tbody>
        </table>
      </div>
      <CheckoutForm report={checkout} />
      <h2 className="mt-10 text-xl font-extrabold">Payment methods</h2>
      <p className="mt-2 text-sm text-muted">
        Clicked a method counts the button press, including people who left without paying. Bought the trial with and Bought the upsell with are the method Stripe charged.
      </p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="w-[68%] px-4 py-3 font-semibold">Method</th>
              <th className="px-4 py-3 text-right font-semibold">People</th>
              <th className="px-4 py-3 text-right font-semibold">Share</th>
            </tr>
          </thead>
          <PaymentGroups groups={methods} />
        </table>
      </div>
    </main>
  );
}
