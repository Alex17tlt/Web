import fs from "fs";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const html = fs.readFileSync(new URL("../public/test/index.html", import.meta.url), "utf8");
const m = html.match(/<script>\n\{([\s\S]*)\n\}\n<\/script>\n<\/body>/);
if (!m) throw new Error("script block not found");
const syntax = new URL("./_quiz-syntax.js", import.meta.url);
fs.writeFileSync(syntax, m[1]);
execFileSync(process.execPath, ["--check", fileURLToPath(syntax)], { stdio: "inherit" });

const packs = {
  en: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/en.json", import.meta.url), "utf8")),
  de: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/de.json", import.meta.url), "utf8")),
  fr: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/fr.json", import.meta.url), "utf8")),
  es: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/es.json", import.meta.url), "utf8")),
  it: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/it.json", import.meta.url), "utf8")),
  ja: JSON.parse(fs.readFileSync(new URL("../public/test/i18n/ja.json", import.meta.url), "utf8")),
};
const intl = { en: "en-US", de: "de-DE", fr: "fr-FR", es: "es-ES", it: "it-IT", ja: "ja-JP" };
for (const [name, p] of Object.entries(packs)) {
  if (p.intl !== intl[name] || p.offer.locale !== intl[name]) throw new Error("locale " + name);
  const shown = p.screens.mword.word.toLocaleLowerCase(p.intl);
  const option = p.questions.q33.options.d.toLocaleLowerCase(p.intl);
  if (shown !== option) throw new Error("memory " + name + " " + shown + " " + option);
  if (!p.offer.up.b[0].includes("66")) throw new Error("pages " + name);
  if (!String(p.questions.q03.sub).includes("12")) throw new Error("puzzle " + name);
}
if (packs.de.questions.q10.options.f !== "U-Boot") throw new Error("odd one out");
if (packs.de.questions.q22) {
  // letter answers stay on the base question file, not in the overlay options
}
if (packs.en.questions.q22 && packs.en.questions.q22.options) throw new Error("q22 options should stay in questions.json");
console.log("ok", packs.de.chrome.qCounter, "|", packs.fr.screens.mword.word, "|", packs.es.questions.q33.options.d);
execFileSync(process.execPath, [fileURLToPath(new URL("./check-ja.mjs", import.meta.url))], { stdio: "inherit" });
