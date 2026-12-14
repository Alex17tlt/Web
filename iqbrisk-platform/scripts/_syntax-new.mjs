import fs from "node:fs";

const files = [
  "content/tests/verbal-intelligence/index.html",
  "content/tests/visual-memory/index.html",
  "content/tests/focus-concentration/index.html",
  "content/tests/emotional-intelligence/index.html",
  "content/courses/independent-mind/independent-en.js",
  "content/courses/independent-mind/engine.js",
  "content/courses/independent-mind/independent.js",
  "content/tests/decision-style/index.html",
  "content/tests/planning-strategy/index.html",
  "content/courses/hidden-psychology-of-justice/justice-en.js",
  "content/courses/hidden-psychology-of-justice/justice.js",
  "content/courses/hidden-psychology-of-justice/engine.js",
];

for (const f of files) {
  const t = fs.readFileSync(f, "utf8");
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  const parts = [...t.matchAll(re)].map((m) => m[1]);
  const src = parts.length ? parts.join("\n") : t;
  try {
    new Function(src);
    console.log("ok", f);
  } catch (e) {
    console.log("FAIL", f, e.message);
  }
}
