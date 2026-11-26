import { Font } from "@react-pdf/renderer";
import { FONT_FILES, fontPath } from "./fonts";

let registered = false;

export function registerPdfFonts() {
  if (registered) return;
  Font.register({
    family: "Inter",
    fonts: [
      { src: fontPath(FONT_FILES.regular), fontWeight: 400 },
      { src: fontPath(FONT_FILES.bold), fontWeight: 700 },
      { src: fontPath(FONT_FILES.extraBold), fontWeight: 800 },
    ],
  });
  Font.register({
    family: "NotoSansJP",
    fonts: [
      { src: fontPath(FONT_FILES.jpRegular), fontWeight: 400 },
      { src: fontPath(FONT_FILES.jpBold), fontWeight: 700 },
      { src: fontPath(FONT_FILES.jpBlack), fontWeight: 800 },
      { src: fontPath(FONT_FILES.jpBlack), fontWeight: 900 },
    ],
  });
  Font.registerHyphenationCallback((word) =>
    /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(word) ? Array.from(word) : [word],
  );
  registered = true;
}