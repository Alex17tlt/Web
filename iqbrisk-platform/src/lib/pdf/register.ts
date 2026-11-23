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
  Font.registerHyphenationCallback((word) => [word]); // never split words or names
  registered = true;
}