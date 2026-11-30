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
  "messages", "messages/account", "messages/billing", "messages/cancel",
  "messages/certificate", "messages/library", "messages/login-code", "messages/report",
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

function checkJsonPair(enRel, locRel) {
  const locAbs = path.join(root, locRel);
  if (!fs.existsSync(locAbs)) {
    console.error(`MISSING FILE: ${locRel}`);
    errors++;
    return null;
  }
  const enObj = readJson(enRel);
  const locObj = readJson(locRel);
  const en = flat(enObj);
  const loc = flat(locObj);

  for (const k of Object.keys(en)) {
    if (!(k in loc)) { console.error(`MISSING KEY ${locRel}: ${k}`); errors++; continue; }
    if (!hasBalancedBraces(loc[k])) { console.error(`UNBALANCED BRACES ${locRel}: ${k}`); errors++; }
    if (extractPlaceholders(en[k]) !== extractPlaceholders(loc[k])) {
      console.error(`PLACEHOLDER MISMATCH ${locRel}: ${k}\n  en : ${en[k]}\n  loc: ${loc[k]}`);
      errors++;
    }
    if (extractTags(en[k]) !== extractTags(loc[k])) {
      console.error(`TAG MISMATCH ${locRel}: ${k}\n  en : ${en[k]}\n  loc: ${loc[k]}`);
      errors++;
    }
  }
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

for (const lang of ALL_LOCALES) {
  for (const dir of MESSAGE_DIRS) {
    checkJsonPair(`${dir}/en.json`, `${dir}/${lang}.json`);
  }
  const quiz = checkJsonPair("public/test/i18n/en.json", `public/test/i18n/${lang}.json`);
  if (quiz) {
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
  checkJsonPair("content/tests/quick-iq/i18n/en.json", `content/tests/quick-iq/i18n/${lang}.json`);
  checkJsonPair("content/tests/spatial-thinking/i18n/en.json", `content/tests/spatial-thinking/i18n/${lang}.json`);
  checkCoursePair("content/courses/sharp-mind/content-en.js", `content/courses/sharp-mind/content-${lang}.js`, lang);
  checkCoursePair("content/courses/beyond-iq/portrait-en.js", `content/courses/beyond-iq/portrait-${lang}.js`, lang);
}

console.log(errors === 0 ? `OK: All ${ALL_LOCALES.length} locales passed validation!` : `FAILED with ${errors} error(s).`);
process.exit(errors ? 1 : 0);
