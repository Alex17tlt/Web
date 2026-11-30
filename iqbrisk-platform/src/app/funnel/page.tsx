import { unlockFunnel } from "./actions";
import { hasFunnelAccess } from "@/lib/funnel-access";
import {
  checkoutFormReport,
  funnelComparisonReport,
  funnelReport,
  paymentMethodReport,
  type CheckoutFormReport,
  type FlowComparisonRow,
  type FunnelRow,
  type PaymentMethodGroup,
} from "@/lib/funnel";
import { getQuizFlows } from "@/lib/quiz-flows";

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
        How long the payment form stayed open. Share is of people who opened payment.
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

function FlowComparisonTable({ comparison, activeFlow }: { comparison: FlowComparisonRow[]; activeFlow: string }) {
  return (
    <div className="card mt-4 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="px-4 py-3 font-semibold">Test Variant</th>
            <th className="px-4 py-3 text-right font-semibold">Visitors</th>
            <th className="px-4 py-3 text-right font-semibold">Completed</th>
            <th className="px-4 py-3 text-right font-semibold">Leads</th>
            <th className="px-4 py-3 text-right font-semibold">Checkout</th>
            <th className="px-4 py-3 text-right font-semibold">Trial Bought</th>
            <th className="px-4 py-3 text-right font-semibold">Conversion</th>
          </tr>
        </thead>
        <tbody>
          {comparison.map((row) => (
            <tr
              key={row.flowId}
              className={`border-t border-line ${row.flowId === activeFlow ? "bg-brand/5 font-semibold" : ""}`}
            >
              <td className="px-4 py-3">
                <div className="font-bold text-ink">{row.name}</div>
                <div className="text-xs text-muted font-mono">{row.flowId}</div>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{row.visitors}</td>
              <td className="px-4 py-3 text-right tabular-nums">{row.completedQuiz}</td>
              <td className="px-4 py-3 text-right tabular-nums">{row.emailLeads}</td>
              <td className="px-4 py-3 text-right tabular-nums">{row.openedPayment}</td>
              <td className="px-4 py-3 text-right tabular-nums font-extrabold text-ink">{row.boughtTrial}</td>
              <td className="px-4 py-3 text-right tabular-nums font-extrabold text-brand">
                {continuedLabel(row.conversionRate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function buildNavUrl(params: { range?: string; flow?: string; from?: string; to?: string }) {
  const p = new URLSearchParams();
  if (params.range && params.range !== "all") p.set("range", params.range);
  if (params.flow && params.flow !== "all") p.set("flow", params.flow);
  if (params.from) p.set("from", params.from);
  if (params.to) p.set("to", params.to);
  const q = p.toString();
  return q ? `/funnel?${q}` : "/funnel";
}

export default async function FunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; error?: string; from?: string; to?: string; flow?: string }>;
}) {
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

  const flows = getQuizFlows();
  const availableFlows = Object.values(flows);
  const activeFlow = sp.flow && (sp.flow === "all" || flows[sp.flow]) ? sp.flow : "all";

  const fromDay = utcDay(sp.from);
  const toDay = utcDay(sp.to);
  const custom = fromDay && toDay ? (fromDay.getTime() <= toDay.getTime() ? { from: fromDay, to: toDay } : { from: toDay, to: fromDay }) : null;
  const range = custom ? null : rangeOf(sp.range);
  const since = custom ? custom.from : range === "all" ? null : new Date(Date.now() - Number(range) * 86_400_000);
  const until = custom ? nextUtcDay(custom.to) : null;

  const comparison = funnelComparisonReport(since, until);
  const selectedFlowId = activeFlow === "all" ? null : activeFlow;
  const rows = funnelReport(since, until, selectedFlowId);
  const methods = paymentMethodReport(since, until, selectedFlowId);
  const checkout = checkoutFormReport(since, until, selectedFlowId);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-2xl font-extrabold">Quiz funnel & split tests</h1>
      <p className="mt-2 text-sm text-muted">
        People who reached each step. Continued is the share of the first step, and the bar shows that same share.
        Bought the trial and Bought the upsell count completed payments. Logged into the dashboard is the last step.
      </p>

      {/* Test Variant Selector (shown when split tests are configured) */}
      {availableFlows.length > 1 && (
        <div className="mt-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Test Variant</div>
          <nav className="mt-2 flex flex-wrap gap-2 text-sm">
            <a
              href={buildNavUrl({ range: range ?? undefined, flow: "all", from: sp.from, to: sp.to })}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeFlow === "all" ? "bg-brand text-white font-extrabold" : "bg-surface-2 text-muted hover:text-ink"
              }`}
            >
              All Variants
            </a>
            {availableFlows.map((f) => (
              <a
                key={f.id}
                href={buildNavUrl({ range: range ?? undefined, flow: f.id, from: sp.from, to: sp.to })}
                className={`rounded-lg px-3 py-1.5 transition ${
                  activeFlow === f.id ? "bg-brand text-white font-extrabold" : "bg-surface-2 text-muted hover:text-ink"
                }`}
              >
                {f.name}
              </a>
            ))}
          </nav>
        </div>
      )}

      {/* Date Range Navigation */}
      <div className="mt-5">
        <div className="text-xs font-bold uppercase tracking-wider text-muted">Time Range</div>
        <nav className="mt-2 flex gap-4 text-sm">
          {RANGES.map((item) => (
            <a
              key={item.id}
              href={buildNavUrl({ range: item.id, flow: activeFlow, from: undefined, to: undefined })}
              className={item.id === range ? "font-extrabold text-brand" : "text-muted hover:text-ink"}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <form action="/funnel" className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        {activeFlow !== "all" && <input type="hidden" name="flow" value={activeFlow} />}
        <label className="flex flex-col gap-1 text-muted">
          From
          <input
            type="date"
            name="from"
            defaultValue={custom ? dayKey(custom.from) : ""}
            className="rounded-xl border border-line bg-white px-3 py-2 text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-muted">
          To
          <input
            type="date"
            name="to"
            defaultValue={custom ? dayKey(custom.to) : ""}
            className="rounded-xl border border-line bg-white px-3 py-2 text-ink"
          />
        </label>
        <button className="btn btn-primary">Show</button>
      </form>
      <p className="mt-2 text-xs text-muted">Days run from midnight to midnight UTC. The same date in both fields is that one day.</p>

      {/* Split Test Comparison Scorecard (shown when split tests are configured) */}
      {availableFlows.length > 1 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold">Variant comparison</h2>
          <p className="mt-1 text-sm text-muted">Side-by-side performance comparison across all configured test funnels.</p>
          <FlowComparisonTable comparison={comparison} activeFlow={activeFlow} />
        </>
      )}

      {/* Step-by-Step Drop-Off Funnel */}
      <div className="mt-10 flex items-baseline justify-between">
        <div>
          <h2 className="text-xl font-extrabold">
            {activeFlow === "all" ? "Step-by-step drop-off" : `${flows[activeFlow]?.name ?? activeFlow} steps`}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {activeFlow === "all"
              ? "All visitors across any flow. For flow-specific screen sequences, select a variant above."
              : `Exact screen sequence configured for "${flows[activeFlow]?.name}".`}
          </p>
        </div>
      </div>

      <div className="card mt-4 overflow-x-auto">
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
        Clicked a method counts the button press, including people who left without paying. Bought the trial with and Bought the upsell with are the method Stripe charged. Trial declined or blocked and Upsell declined or blocked are Stripe refusals, counted once per person, including people who later paid.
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
