import path from "node:path";

/** TTF files in <project>/assets/fonts (see Phase 3a setup). Shared by the PDF and the OG image. */
export const FONT_FILES = {
  regular: "Inter-Regular.ttf",
  bold: "Inter-Bold.ttf",
  extraBold: "Inter-ExtraBold.ttf",
  /** Static Noto Sans JP (OFL). Black is the heaviest weight in the subset; there is no ExtraBold file. */
  jpRegular: "NotoSansJP-Regular.otf",
  jpBold: "NotoSansJP-Bold.otf",
  jpBlack: "NotoSansJP-Black.otf",
} as const;

export function fontPath(file: string) {
  return path.join(process.cwd(), "assets", "fonts", file);
}