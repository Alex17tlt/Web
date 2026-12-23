// scripts/check-locales.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ALL_LOCALES = [
  "es", "pt", "fr", "de", "pl", "tr", "hu", "ro", "da", "no", "sv", "hr",
  "it", "bg", "el", "lv", "lt", "sk", "fi", "cs", "et", "ja",
];

const MESSAGE_DIRS = [
  // Same order as loadMessages; an entire namespace can be replaced by a later file.
  "messages", "messages/account", "messages/cancel", "messages/login-code",
  "messages/certificate", "messages/billing", "messages/report", "messages/library",
];

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));

function flat(v, p = "", out = {}) {
  if (typeof v === "string") out[p] = v;
  else if (Array.isArray(v)) v.forEach((x, i) => flat(x, `${p}[${i}]`, out));
  else if (v && typeof v === "object") {
    for (const k of Object.keys(v)) flat(v[k], p ? `${p}.${k}` : k, out);
  }
  return out;
}

function hasBalancedBraces(s) {
  let d = 0;
  for (const ch of String(s)) {
    if (ch === "{") d++;
    else if (ch === "}") {
      d--;
      if (d < 0) return false;
    }
  }
  return d === 0;
}

function extractPlaceholders(str) {
  const s = String(str);
  const found = [];
  let i = 0;
  while (i < s.length) {
    const dollar = s[i] === "$" && s[i + 1] === "{";
    if (dollar || s[i] === "{") {
      const start = dollar ? i + 2 : i + 1;
      let depth = 1, j = start;
      while (j < s.length && depth > 0) {
        if (s[j] === "{") depth++;
        else if (s[j] === "}") depth--;
        j++;
      }
      const inner = s.slice(start, j - 1);
      const commaIdx = inner.indexOf(",");
      const name = (commaIdx === -1 ? inner : inner.slice(0, commaIdx)).trim();
      if (/^[\w.]+$/.test(name)) found.push((dollar ? "$" : "") + name);
      i = j;
    } else {
      i++;
    }
  }
  return found.sort().join(",");
}

const extractTags = (s) => (String(s).match(/<\/?[a-z][^>]*>/gi) || []).join("|");

let errors = 0;

function checkMessage(en, loc, label) {
  if (typeof loc !== "string") {
    console.error(`MISSING KEY ${label}`);
    errors++;
    return;
  }
  if (!hasBalancedBraces(loc)) { console.error(`UNBALANCED BRACES ${label}`); errors++; }
  if (extractPlaceholders(en) !== extractPlaceholders(loc)) {
    console.error(`PLACEHOLDER MISMATCH ${label}\n  en : ${en}\n  loc: ${loc}`);
    errors++;
  }
  if (extractTags(en) !== extractTags(loc)) {
    console.error(`TAG MISMATCH ${label}\n  en : ${en}\n  loc: ${loc}`);
    errors++;
  }
}

/** Test sources keep ui.levels as [minScore, label, text]; locale files store {label, text}. Compare like with like. */
function levelsAsObjects(obj) {
  if (!Array.isArray(obj?.ui?.levels) || !obj.ui.levels.every((l) => Array.isArray(l) && l.length === 3)) return obj;
  const out = structuredClone(obj);
  out.ui.levels = out.ui.levels.map(([, label, text]) => ({ label, text }));
  return out;
}

function checkJsonPair(enRel, locRel) {
  const locAbs = path.join(root, locRel);
  if (!fs.existsSync(locAbs)) {
    console.error(`MISSING FILE: ${locRel}`);
    errors++;
    return null;
  }
  const enObj = levelsAsObjects(readJson(enRel));
  const locObj = readJson(locRel);
  const en = flat(enObj);
  const loc = flat(locObj);

  for (const k of Object.keys(en)) checkMessage(en[k], loc[k], `${locRel}: ${k}`);
  for (const k of Object.keys(loc)) {
    if (!(k in en)) { console.error(`EXTRA KEY ${locRel}: ${k}`); errors++; }
  }
  return locObj;
}

function checkCoursePair(enRel, locRel, lang) {
  const locAbs = path.join(root, locRel);
  if (!fs.existsSync(locAbs)) {
    console.error(`MISSING FILE: ${locRel}`);
    errors++;
    return;
  }
  const runCourse = (rel) => {
    const sb = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sb);
    return sb.window.COURSE;
  };
  const enCourse = runCourse(enRel);
  const locCourse = runCourse(locRel);
  if (!locCourse || locCourse.id !== enCourse.id || locCourse.lang !== lang) {
    console.error(`INVALID COURSE HEADER ${locRel} (id=${locCourse?.id}, lang=${locCourse?.lang})`);
    errors++;
  }
  if (locCourse?.lessons?.length !== enCourse.lessons.length) {
    console.error(`LESSON COUNT MISMATCH ${locRel}`);
    errors++;
  }
}

