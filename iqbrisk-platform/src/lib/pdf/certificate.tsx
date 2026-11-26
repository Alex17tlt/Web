import { Document, Image as PdfImage, Link, Page, renderToBuffer, StyleSheet, Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import type { CertificateData } from "@/lib/certificate";
import QRCode from "qrcode";
import { registerPdfFonts } from "./register";

const BRAND = "#315cff";
const BRAND_2 = "#7c3dff";
const ACCENT = "#13b8a6";
const INK = "#101827";
const MUTED = "#5e6b7d";
const LINE = "#e6edf8";



const s = StyleSheet.create({
  page: { padding: 24, backgroundColor: "#eef3fb", fontFamily: "Inter", color: INK },
  frame: { flexGrow: 1, backgroundColor: "#ffffff", borderRadius: 16, border: `1pt solid ${LINE}`, overflow: "hidden" },
  bar: { flexDirection: "row", height: 8 },
  body: { flexGrow: 1, paddingTop: 24, paddingBottom: 20, paddingHorizontal: 48 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center" },
  mark: { width: 30, height: 30, borderRadius: 9, backgroundColor: BRAND, justifyContent: "center", alignItems: "center", marginRight: 8 },
  markText: { color: "#ffffff", fontSize: 11, fontWeight: 800 },
  brandText: { fontSize: 16, fontWeight: 800 },
  codeTop: { fontSize: 9, color: MUTED, letterSpacing: 1 },
  center: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 34, fontWeight: 800, letterSpacing: 6, textTransform: "uppercase" },
  subtitle: { marginTop: 4, fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 },
  certifies: { marginTop: 22, fontSize: 12, color: MUTED },
  name: { marginTop: 8, fontWeight: 800, color: BRAND, textAlign: "center" },
  rule: { marginTop: 8, width: 320, height: 1, backgroundColor: LINE },
  completed: { marginTop: 12, fontSize: 11.5, color: MUTED, textAlign: "center", maxWidth: 470, lineHeight: 1.45 },
  ring: { marginTop: 14, width: 96, height: 96, borderRadius: 48, border: `5pt solid ${BRAND}`, justifyContent: "center", alignItems: "center" },
  score: { fontSize: 36, fontWeight: 800 },
  percentile: { marginTop: 10, fontSize: 11, fontWeight: 700 },
  footer: { flexDirection: "row", borderTop: `1pt solid ${LINE}`, paddingTop: 12 },
  col: { flex: 1 },
  label: { fontSize: 8, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  value: { marginTop: 3, fontSize: 10, fontWeight: 700, color: INK, textDecoration: "none" },
  disclaimer: { marginTop: 10, fontSize: 7.5, color: "#7a8797", textAlign: "center" },
});

function CertificateDocument(c: CertificateData & { qr: string }) {
  const nameSize = c.name.length > 32 ? 24 : c.name.length > 22 ? 30 : 36;
  const ja = c.locale === "ja";
  const page = ja ? [s.page, { fontFamily: "NotoSansJP" }] : s.page;
  const quiet = ja ? { letterSpacing: 0, textTransform: "none" as const } : {};
  return (
    <Document title={`IQBrisk – ${c.labels.title} – ${c.name}`} author="IQBrisk" language={c.locale}>
      <Page size="A4" orientation="landscape" style={page} wrap={false}>
        <View style={s.frame}>
          <View style={s.bar}>
            <View style={{ flex: 1, backgroundColor: BRAND }} />
            <View style={{ flex: 1, backgroundColor: BRAND_2 }} />
            <View style={{ flex: 1, backgroundColor: ACCENT }} />
          </View>
          <View style={s.body}>
            <View style={s.header}>
              <View style={s.brand}>
                <View style={s.mark}>
                  <Text style={s.markText}>IQ</Text>
                </View>
                <Text style={s.brandText}>IQBrisk</Text>
              </View>
              <Text style={s.codeTop}>{c.code}</Text>
            </View>

            <View style={s.center}>
              <Text style={[s.title, quiet]}>{c.labels.title}</Text>
              <Text style={[s.subtitle, quiet]}>{c.labels.subtitle}</Text>
              <Text style={s.certifies}>{c.labels.certifies}</Text>
              <Text style={[s.name, { fontSize: nameSize }]}>{c.name}</Text>
              <View style={s.rule} />
              <Text style={s.completed}>{c.labels.completed}</Text>
              <View style={s.ring}>
                <Text style={s.score}>{c.iq}</Text>
              </View>
              <Text style={s.percentile}>{c.labels.percentile}</Text>
            </View>

            <View style={s.footer}>
              <View style={s.col}>
                <Text style={[s.label, quiet]}>{c.labels.date}</Text>
                <Text style={s.value}>{c.date}</Text>
              </View>
              <View style={s.col}>
                <Text style={[s.label, quiet]}>{c.labels.id}</Text>
                <Text style={s.value}>{c.code}</Text>
              </View>
              <View style={s.col}>
                <Text style={[s.label, quiet]}>{c.labels.verify}</Text>
                <Link src={c.verifyUrl} style={s.value}>
                  {c.verifyUrlShort}
                </Link>
                <PdfImage src={c.qr} style={{ width: 52, height: 52, marginLeft: 12 }} />
              </View>
            </View>
            <Text style={s.disclaimer}>{c.labels.disclaimer}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderCertificatePdf(data: CertificateData) {
  registerPdfFonts();
  const qr = await QRCode.toDataURL(data.verifyUrl, { margin: 0, width: 240, color: { dark: INK, light: "#ffffff" } });
  const buffer = await renderToBuffer((<CertificateDocument {...data} qr={qr} />) as ReactElement<DocumentProps>);
  return new Uint8Array(buffer);
}