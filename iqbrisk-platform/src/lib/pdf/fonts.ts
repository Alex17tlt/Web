import path from "node:path";

/** TTF files in <project>/assets/fonts (see Phase 3a setup). Shared by the PDF and the OG image. */
export const FONT_FILES = {
  regular: "Inter-Regular.ttf",
  bold: "Inter-Bold.ttf",
  extraBold: "Inter-ExtraBold.ttf",
} as const;

export function fontPath(file: string) {
  return path.join(process.cwd(), "assets", "fonts", file);
}