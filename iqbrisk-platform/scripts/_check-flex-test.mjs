import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "content/tests/mental-flexibility/index.html"), "utf8");
const src = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
new Function(src);
JSON.parse(fs.readFileSync(path.join(root, "content/tests/mental-flexibility/i18n/en.json"), "utf8"));
console.log("syntax ok");

function walk(v, p, out) {
  if (typeof v === "string") out.push([p, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`, out));
  else if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], p ? `${p}.${k}` : k, out);
}

function shouldSkipGeneric(_p, val) {
  if (!/\p{L}/u.test(val)) return true;
  if (val === "IQBrisk" || val === "IQ Brisk") return true;
  if (/^[A-D]$/.test(val)) return true;
  return false;
}
function shouldSkipFlexTest(p, val) {
  if (shouldSkipGeneric(p, val)) return true;
  if (/^viewRounds\[\d+\]\[[01]\]$/.test(p)) return true;
  if (/^reuse\[\d+\]\.(id|ok)$/.test(p)) return true;
  if (/^reuse\[\d+\]\.items\[\d+\]$/.test(p)) return true;
  if (/^ui\.names(L)?\[\d+\]$/.test(p)) return true;
  if (/^#[0-9A-Fa-f]{3,8}$/.test(String(val).trim())) return true;
  if (/gradient\(/.test(val)) return true;
  return false;
}

const data = JSON.parse(fs.readFileSync(path.join(root, "content/tests/mental-flexibility/i18n/en.json"), "utf8"));
const entries = [];
walk(data, "", entries);
const kept = entries.filter(([p, v]) => !shouldSkipFlexTest(p, v));
const skipped = entries.filter(([p, v]) => shouldSkipFlexTest(p, v));
const mustSkip = ["viewRounds[0][0]", "viewRounds[0][1]", "reuse[0].id", "reuse[0].ok", "reuse[0].items[0]", "ui.names[0]", "ui.namesL[0]"];
const skippedSet = new Set(skipped.map(([p]) => p));
for (const p of mustSkip) {
  if (!skippedSet.has(p)) {
    console.log("SKIP MISS", p);
    process.exitCode = 1;
  }
}
const leaked = kept.filter(([p]) => /^(viewRounds|reuse\[\d+\]\.(id|ok|items)|ui\.names)/.test(p));
if (leaked.length) {
  console.log("LEAK", leaked);
  process.exitCode = 1;
}
console.log("translate", kept.length, "skip", skipped.length);
console.log("sample kept", kept.slice(0, 8).map(([p]) => p).join(", "));
