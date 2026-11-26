// scripts/check-ja.mjs — run: node scripts/check-ja.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pairs = [
  "messages", "messages/account", "messages/billing", "messages/cancel",
  "messages/certificate", "messages/library", "messages/login-code", "messages/report",
].map((d) => d + "/");
const files = [...pairs.map((d) => [d + "en.json", d + "ja.json"]), ["public/test/i18n/en.json", "public/test/i18n/ja.json"]];

const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
function flat(v, p = "", out = {}) {
  if (typeof v === "string") out[p] = v;
  else if (Array.isArray(v)) v.forEach((x, i) => flat(x, `${p}[${i}]`, out));
  else if (v && typeof v === "object") for (const k of Object.keys(v)) flat(v[k], p ? `${p}.${k}` : k, out);
  return out;
}
const ph = (s) => [...s.matchAll(/\$?\{(\w+)(?:[,}])/g)].map((m) => m[0].startsWith("$") ? "$" + m[1] : m[1]).sort().join(",");
const tags = (s) => (s.match(/<\/?[a-z][^>]*>/gi) || []).join("|");
const emoji = (s) => (s.match(/\p{Extended_Pictographic}/gu) || []).join("");
// strings that must be copied verbatim from en
const VERBATIM = [/\.ico\[/, /\.n$/, /^offer\.(cn|ce|cc|up\.h|up\.cards\[0\])$/, /^offer\.lbl\[(0|2)\]$/, /^offer\.methods\[[01]\]$/, /^ct\.emailPh$/];

let errors = 0, reviews = 0;
for (const [enF, jaF] of files) {
  const en = flat(read(enF)), ja = flat(read(jaF));
  for (const k of Object.keys(en)) if (!(k in ja)) { console.error(`MISSING  ${jaF}  ${k}`); errors++; }
  for (const k of Object.keys(ja)) if (!(k in en)) { console.error(`EXTRA    ${jaF}  ${k}`); errors++; }
  for (const k of Object.keys(en)) {
    if (!(k in ja)) continue;
    if (ph(en[k]) !== ph(ja[k])) { console.error(`PLACEHOLDER ${jaF} ${k}\n  en: ${en[k]}\n  ja: ${ja[k]}`); errors++; }
    if (tags(en[k]) !== tags(ja[k])) { console.error(`MARKUP-MISMATCH ${jaF} ${k}\n  en: ${en[k]}\n  ja: ${ja[k]}`); errors++; }
    if (emoji(en[k]) !== emoji(ja[k])) { console.error(`EMOJI-MISMATCH ${jaF} ${k}\n  en: ${en[k]}\n  ja: ${ja[k]}`); errors++; }
    if (en[k] !== en[k].trim() && ja[k] === ja[k].trim()) { console.warn(`REVIEW (en has edge whitespace, likely markup/emoji) ${jaF} ${k}`); reviews++; }
  }
}
// quiz-specific
const q = read("public/test/i18n/ja.json");
const shown = q.screens.mword.word.toLocaleLowerCase(q.intl);
const opt = q.questions.q33.options.d.toLocaleLowerCase(q.intl);
if (shown !== opt) { console.error("MEMORY WORD mismatch", shown, opt); errors++; }
if (q.intl !== "ja-JP" || q.offer.locale !== "ja-JP") { console.error("intl/locale must be ja-JP"); errors++; }
if (q.questions.q10.options.f === "Submarine") { console.error("ODD ONE OUT untranslated"); errors++; }
console.log(`done: ${errors} error(s), ${reviews} review item(s)`);
process.exit(errors ? 1 : 0);