async function checkDashboard() {
  const { createTranslator } = await import("next-intl");
  const loadRaw = (lang) => Object.assign({}, ...MESSAGE_DIRS.map((dir) => readJson(`${dir}/${lang}.json`)));
  const en = flat(loadRaw("en"));
  const keys = Object.keys(en).filter((key) =>
    /^(dashboard|result|domains|nav|legal|certificate\.pdf)\./.test(key) ||
    /^common\.(disclaimer|logout|support|themeSwitchLight|themeSwitchDark)$/.test(key) ||
    key === "billing.alreadyMember" || key === "tests.meta" ||
    /^tests\.(quickIq|spatial|matrixReasoning|memoryCapacity|verbalIntelligence|visualMemory|focusConcentration|emotionalIntelligence|decisionStyle|planningStrategy|mastermind|blindSpots|leadershipStyle|negotiationStyle|mentalFlexibility)\.(name|description)$/.test(key) ||
    /^games\.(nback|schulte|symbolMatch|stroopSwitch)\.name$/.test(key),
  );
  const sample = {
    iq: 115, percent: 0.84, percentile: 84, points: 15, rank: 16, max: 100,
    minutes: 3, score: 72, questions: 15, name: "Sample", date: "2026-12-08",
  };
  const percentKeys = new Set(["betterThanBody", "meaningBody", "globalLine", "localLine"]
    .map((key) => `dashboard.report.${key}`));

  for (const locale of ["en", ...ALL_LOCALES]) {
    const messages = loadRaw(locale);
    const raw = flat(messages);
    const country = new Intl.DisplayNames([locale], { type: "region" }).of("DE");
    const percent = new Intl.NumberFormat(locale, { style: "percent" }).format(sample.percent);
    const values = { ...sample, country };
    let messageKey;
    const t = createTranslator({
      locale,
      messages,
      onError(error) {
        console.error(`ICU ERROR [${locale}] ${messageKey}: ${error.message}`);
        errors++;
      },
    });
    for (const key of keys) {
      const message = raw[key]?.trim();
      checkMessage(en[key], message || undefined, `[${locale}] ${key}`);
      if (!message) continue;
      messageKey = key;
      // Link/rich-text tags are checked above; only plain strings use t().
      if (extractTags(message)) continue;
      const output = t(key, values);
      if (percentKeys.has(key) && !output.includes(percent)) {
        console.error(`PERCENT FORMAT MISMATCH [${locale}] ${key}: ${output}`);
        errors++;
      }
      if (key === "dashboard.report.roomLine") {
        for (const rank of [1, 2, 3, 11, 21]) t(key, { ...values, rank });
      }
    }
  }
  console.log(errors ? `Dashboard check failed with ${errors} error(s).`
    : `OK: ${keys.length} dashboard keys validated in ${ALL_LOCALES.length + 1} locales.`);
}

if (process.argv.includes("--dashboard")) {
  await checkDashboard();
  process.exit(errors ? 1 : 0);
}

// Every English source under messages/, content/ and public/ is found automatically, so a new
// translatable file can never be left out of this check. (Course sources are the *-en.js files.)
function discoverEnglishSources() {
  const jsonFiles = [];
  const courseFiles = [];
  const visit = (rel) => {
    for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) visit(child);
      else if (entry.name === "en.json") jsonFiles.push(child);
      else if (/^[\w-]+-en\.js$/.test(entry.name) && child.startsWith("content/courses/")) courseFiles.push(child);
    }
  };
  for (const top of ["messages", "content", "public"]) visit(top);
  return { jsonFiles: jsonFiles.sort(), courseFiles: courseFiles.sort() };
}

const { jsonFiles, courseFiles } = discoverEnglishSources();
console.log(`Checking ${jsonFiles.length} JSON sources and ${courseFiles.length} course sources in ${ALL_LOCALES.length} locales.`);

for (const lang of ALL_LOCALES) {
  for (const en of jsonFiles) {
    const dir = path.posix.dirname(en);
    const parsed = checkJsonPair(en, `${dir}/${lang}.json`);
    if (en === "public/test/i18n/en.json" && parsed) {
      const quiz = parsed;
      const word = quiz.screens?.mword?.word;
      const optD = quiz.questions?.q33?.options?.d;
      if (typeof word === "string" || typeof optD === "string") {
        const shown = word?.trim()?.toLocaleLowerCase(quiz.intl || lang);
        const answer = optD?.trim()?.toLocaleLowerCase(quiz.intl || lang);
        if (!shown || shown !== answer) {
          console.error(`QUIZ MEMORY WORD MISMATCH [${lang}]: mword="${shown}" vs q33.d="${answer}"`);
          errors++;
        }
      }
    }
  }
  for (const en of courseFiles) {
    checkCoursePair(en, en.replace(/-en\.js$/, `-${lang}.js`), lang);
  }
}

console.log(errors === 0 ? `OK: All ${ALL_LOCALES.length} locales passed validation!` : `FAILED with ${errors} error(s).`);
process.exit(errors ? 1 : 0);
