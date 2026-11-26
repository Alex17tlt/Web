import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { translatorFor } from "@/i18n/translator";
import { displayName, findCertificate } from "@/lib/certificate";
import { FONT_FILES, fontPath } from "@/lib/pdf/fonts";

export const alt = "IQBrisk result";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // render on each request: names can change, don't cache at build time
  const { code } = await params;
  const found = findCertificate(code);
  const ja = found?.user.locale === "ja";
  const family = ja ? "NotoSansJP" : "Inter";
  const { t } = await translatorFor(found?.user.locale);
  const [bold, extraBold] = await Promise.all([
    readFile(fontPath(ja ? FONT_FILES.jpBold : FONT_FILES.bold)),
    readFile(fontPath(ja ? FONT_FILES.jpBlack : FONT_FILES.extraBold)),
  ]);

  const name = found ? displayName(found.user) : "IQBrisk";
  const nameSize = name.length > 26 ? 52 : 68;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #f7f9fd 0%, #e6edf8 100%)",
          fontFamily: family,
          fontWeight: 700,
          color: "#101827",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              background: "linear-gradient(135deg, #315cff, #7c3dff)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            IQ
          </div>
          <div style={{ marginLeft: 16, fontSize: 32, fontWeight: 800 }}>IQBrisk</div>
          {found && (
            <div
              style={{
                marginLeft: "auto",
                display: "flex",
                alignItems: "center",
                padding: "10px 22px",
                borderRadius: 999,
                background: "#d1fae5",
                color: "#065f46",
                fontSize: 24,
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" style={{ marginRight: 10 }}>
                <polyline points="20 6 9 17 4 12" fill="none" stroke="#065f46" strokeWidth="3" />
              </svg>
              {t("certificate.og.verified")}
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 }}>
            <div style={{ fontSize: nameSize, fontWeight: 800, color: "#315cff", lineHeight: 1.1 }}>{name}</div>
            {found && <div style={{ marginTop: 18, fontSize: 34, color: "#5e6b7d" }}>{t("certificate.og.scored")}</div>}
          </div>
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: 999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#ffffff",
              border: "14px solid #315cff",
              fontSize: 124,
              fontWeight: 800,
            }}
          >
            {found ? String(found.attempt.iqScore) : "?"}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#5e6b7d" }}>
          <div>{found ? t("certificate.og.percentile", { percentile: found.attempt.percentile }) : ""}</div>
          <div>{found?.attempt.certificateCode ?? ""}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: family, data: bold, weight: 700, style: "normal" },
        { name: family, data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}