import { useFormatter } from "next-intl";
import { curveHeight } from "@/lib/report-metrics";

type Props = { iq: number; youLabel: string; xLabel: string; yLabel: string };

const W = 800;
const H = 340;
const LEFT = 56;
const RIGHT = W - 12;
const TOP = 40;
const BOTTOM = H - 56;
const MIN = 55;
const MAX = 145;

const x = (iq: number) => LEFT + ((iq - MIN) / (MAX - MIN)) * (RIGHT - LEFT);
const y = (h: number) => BOTTOM - h * (BOTTOM - TOP);

/** Normal distribution (mean 100, sd 15) with a marker at the member's IQ. Pure SVG, no chart library. */
export function BellCurve({ iq, youLabel, xLabel, yLabel }: Props) {
  const format = useFormatter();
  const points: [number, number][] = [];
  for (let v = MIN; v <= MAX; v += 1) points.push([x(v), y(curveHeight(v))]);
  const line = points.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const area = `${line} L${x(MAX)} ${BOTTOM} L${x(MIN)} ${BOTTOM} Z`;
  const mx = x(Math.min(MAX, Math.max(MIN, iq)));
  const anchor = mx > W - 110 ? "end" : "middle";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${youLabel}`} className="h-auto w-full">
      <defs>
        <linearGradient id="bell-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: "var(--iq-primary)", stopOpacity: 0.22 }} />
          <stop offset="100%" style={{ stopColor: "var(--iq-primary)", stopOpacity: 0.02 }} />
        </linearGradient>
      </defs>

      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line x1={LEFT} x2={RIGHT} y1={y(t / 100)} y2={y(t / 100)} className="stroke-line" strokeWidth={t === 0 ? 1.5 : 1} strokeDasharray={t === 0 ? undefined : "2 5"} />
          <text x={LEFT - 10} y={y(t / 100) + 4} textAnchor="end" className="fill-muted-2" fontSize="12">
            {format.number(t / 100, { style: "percent" })}
          </text>
        </g>
      ))}

      {[75, 100, 125].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={TOP} y2={BOTTOM} className="stroke-line" strokeDasharray="3 5" />
          <text x={x(t)} y={BOTTOM + 20} textAnchor="middle" className="fill-muted" fontSize="13">
            {format.number(t)}
          </text>
        </g>
      ))}

      <path d={area} fill="url(#bell-fill)" />
      <path d={line} fill="none" className="stroke-brand" strokeWidth="2.5" strokeLinejoin="round" />

      <line x1={mx} x2={mx} y1={TOP - 8} y2={BOTTOM} className="stroke-ink" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx={mx} cy={y(curveHeight(iq))} r="6" className="fill-brand stroke-surface" strokeWidth="3" />
      <text x={mx} y={TOP - 16} textAnchor={anchor} className="fill-ink" fontSize="16" fontWeight="700">
        {youLabel}
      </text>

      <text x={(LEFT + RIGHT) / 2} y={H - 8} textAnchor="middle" className="fill-muted" fontSize="13">
        {xLabel}
      </text>
      <text transform={`translate(14 ${(TOP + BOTTOM) / 2}) rotate(-90)`} textAnchor="middle" className="fill-muted" fontSize="13">
        {yLabel}
      </text>
    </svg>
  );
}
