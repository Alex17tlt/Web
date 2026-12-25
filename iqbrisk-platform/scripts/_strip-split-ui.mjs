import fs from "node:fs";

const p = "C:/Users/Alex/PycharmProjects/Web/iqbrisk-platform/src/app/funnel/page.tsx";
const raw = fs.readFileSync(p, "utf8");
const nl = raw.includes("\r\n") ? "\r\n" : "\n";
const lines = raw.split(/\r?\n/);

if (lines[84] !== "const Q2_SPLIT_MIN_SAMPLE = 30;") {
  throw new Error(`Unexpected line 85: ${lines[84]}`);
}
if (lines[375] !== "function StepRows({") {
  throw new Error(`Unexpected line 376: ${lines[375]}`);
}

const before = lines.slice(0, 84);
const afterStep = lines.slice(444);
const stepRows = [
  "function StepRows({",
  "  rows,",
  "  showDrop = true,",
  "}: {",
  "  rows: FunnelRow[];",
  "  showDrop?: boolean;",
  "}) {",
  "  return rows.map((row) => {",
  "    const reach = row.continued === null ? 0 : Math.min(row.continued, 100);",
  "    const hasLeak = showDrop && row.dropFromPrev !== null && row.dropFromPrev !== undefined && row.dropFromPrev >= 15;",
  "    return (",
  '      <tr key={row.id} className="border-t border-line transition-colors hover:bg-surface-2/40">',
  '        <td className="px-3 py-1.5">',
  '          <div className="relative min-h-8 overflow-hidden rounded-lg bg-surface-2">',
  "            <div",
  '              className="absolute inset-y-0 left-0 bg-brand/20"',
  "              style={{ width: `${reach}%`, minWidth: row.people > 0 && reach < 100 ? 2 : undefined }}",
  "              aria-hidden",
  "            />",
  '            <div className="relative flex min-h-8 items-center justify-between gap-2 px-3">',
  '              <span className="flex items-center gap-2 font-medium text-ink">',
  "                {row.label}",
  "              </span>",
  "              {hasLeak && (",
  '                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">',
  "                  Отток -{row.dropFromPrev}%",
  "                </span>",
  "              )}",
  "            </div>",
  "          </div>",
  "        </td>",
  '        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-ink">{row.people.toLocaleString()}</td>',
  '        <td className="px-4 py-2.5 text-right tabular-nums font-medium text-muted">{continuedLabel(row.continued)}</td>',
  "        {showDrop && (",
  '          <td className="px-4 py-2.5 text-right tabular-nums">',
  "            {row.dropFromPrev !== null && row.dropFromPrev !== undefined ? (",
  '              <span className={row.dropFromPrev >= 15 ? "font-bold text-rose-600" : row.dropFromPrev > 0 ? "text-muted" : "text-emerald-600"}>',
  '                {row.dropFromPrev > 0 ? `-${row.dropFromPrev}%` : "0%"}',
  "              </span>",
  "            ) : (",
  '              <span className="text-muted">—</span>',
  "            )}",
  "          </td>",
  "        )}",
  "      </tr>",
  "    );",
  "  });",
  "}",
];

fs.writeFileSync(p, [...before, "", ...stepRows, ...afterStep].join(nl));
console.log("stripped split UI", { before: before.length, stepRows: stepRows.length, after: afterStep.length });
