import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const files = [
  "content/tests/blind-spots/index.html",
  "content/tests/mastermind/index.html",
  "content/tests/leadership-style/index.html",
  "content/tests/negotiation-style/index.html",
];

for (const f of files) {
  const t = fs.readFileSync(path.join(root, f), "utf8");
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  const src = [...t.matchAll(re)].map((m) => m[1]).join("\n");
  try {
    new Function(src);
    console.log("ok", f);
  } catch (e) {
    console.log("FAIL", f, e.message);
    process.exitCode = 1;
  }
  JSON.parse(fs.readFileSync(path.join(root, f.replace("index.html", "i18n/en.json")), "utf8"));
  console.log("json ok", f);
}

const libDir = path.join(root, "messages/library");
for (const name of fs.readdirSync(libDir).filter((x) => x.endsWith(".json") && x !== "en.json")) {
  const file = path.join(libDir, name);
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  const desc = data.achievements?.badges?.tests_all?.description;
  if (typeof desc !== "string" || !desc.includes("10")) {
    console.log("badge skip", name, desc);
    continue;
  }
  const nextDesc = desc.replace("10", "14");
  const next = raw.replace(desc, nextDesc);
  if (next === raw) {
    console.log("badge miss", name, desc);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(file, next, "utf8");
  console.log("badge", name, nextDesc);
}

function walk(v, p, out) {
  if (typeof v === "string") out.push([p, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`, out));
  else if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], p ? `${p}.${k}` : k, out);
}

function shouldSkipGeneric(p, val) {
  if (!/\p{L}/u.test(val)) return true;
  if (val === "IQBrisk" || val === "IQ Brisk") return true;
  if (/^[A-D]$/.test(val)) return true;
  return false;
}
function shouldSkipMemberTest(p, val) {
  if (shouldSkipGeneric(p, val)) return true;
  if (/\.(type|k|hex|id|d)$/.test(p)) return true;
  if (/^q\[\d+\]\.items\[\d+\]\.t$/.test(p)) return true;
  if (/^maps\[\d+\]\.g\[\d+\]$/.test(p)) return true;
  if (/^maps\[\d+\]\.c\[\d+\]\[\d+\]$/.test(p)) return true;
  if (/^people\[\d+\]\.name$/.test(p)) return true;
  if (/^#[0-9A-Fa-f]{3,8}$/.test(String(val).trim())) return true;
  if (/gradient\(/.test(val)) return true;
  return false;
}
function shouldSkipStyleTest(p, val) {
  if (shouldSkipGeneric(p, val)) return true;
  if (/^team\[\d+\]\.(name|skill|learn)$/.test(p)) return true;
  if (/^sits\[\d+\]\.who$/.test(p)) return true;
  if (/^sits\[\d+\]\.o\[\d+\]\[0\]$/.test(p)) return true;
  if (/^speech\[\d+\]\.o\[\d+\]\[0\]$/.test(p)) return true;
  if (/^(seller|jordan)\.name$/.test(p)) return true;
  if (/^(partners|offerers)\[\d+\]\.name$/.test(p)) return true;
  if (/^chat\[\d+\]\.who$/.test(p)) return true;
  if (/^chat\[\d+\]\.o\[\d+\]\[0\]$/.test(p)) return true;
  if (/^ui\.nm\./.test(p)) return true;
  if (/^#[0-9A-Fa-f]{3,8}$/.test(String(val).trim())) return true;
  if (/gradient\(/.test(val)) return true;
  return false;
}

const checks = [
  ["content/tests/mastermind/i18n/en.json", shouldSkipMemberTest, ["maps[0].g[0]", "maps[0].c[0][0]", "people[0].name"]],
  ["content/tests/leadership-style/i18n/en.json", shouldSkipStyleTest, ["team[0].skill", "team[0].learn", "sits[0].o[0][0]", "speech[0].o[0][0]"]],
  ["content/tests/negotiation-style/i18n/en.json", shouldSkipStyleTest, ["chat[0].o[0][0]", "ui.nm.Chris", "seller.name"]],
];
for (const [rel, skip, mustSkip] of checks) {
  const data = JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
  const entries = [];
  walk(data, "", entries);
  const kept = entries.filter(([p, v]) => !skip(p, v));
  const skipped = new Set(entries.filter(([p, v]) => skip(p, v)).map(([p]) => p));
  for (const p of mustSkip) {
    if (!skipped.has(p)) {
      console.log("SKIP MISS", rel, p);
      process.exitCode = 1;
    }
  }
  const leaked = kept.filter(([p]) => /^(maps\[|team\[\d+\]\.(skill|learn)|sits\[\d+\]\.o\[\d+\]\[0\]|speech\[\d+\]\.o\[\d+\]\[0\]|chat\[\d+\]\.o\[\d+\]\[0\])/.test(p));
  if (leaked.length) {
    console.log("LEAK", rel, leaked.slice(0, 8));
    process.exitCode = 1;
  }
  console.log("strings", rel, "translate", kept.length, "skip", skipped.size);
}
