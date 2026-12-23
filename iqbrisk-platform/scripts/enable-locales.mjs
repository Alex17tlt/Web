// scripts/enable-locales.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CLIENT_LOCALES = [
  "en", "es", "pt", "fr", "de", "pl", "tr", "hu", "ro", "da", "no", "sv", "hr",
  "it", "bg", "el", "lv", "lt", "sk", "fi", "cs", "et", "ja",
];
const listLiteral = JSON.stringify(CLIENT_LOCALES).replaceAll('"', "'");

const normRegex = /function normLang\(v\)\{[^}]+\}/;

// 1. Patch quiz funnel: public/test/index.html
const quizFile = path.join(root, "public/test/index.html");
let quizHtml = fs.readFileSync(quizFile, "utf8");
if (!normRegex.test(quizHtml)) {
  throw new Error("Could not find normLang(v) in public/test/index.html");
}
quizHtml = quizHtml.replace(
  normRegex,
  `function normLang(v){if(!v)return null;let b=String(v).trim().toLowerCase().split(/[-_]/)[0];if(b==='nb'||b==='nn')b='no';return ${listLiteral}.includes(b)?b:null}`,
);
fs.writeFileSync(quizFile, quizHtml, "utf8");
console.log("Updated public/test/index.html");

// 2. Patch member tests: content/tests/*/index.html
for (const slug of ["quick-iq", "spatial-thinking", "verbal-intelligence", "visual-memory", "focus-concentration", "emotional-intelligence", "decision-style", "planning-strategy", "mastermind", "blind-spots", "leadership-style", "negotiation-style", "mental-flexibility"]) {
  const testFile = path.join(root, "content/tests", slug, "index.html");
  let html = fs.readFileSync(testFile, "utf8");
  html = html.replace(/const LOCALES=\[[^\]]+\];/, `const LOCALES=${listLiteral};`);
  html = html.replace(
    normRegex,
    `function normLang(v){if(!v)return null;let b=String(v).trim().toLowerCase().split(/[-_]/)[0];if(b==='nb'||b==='nn')b='no';return LOCALES.includes(b)?b:null}`,
  );
  fs.writeFileSync(testFile, html, "utf8");
  console.log(`Updated content/tests/${slug}/index.html`);
}
