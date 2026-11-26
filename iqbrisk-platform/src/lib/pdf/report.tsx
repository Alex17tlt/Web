import {
  Circle,
  Document,
  Image as PdfImage,
  Line,
  Page,
  Path,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View,
  type DocumentProps,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import type { ReactElement } from "react";
import type { Level, ReportData } from "@/lib/report";
import { registerPdfFonts } from "./register";

const BRAND = "#315cff";
const BRAND_2 = "#7c3dff";
const ACCENT = "#13b8a6";
const INK = "#101827";
const MUTED = "#5e6b7d";
const LINE = "#e6edf8";
const SOFT = "#eef3fb";

/* Bell curve geometry (IQ 55–145) */
const CW = 515;
const CH = 120;
const MIN = 55;
const MAX = 145;
const clampIq = (iq: number) => Math.min(MAX, Math.max(MIN, iq));
const xOf = (iq: number) => ((clampIq(iq) - MIN) / (MAX - MIN)) * CW;
const yOf = (iq: number) => CH - 4 - (CH - 16) * Math.exp(-(((iq - 100) / 15) ** 2) / 2);
function curvePath(to = MAX, closed = false) {
  let d = "";
  for (let iq = MIN; iq <= to; iq++) d += `${d ? "L" : "M"}${xOf(iq).toFixed(1)},${yOf(iq).toFixed(1)}`;
  if (closed) d += `L${xOf(to).toFixed(1)},${CH}L0,${CH}Z`;
  return d;
}

const BADGE: Record<Level, { backgroundColor: string; color: string }> = {
  strength: { backgroundColor: "#d1fae5", color: "#065f46" },
  solid: { backgroundColor: "#e0e7ff", color: "#3730a3" },
  grow: { backgroundColor: "#fef3c7", color: "#92400e" },
};

const s = StyleSheet.create({
  page: { paddingTop: 0, paddingBottom: 56, paddingHorizontal: 40, fontFamily: "Inter", fontSize: 10.5, color: INK, lineHeight: 1.45 },
  bar: { flexDirection: "row", height: 6, marginHorizontal: -40, marginBottom: 28 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center" },
  mark: { width: 26, height: 26, borderRadius: 8, backgroundColor: BRAND, justifyContent: "center", alignItems: "center", marginRight: 7 },
  markText: { color: "#fff", fontSize: 9.5, fontWeight: 800 },
  brandText: { fontSize: 14, fontWeight: 800 },
  kicker: { fontSize: 9, fontWeight: 700, color: MUTED, letterSpacing: 1.5, textTransform: "uppercase" },
  prepared: { marginTop: 26, fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  name: { marginTop: 2, fontSize: 24, fontWeight: 800, color: BRAND },
  metaRow: { marginTop: 12, flexDirection: "row", alignItems: "center", borderTop: `1pt solid ${LINE}`, borderBottom: `1pt solid ${LINE}`, paddingVertical: 8 },
  metaCol: { flex: 1 },
  metaLabel: { fontSize: 7.5, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  metaValue: { fontSize: 10, fontWeight: 700 },
  qr: { width: 46, height: 46 },
  h1: { fontSize: 18, fontWeight: 800, marginTop: 30, marginBottom: 6 },
  h2: { fontSize: 13, fontWeight: 800, marginTop: 22, marginBottom: 8 },
  h3: { fontSize: 12, fontWeight: 800 },
  body: { color: INK },
  muted: { color: MUTED },
  scoreRow: { flexDirection: "row", alignItems: "center" },
  ring: { width: 104, height: 104, borderRadius: 52, border: `7pt solid ${BRAND}`, justifyContent: "center", alignItems: "center", marginRight: 20 },
  ringScore: { fontSize: 34, fontWeight: 800, lineHeight: 1 },
  ringLabel: { fontSize: 7, color: MUTED, marginTop: 3, textTransform: "uppercase", letterSpacing: 0.5 },
  scoreText: { flex: 1 },
  bandLabel: { fontSize: 15, fontWeight: 800 },
  diff: { marginTop: 2, fontWeight: 700, color: BRAND },
  youTag: { position: "absolute", top: 0, backgroundColor: ACCENT, color: "#fff", fontSize: 8, fontWeight: 700, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  axis: { position: "relative", height: 14, marginTop: 2 },
  axisLabel: { position: "absolute", width: 20, textAlign: "center", fontSize: 8, color: MUTED },
  caption: { marginTop: 6, fontSize: 9, color: MUTED },
  barRow: { flexDirection: "row", alignItems: "center", marginTop: 9 },
  barName: { width: 120, fontWeight: 700 },
  track: { flex: 1, height: 9, borderRadius: 5, backgroundColor: LINE, overflow: "hidden" },
  fill: { height: 9, borderRadius: 5, backgroundColor: BRAND },
  barScore: { width: 30, textAlign: "right", fontWeight: 700 },
  badge: { marginLeft: 8, width: 92, textAlign: "center", fontSize: 8, fontWeight: 700, paddingVertical: 2, borderRadius: 6 },
  twoCol: { flexDirection: "row", marginTop: 18, gap: 12 },
  box: { flex: 1, backgroundColor: SOFT, borderRadius: 10, padding: 12 },
  boxTitle: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  domainCard: { marginTop: 12, border: `1pt solid ${LINE}`, borderRadius: 10, padding: 12 },
  domainHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  small: { marginTop: 6, fontSize: 8, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: 0.8 },
  bullet: { marginTop: 2, paddingLeft: 6 },
  tr: { flexDirection: "row", borderBottom: `1pt solid ${LINE}`, paddingVertical: 6, paddingHorizontal: 8 },
  trCurrent: { backgroundColor: SOFT },
  tdRange: { width: 90, fontWeight: 700 },
  tdLabel: { flex: 1 },
  disclaimer: { marginTop: 24, backgroundColor: SOFT, borderRadius: 10, padding: 12 },
  footer: { position: "absolute", bottom: 22, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: MUTED, borderTop: `1pt solid ${LINE}`, paddingTop: 6 },
});

function ColorBar() {
  return (
    <View style={s.bar} fixed>
      <View style={{ flex: 1, backgroundColor: BRAND }} />
      <View style={{ flex: 1, backgroundColor: BRAND_2 }} />
      <View style={{ flex: 1, backgroundColor: ACCENT }} />
    </View>
  );
}

function Footer({ r }: { r: ReportData }) {
  return (
    <View style={s.footer} fixed>
      <Text>
        IQBrisk · {r.name} · {r.code}
      </Text>
      <Text
        render={({ pageNumber, totalPages }) =>
          r.labels.page.replace("{current}", String(pageNumber)).replace("{total}", String(totalPages))
        }
      />
    </View>
  );
}

function ReportDocument({ r, qr }: { r: ReportData; qr: string }) {
  const l = r.labels;
  const markX = xOf(r.iq);
  const ja = r.locale === "ja";
  const page = ja ? [s.page, { fontFamily: "NotoSansJP" }] : s.page;
  const quiet = ja ? { letterSpacing: 0, textTransform: "none" as const } : {};

  return (
    <Document title={`IQBrisk – ${l.title} – ${r.name}`} author="IQBrisk" language={r.locale}>
      {/* 1. Summary */}
      <Page size="A4" style={page}>
        <ColorBar />
        <View style={s.header}>
          <View style={s.brand}>
            <View style={s.mark}>
              <Text style={s.markText}>IQ</Text>
            </View>
            <Text style={s.brandText}>IQBrisk</Text>
          </View>
          <Text style={[s.kicker, quiet]}>{l.title}</Text>
        </View>

        <Text style={[s.prepared, quiet]}>{l.preparedFor}</Text>
        <Text style={s.name}>{r.name}</Text>
        <View style={s.metaRow}>
          <View style={s.metaCol}>
            <Text style={[s.metaLabel, quiet]}>{l.date}</Text>
            <Text style={s.metaValue}>{r.date}</Text>
          </View>
          <View style={s.metaCol}>
            <Text style={[s.metaLabel, quiet]}>{l.id}</Text>
            <Text style={s.metaValue}>{r.code}</Text>
          </View>
          <PdfImage src={qr} style={s.qr} />
        </View>

        <Text style={s.h2}>{l.summaryTitle}</Text>
        <View style={s.scoreRow}>
          <View style={s.ring}>
            <Text style={s.ringScore}>{r.iq}</Text>
            <Text style={[s.ringLabel, quiet]}>{l.score}</Text>
          </View>
          <View style={s.scoreText}>
            <Text style={s.bandLabel}>{r.band.label}</Text>
            <Text style={s.diff}>{r.diffText}</Text>
            <Text style={[s.muted, { marginTop: 4 }]}>{r.percentileText}</Text>
          </View>
        </View>
        <Text style={[s.body, { marginTop: 12 }]}>{r.band.text}</Text>

        <Text style={s.h2}>{l.curveTitle}</Text>
        <View style={{ position: "relative" }}>
          <Svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`}>
            <Path d={curvePath(Math.round(clampIq(r.iq)), true)} fill={BRAND} fillOpacity={0.16} />
            <Path d={curvePath()} stroke={BRAND} strokeWidth={2} fill="none" />
            <Line x1={markX} y1={14} x2={markX} y2={CH} stroke={ACCENT} strokeWidth={2} />
            <Circle cx={markX} cy={yOf(clampIq(r.iq))} r={4} fill={ACCENT} />
          </Svg>
          <Text style={[s.youTag, { left: Math.min(CW - 50, Math.max(0, markX - 18)) }]}>
            {l.you}: {r.iq}
          </Text>
        </View>
        <View style={s.axis}>
          {[70, 85, 100, 115, 130].map((v) => (
            <Text key={v} style={[s.axisLabel, { left: xOf(v) - 10 }]}>
              {v}
            </Text>
          ))}
        </View>
        <Text style={s.caption}>{l.curveCaption}</Text>
        <Footer r={r} />
      </Page>

      {/* 2. Profile + area details (wraps onto further pages as needed) */}
      <Page size="A4" style={page}>
        <ColorBar />
        <Text style={[s.h1, { marginTop: 0 }]}>{l.profileTitle}</Text>
        <Text style={s.muted}>{l.profileIntro}</Text>
        <View style={{ marginTop: 6 }}>
          {r.domains.map((d) => (
            <View key={d.key} style={s.barRow}>
              <Text style={s.barName}>{d.name}</Text>
              <View style={s.track}>
                <View style={[s.fill, { width: `${d.score}%` }]} />
              </View>
              <Text style={s.barScore}>{d.score}</Text>
              <Text style={[s.badge, BADGE[d.level]]}>{d.levelLabel}</Text>
            </View>
          ))}
        </View>
        <View style={s.twoCol}>
          <View style={s.box}>
            <Text style={[s.boxTitle, { color: "#065f46" }, quiet]}>{l.strengths}</Text>
            {r.strengths.map((x) => (
              <Text key={x}>• {x}</Text>
            ))}
          </View>
          <View style={s.box}>
            <Text style={[s.boxTitle, { color: "#92400e" }, quiet]}>{l.focus}</Text>
            {r.focus.map((x) => (
              <Text key={x}>• {x}</Text>
            ))}
          </View>
        </View>

        <Text style={s.h1}>{l.detailsTitle}</Text>
        {r.domains.map((d) => (
          <View key={d.key} style={s.domainCard} wrap={false}>
            <View style={s.domainHead}>
              <Text style={s.h3}>{d.name}</Text>
              <Text style={[s.badge, BADGE[d.level]]}>
                {d.levelLabel} · {d.score}
              </Text>
            </View>
            <Text style={[s.small, quiet]}>{l.about}</Text>
            <Text>{d.about}</Text>
            <Text style={[s.small, quiet]}>{l.result}</Text>
            <Text>{d.meaning}</Text>
            <Text style={[s.small, quiet]}>{l.tips}</Text>
            {d.tips.map((tip) => (
              <Text key={tip} style={s.bullet}>
                • {tip}
              </Text>
            ))}
          </View>
        ))}
        <Footer r={r} />
      </Page>

      {/* 3. How to read + disclaimer */}
      <Page size="A4" style={page}>
        <ColorBar />
        <Text style={[s.h1, { marginTop: 0 }]}>{l.readTitle}</Text>
        {l.read.map((p) => (
          <Text key={p} style={{ marginTop: 8 }}>
            {p}
          </Text>
        ))}
        <Text style={s.h2}>{l.bandsTitle}</Text>
        <View style={{ borderTop: `1pt solid ${LINE}` }}>
          {r.bands.map((b) => (
            <View key={b.range} style={b.current ? [s.tr, s.trCurrent] : s.tr}>
              <Text style={s.tdRange}>{b.range}</Text>
              <Text style={[s.tdLabel, b.current ? { fontWeight: 700, color: BRAND } : {}]}>{b.label}</Text>
            </View>
          ))}
        </View>
        <View style={s.disclaimer}>
          <Text style={s.h3}>{l.disclaimerTitle}</Text>
          <Text style={[s.muted, { marginTop: 4 }]}>{l.disclaimer}</Text>
        </View>
        <Footer r={r} />
      </Page>
    </Document>
  );
}

export async function renderReportPdf(r: ReportData) {
  registerPdfFonts();
  const qr = await QRCode.toDataURL(r.verifyUrl, { margin: 0, width: 240, color: { dark: INK, light: "#ffffff" } });
  const buffer = await renderToBuffer((<ReportDocument r={r} qr={qr} />) as ReactElement<DocumentProps>);
  return new Uint8Array(buffer);
}