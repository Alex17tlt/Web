import { unlockFunnel } from "./actions";
import { hasFunnelAccess } from "@/lib/funnel-access";
import { funnelReport } from "@/lib/funnel";

type Range = "7" | "30" | "all";

const RANGES: { id: Range; label: string }[] = [
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "all", label: "All time" },
];

function rangeOf(value: string | undefined): Range {
  return value === "7" || value === "30" ? value : "all";
}

/** Share of the first step. Sub-1% stays visible instead of rounding to 0%. */
function continuedLabel(value: number | null) {
  if (value === null) return "—";
  if (value > 0 && value < 0.5) return "<1%";
  return `${Math.round(value)}%`;
}

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ range?: string; error?: string }> }) {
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

  const range = rangeOf(sp.range);
  const since = range === "all" ? null : new Date(Date.now() - Number(range) * 86_400_000);
  const rows = funnelReport(since);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-2xl font-extrabold">Quiz funnel</h1>
      <p className="mt-2 text-sm text-muted">
        People who reached each step. Continued is the share of the first step, and the bar shows that same share. Dropped is how many of the previous step did not reach this one. Bought the trial and Bought the upsell count completed payments. Logged into the dashboard is the last step.
      </p>
      <nav className="mt-4 flex gap-4 text-sm">
        {RANGES.map((item) => (
          <a key={item.id} href={item.id === "all" ? "/funnel" : `/funnel?range=${item.id}`} className={item.id === range ? "font-extrabold text-brand" : "text-muted hover:text-ink"}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="w-[52%] px-4 py-3 font-semibold">Step</th>
              <th className="px-4 py-3 text-right font-semibold">Reached</th>
              <th className="px-4 py-3 text-right font-semibold">Continued</th>
              <th className="px-4 py-3 text-right font-semibold">Dropped</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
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
                  <td className="px-4 py-2.5 text-right tabular-nums">{row.dropped === null ? "—" : row.dropped}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
