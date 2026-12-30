// scripts/translate-locales.mjs  -  the ONE translation script for the whole project.
//
// From iqbrisk-platform:
//   node scripts/translate-locales.mjs                     translate everything that is missing, all locales
//   node scripts/translate-locales.mjs --status            show what is missing, send nothing (no API key needed)
//   node scripts/translate-locales.mjs --locales=de,ja     only these locales (try 1-2 first)
//   node scripts/translate-locales.mjs --only=library,decision-style   only these targets (ids from TARGETS below)
//   node scripts/translate-locales.mjs --force             re-translate whole json/course files that already exist
//   JOBS=8 REQUESTS=24 node scripts/translate-locales.mjs  more parallelism (defaults 6 and 16)
//   node scripts/check-locales.mjs                         validate afterwards
//
// Finished work is skipped, so Ctrl+C is safe: run the same command again to continue.
// The OpenRouter key is read from OPENROUTER_API_KEY, then .env, then .env.example. It is never printed.
//
// ---------------------------------------------------------------------------------------------
// HOW TO WIRE NEW TRANSLATABLE CONTENT (humans and agents: this is the only thing to edit)
//
//   1. Write the English source first (en.json / content-en.js ...). English is the source of truth.
//   2. Add or adjust ONE entry in TARGETS (search "const TARGETS"). Pick the type:
//        merge   a JSON file that already exists per locale and keeps growing (messages/*.json, library).
//                New keys in the English file are found automatically and only those are translated.
//                A new namespace in an existing file needs NOTHING here (no prefix lists to maintain).
//        json    a whole JSON file per locale (quiz, tests): created when missing, and later new English
//                strings are added to it too. `mode` picks the skip rules and prompt notes.
//        course  a course/portrait .js file (window.COURSE = {...}) per locale, same behaviour.
//        copy    a file that must equal another one per locale (public/quiz mirrors public/test).
//      A brand-new file = a new TARGETS entry with `en` (source path) and `out` (path with {lang}).
//   3. Run with --status to confirm the new target shows "todo", then run it for real.
//   4. If the content also needs the app to load the new file (a new messages/<dir>/ folder must be
//      added to src/i18n/messages.ts and scripts/check-locales.mjs), do that too.
// ---------------------------------------------------------------------------------------------

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const TARGET_LOCALES = {
  es: { name: "Spanish", bcp47: "es-ES" },
  fr: { name: "French", bcp47: "fr-FR" },
  de: { name: "German", bcp47: "de-DE" },
  it: { name: "Italian", bcp47: "it-IT" },
  ja: { name: "Japanese", bcp47: "ja-JP" },
  pt: { name: "Portuguese (European)", bcp47: "pt-PT" },
  pl: { name: "Polish", bcp47: "pl-PL" },
  tr: { name: "Turkish", bcp47: "tr-TR" },
  hu: { name: "Hungarian", bcp47: "hu-HU" },
  ro: { name: "Romanian", bcp47: "ro-RO" },
  da: { name: "Danish", bcp47: "da-DK" },
  no: { name: "Norwegian Bokmål", bcp47: "nb-NO" },
  sv: { name: "Swedish", bcp47: "sv-SE" },
  hr: { name: "Croatian", bcp47: "hr-HR" },
  bg: { name: "Bulgarian", bcp47: "bg-BG" },
  el: { name: "Greek", bcp47: "el-GR" },
  lv: { name: "Latvian", bcp47: "lv-LV" },
  lt: { name: "Lithuanian", bcp47: "lt-LT" },
  sk: { name: "Slovak", bcp47: "sk-SK" },
  fi: { name: "Finnish", bcp47: "fi-FI" },
  cs: { name: "Czech", bcp47: "cs-CZ" },
  et: { name: "Estonian", bcp47: "et-EE" },
};

const args = process.argv.slice(2);
const force = args.includes("--force");
const dryRun = args.includes("--dry-run") || args.includes("--status");
const argValue = (name) => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const csv = (v) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : null);
const selectedLocales = csv(argValue("--locales")) ?? Object.keys(TARGET_LOCALES);
const onlyTargets = csv(argValue("--only"));

for (const loc of selectedLocales) {
  if (!TARGET_LOCALES[loc]) throw new Error(`Unknown target locale: ${loc}`);
}

function readKeyFile(name) {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) return "";
  const line = fs.readFileSync(file, "utf8").split(/\r?\n/).find((row) => row.startsWith("OPENROUTER_API_KEY="));
  if (!line) return "";
  return line.slice("OPENROUTER_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
}

function loadKey() {
  if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.length >= 20) return "environment";
  for (const name of [".env", ".env.example"]) {
    const value = readKeyFile(name);
    if (value.length >= 20) {
      process.env.OPENROUTER_API_KEY = value;
      return name;
    }
  }
  return "";
}

const keySource = loadKey();
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
if (!OPENROUTER_KEY && !dryRun) {
  console.error("OPENROUTER_API_KEY was not in the environment, .env, or .env.example.");
  process.exit(1);
}
const MODEL = process.env.MODEL || "z-ai/glm-5.3-flash";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Global cap on simultaneous OpenRouter requests, shared by every job and chunk.
// Raise with REQUESTS=24 if you are not being rate limited. JOBS is how many files run at once.
const MAX_REQUESTS = Math.max(1, Number(process.env.REQUESTS) || 16);
const MAX_JOBS = Math.max(1, Number(process.env.JOBS) || 6);
let activeRequests = 0;
const waiting = [];
async function acquireSlot() {
  if (activeRequests < MAX_REQUESTS) {
    activeRequests++;
    return;
  }
  await new Promise((resolve) => waiting.push(resolve));
}
function releaseSlot() {
  const next = waiting.shift();
  if (next) next(); // hand the slot straight to the next waiter
  else activeRequests--;
}

function parseJsonContent(rawText) {
  const trimmed = String(rawText).trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}

async function callJsonLLM(systemPrompt, userPayload, attempt = 1, useJsonMode = true) {
  try {
    const body = {
      model: MODEL,
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
    };
    if (useJsonMode) body.response_format = { type: "json_object" };
    await acquireSlot();
    let res, text, data;
    try {
      res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENROUTER_KEY}`,
          "Content-Type": "application/json",
          "X-Title": "IQBrisk locale translation",
        },
        body: JSON.stringify(body),
      });
      if (res.ok) data = await res.json();
      else text = await res.text();
    } finally {
      releaseSlot();
    }
    if (!res.ok) {
      if (useJsonMode && res.status === 400 && /response_format|json_object/i.test(text)) {
        console.warn("  [json mode unsupported, retrying without response_format]");
        return callJsonLLM(systemPrompt, userPayload, attempt, false);
      }
      throw new Error(`OpenRouter HTTP ${res.status}: ${text}`);
    }
    const rawText = data.choices?.[0]?.message?.content || "";
    return parseJsonContent(rawText);
  } catch (err) {
    if (attempt >= 5) throw err;
    const wait = Math.min(30000, 1500 * 2 ** (attempt - 1));
    console.warn(`  [retry ${attempt}/4 in ${wait}ms] ${err.message}`);
    await sleep(wait);
    return callJsonLLM(systemPrompt, userPayload, attempt + 1, useJsonMode);
  }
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

function validatePair(enStr, trStr) {
  if (typeof trStr !== "string" || !trStr.trim()) return "empty translation";
  if (!hasBalancedBraces(trStr)) return "unbalanced braces";
  if (extractPlaceholders(enStr) !== extractPlaceholders(trStr)) {
    return `placeholder mismatch (expected: ${extractPlaceholders(enStr)} | got: ${extractPlaceholders(trStr)})`;
  }
  if (extractTags(enStr) !== extractTags(trStr)) {
    return `HTML tag mismatch (expected: ${extractTags(enStr)} | got: ${extractTags(trStr)})`;
  }
  return null;
}

function fixEdgeWhitespace(enStr, trStr) {
  let out = trStr;
  if (enStr.startsWith(" ") && !out.startsWith(" ")) out = " " + out;
  if (enStr.endsWith(" ") && !out.endsWith(" ")) out = out + " ";
  return out;
}

function shouldSkipQuiz(p, val) {
  if (!/\p{L}/u.test(val)) return true;
  if (p === "intl" || p === "offer.locale" || p === "offer.payWord") return true;
  if (/\.ico\[\d+\]$/.test(p)) return true;
  if (/\.revs\[\d+\]\.n$/.test(p)) return true;
  if (/^offer\.(ce|cc|up\.h|up\.cards\[0\])$/.test(p)) return true;
  if (/^offer\.lbl\[(0|2)\]$/.test(p)) return true;
  if (/^offer\.lbl5\[(0|1|3|4)\]$/.test(p)) return true;
  if (/^offer\.methods\[[01]\]$/.test(p)) return true;
  if (p === "ct.emailPh") return true;
  if (p === "questions.q18b.options.a" || p === "questions.q18b.options.c") return true;
  return false;
}

function shouldSkipCourse(p, val) {
  if (!/\p{L}/u.test(val)) return true;
  if (p === "id" || p === "lang") return true;
  if (/^topics\[\d+\]\.(id|c|bg)$/.test(p)) return true;
  if (/^ui\.colors\[\d+\]\.hex$/.test(p)) return true;
  if (/^portrait\.sections\[\d+\]\.(save|type|topic)$/.test(p)) return true;
  if (/^lessons\[\d+\]\.(id|topic)$/.test(p)) return true;
  if (/^lessons\[\d+\]\.steps\[\d+\]\.(t|art|kind|key|save|compare|scale|style|shape|count|fill|target)$/.test(p)) return true;
  if (/^lessons\[\d+\]\.steps\[\d+\]\.distract\[\d+\]$/.test(p)) return true;
  if (/^lessons\[\d+\]\.steps\[\d+\]\.items\[\d+\]\.k$/.test(p)) return true;
  if (/^lessons\[\d+\]\.steps\[\d+\]\.values\[\d+\]\.id$/.test(p)) return true;
  if (/^lessons\[\d+\]\.steps\[\d+\]\.axes\[\d+\]\.(a|b)\[\d+\]$/.test(p)) return true;
  if (/^lessons\[2\]\.steps\[5\]\.items\[(0|1)\]\.(q|opts\[\d+\])$/.test(p)) return true;
  return false;
}

function shouldSkipGeneric(_p, val) {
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

function shouldSkipIndependent(p, val) {
  if (shouldSkipCourse(p, val)) return true;
  if (/\.(type|k|hex|id|topic|c|bg)$/.test(p)) return true;
  if (/^#[0-9A-Fa-f]{3,8}$/.test(String(val).trim())) return true;
  if (/gradient\(/.test(val)) return true;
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

function shouldSkipJustice(p, val) {
  if (shouldSkipIndependent(p, val)) return true;
  if (/\.(jart|kind|pair|risk|k)$/.test(p)) return true;
  return false;
}

function shouldSkipEastern(p, val) {
  if (shouldSkipJustice(p, val)) return true;
  if (/\.zart$/.test(p)) return true;
  return false;
}

const STYLE_NOTE = "Note: These are member tests about decisions, planning, leadership and negotiation. Translate every sentence, including option descriptions. Keep placeholders such as {n}, {t}, {g}, {u}, {p} and {s}. Keep dollar amounts and the $ symbol. Keep personal names. Do not translate skill ids such as design, data, client, docs, or style codes such as vis, coa, aff, dem, pac, com, col, cmp, acc, avo.";
const FLEX_NOTE = "Note: This is a scored mental flexibility test. Translate every sentence, including result types and tips. Keep placeholders such as {n}, {t}, {o} and {s}, and keep the HTML tag <em> in titles. Keep personal names. Do not translate item ids, compass codes, or direction codes such as left, right and far.";
const JUSTICE_NOTE = "Note: Keep answer positions and step types. Do not translate illustration ids (jart), exercise kinds, pair labels, risk codes (low, med, high), or item keys. Keep personal names. Keep placeholder tokens such as {n} and {m}, and keep dollar amounts.";
const EASTERN_NOTE = "Note: Keep answer positions, step types, illustration ids (zart), exercise kinds, and save keys. Keep Japanese/Chinese terms such as zazen, mushin, wu wei, kaizen, gaman, wabi-sabi, kintsugi, shoshin, ensō. Keep placeholders such as {n}, {m}, {g}, {p}.";

function collectStrings(obj, skipFn, prefix = "", list = []) {
  if (typeof obj === "string") {
    if (!skipFn(prefix, obj)) list.push({ path: prefix, text: obj });
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => collectStrings(v, skipFn, `${prefix}[${i}]`, list));
  } else if (obj && typeof obj === "object") {
    for (const k of Object.keys(obj)) {
      collectStrings(obj[k], skipFn, prefix ? `${prefix}.${k}` : k, list);
    }
  }
  return list;
}

function applyTranslations(obj, map, prefix = "") {
  if (typeof obj === "string") {
    return Object.prototype.hasOwnProperty.call(map, prefix) ? map[prefix] : obj;
  }
  if (Array.isArray(obj)) {
    return obj.map((v, i) => applyTranslations(v, map, `${prefix}[${i}]`));
  }
  if (obj && typeof obj === "object") {
    const out = {};
    for (const k of Object.keys(obj)) {
      out[k] = applyTranslations(obj[k], map, prefix ? `${prefix}.${k}` : k);
    }
    return out;
  }
  return obj;
}

async function translateEntries(entries, langCode, meta, contextNote = "") {
  const CHUNK_SIZE = 45;
  // All chunks start at once; the global request limiter decides how many are really in flight.
  const CONCURRENCY = Infinity;
  const chunks = [];
  for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
    chunks.push(entries.slice(i, i + CHUNK_SIZE));
  }

  const systemPrompt = [
    `You are a native ${meta.name} (${meta.bcp47}) product localizer for IQBrisk, a consumer IQ test and cognitive training platform.`,
    `Translate every English value in the input JSON object "items" into natural, idiomatic, concise ${meta.name}.`,
    `Use friendly, informal singular "you" appropriate for modern consumer apps, except where formal phrasing is standard in billing/legal notices.`,
    `STRICT TECHNICAL RULES:`,
    `1. Return ONLY valid JSON of the exact shape: {"items": {"0": "...", "1": "..."}} containing every input key.`,
    `2. Preserve ALL placeholders and variables EXACTLY verbatim: e.g. {n}, {total}, {tp}, {mp}, {email}, \${nb}, \${QUIZ.length}, \${na}. Never translate variable names inside braces.`,
    `3. For ICU plural strings like "{mistakes, plural, =0 {no mistakes} one {# mistake} other {# mistakes}}", keep the outer ICU variable name and valid CLDR plural categories for ${langCode} (=0, one, few, many, other — always include "other"), translating ONLY the text inside the inner braces and keeping #.`,
    `4. Preserve ALL HTML tags and attributes EXACTLY verbatim (<em>, </em>, <b>, </b>, <p>, </p>, <br>, <ol>, <li>, <div class="ex-box">, <a href="...">, <b style="...">). Keep the exact same number and order of tags.`,
    `5. Keep brand names ("IQBrisk", "IQ Brisk", "Brain Boost Pack", "Brain Booster Pack", "Memory Mastery", "Apple Pay", "Google Pay"), box letters ("A", "B", "C", "D"), and example dollar amounts ("$3.30", "$0.15", "$50", "$100", "$500", "$405") with the exact same digits and "$" symbol so math explanations match answer options.`,
    `6. Keep UI button labels and Big5 "short" radar labels concise (<=10 chars for short radar labels) so mobile UI does not overflow.`,
    contextNote,
  ].filter(Boolean).join("\n");

  const resultByPath = {};
  let cursor = 0;

  async function worker() {
    while (cursor < chunks.length) {
      const idx = cursor++;
      const chunk = chunks[idx];
      const payload = { items: Object.fromEntries(chunk.map((e, i) => [String(i), e.text])) };
      const started = Date.now();
      const tick = () => new Date().toLocaleTimeString("en-GB", { hour12: false });
      console.log(`    ${tick()}  [${langCode}] chunk ${idx + 1}/${chunks.length}  requesting ${chunk.length} strings`);
      const res = await callJsonLLM(systemPrompt, payload);
      const outItems = res?.items || {};

      const failed = [];
      chunk.forEach((entry, i) => {
        const candidate = outItems[String(i)];
        const err = validatePair(entry.text, candidate);
        if (err) failed.push({ i, entry, err, candidate });
        else resultByPath[entry.path] = fixEdgeWhitespace(entry.text, candidate);
      });

      const took = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`    ${tick()}  [${langCode}] chunk ${idx + 1}/${chunks.length}  received${failed.length ? `, ${failed.length} to repair` : ""}  ${took}s`);
      let pending = failed;
      for (let attempt = 1; pending.length > 0 && attempt <= 4; attempt++) {
        console.log(`    ${tick()}  [${langCode}] chunk ${idx + 1}/${chunks.length}  repair ${attempt}/4 for ${pending.length} strings`);
        const repairPrompt =
          systemPrompt +
          "\nCRITICAL FIX: Your previous attempt had placeholder or HTML tag mismatches. Match every {placeholder}, ${var}, and HTML tag (<...>) from the English string character-for-character, in the same order. Do not drop <b> or </b>.";
        const repairPayload = {
          items: Object.fromEntries(pending.map((f) => [String(f.i), f.entry.text])),
        };
        const repaired = (await callJsonLLM(repairPrompt, repairPayload))?.items || {};
        const still = [];
        for (const f of pending) {
          const cand2 = repaired[String(f.i)];
          const err2 = validatePair(f.entry.text, cand2);
          if (err2) still.push({ ...f, err: err2, candidate: cand2 });
          else resultByPath[f.entry.path] = fixEdgeWhitespace(f.entry.text, cand2);
        }
        pending = still;
      }
      if (pending.length > 0) {
        const f = pending[0];
        throw new Error(
          `Validation failed after retry on [${langCode}] ${f.entry.path}: ${f.err}\n  EN: ${f.entry.text}\n  OUT: ${f.candidate}`,
        );
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, () => worker()));
  // Note: worker() pulls from a shared cursor, so every chunk is handled exactly once.
  return resultByPath;
}

async function adaptSharpMindSeq2(courseObj, langCode, meta) {
  const l3 = courseObj.lessons?.find((l) => l.id === "l3");
  const seq2 = l3?.steps?.find((s) => s.key === "seq2");
  if (!seq2 || !Array.isArray(seq2.items)) return;

  const monthPrompt = [
    `Adapt this calendar-month initial sequence puzzle into ${meta.name} (${meta.bcp47}).`,
    `In English: q="J, F, M, A, M, ?", opts=["J","A","S","N"], correct index a=0, hint="Think about the calendar.", why="First letters of the months: January, February, March, April, May, June."`,
    `Use the actual month names in ${meta.name} (initials of months 1..5 in "q" ending with ", ?", and month 6's initial as opts[0], plus 3 distinct distractor letters in opts[1..3] that do NOT equal opts[0]).`,
    `Return ONLY JSON: {"q": "...", "opts": ["...", "...", "...", "..."], "hint": "...", "why": "..."}`,
  ].join("\n");

  const adapted = await callJsonLLM(monthPrompt, { locale: langCode, language: meta.name });
  if (
    adapted &&
    typeof adapted.q === "string" &&
    Array.isArray(adapted.opts) &&
    adapted.opts.length === 4 &&
    typeof adapted.hint === "string" &&
    typeof adapted.why === "string"
  ) {
    seq2.items[3] = {
      ...seq2.items[3],
      q: adapted.q,
      opts: adapted.opts.map(String),
      a: 0,
      hint: adapted.hint,
      why: adapted.why,
    };
  }
}

/** Test sources keep ui.levels as [minScore, label, text]; locale files store {label, text}. Compare like with like. */
function levelsAsObjects(obj) {
  if (!Array.isArray(obj?.ui?.levels) || !obj.ui.levels.every((l) => Array.isArray(l) && l.length === 3)) return obj;
  const out = structuredClone(obj);
  out.ui.levels = out.ui.levels.map(([, label, text]) => ({ label, text }));
  return out;
}

const readSource = (rel) => levelsAsObjects(JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")));

/** Skip rules and prompt note for each kind of whole-file JSON. */
function modeConfig(mode) {
  switch (mode) {
    case "quiz":
      return {
        skip: shouldSkipQuiz,
        note: `Note: In questions.q10.options, a..e are space objects and f ("Submarine") is the odd one out. In questions.q18b (Ponzo railway line-length illusion), keep the HTML tag <em> in questions.q18b.title, keep options a/c ("A"/"B") untouched if present, and translate questions.q18b.options.b ("Equal") concisely as the equal-length option so it fits in a narrow 3-column mobile button. In questions.q23, overtaking 3rd place puts you in 3rd place (option c). In questions.q33.options, keep all 6 options as distinct single concrete nouns, with option d translating "Station". On the horizon halfway screen, keep the HTML tag <em> in horizon.title and keep the digits 2%. Keep "IQ" in horizon.iq. Keep horizon.start, horizon.pace, horizon.logic, horizon.logicVal and horizon.btn short so the card and chips do not overflow. In offer.offerB, localize each entry of offer.offerB.tickerNames into a common, natural first name used in the target language (18 distinct names, no English repeats unless normal in that language); preserve placeholders ({name}, {iq}, {code}, {d}, {tp}, {mp}, {date}, {sup}, {t}, {r}) and HTML tags (<em>, <b>, <a>); keep offer.offerB button/tile/label strings short so mobile UI does not overflow.`,
      };
    case "member-test":
      return {
        skip: shouldSkipMemberTest,
        note: `Note: These are scored member tests. Translate each option on its own and leave the correct option in the same position. In the verbal test, leave the English words being judged in English, including words inside HTML such as CANDID. In the mastermind test, keep map grids, clue codes, and personal names unchanged, and keep each contradiction pair intact.`,
      };
    case "style-test":
      return { skip: shouldSkipStyleTest, note: STYLE_NOTE };
    case "flex-test":
      return { skip: shouldSkipFlexTest, note: FLEX_NOTE };
    default:
      return { skip: shouldSkipGeneric, note: "" };
  }
}

async function translateJsonFile(relEn, relOut, langCode, meta, mode = "generic", noteOverride) {
  const outPath = path.join(root, relOut);
  if (!force && fs.existsSync(outPath)) {
    console.log(`  [skip] ${relOut}`);
    return;
  }
  const src = readSource(relEn);
  const { skip: skipFn, note: modeNote } = modeConfig(mode);
  const entries = collectStrings(src, skipFn);
  const note = noteOverride ?? modeNote;
  const chunks = Math.max(1, Math.ceil(entries.length / 45));
  console.log(`    [${langCode}] ${entries.length} strings, ${chunks} chunk${chunks === 1 ? "" : "s"} of up to 45`);
  const map = await translateEntries(entries, langCode, meta, note);
  const out = applyTranslations(structuredClone(src), map);

  if (mode === "quiz") {
    out.intl = meta.bcp47;
    out.offer.locale = meta.bcp47;
    // Older quizzes stored the memory word as questions.q33.options.d ("Station").
    // The current quiz keeps that word in content/quiz.json, so this field is absent.
    const memoryOption = out.questions?.q33?.options?.d;
    if (typeof memoryOption === "string" && out.screens?.mword) {
      out.screens.mword.word = memoryOption.trim().toLocaleUpperCase(meta.bcp47);
    }
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`  [wrote] ${relOut} (${entries.length} strings)`);
}

async function translateCourseFile(relEn, relOut, langCode, meta, isSharpMind = false, skipFn = shouldSkipCourse, extraNote) {
  const outPath = path.join(root, relOut);
  if (!force && fs.existsSync(outPath)) {
    console.log(`  [skip] ${relOut}`);
    return;
  }
  const code = fs.readFileSync(path.join(root, relEn), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  const src = sandbox.window.COURSE;

  const entries = collectStrings(src, skipFn);
  const note = extraNote || (isSharpMind
    ? `Note: In ui.colors, "name" is ALL-CAPS colour word displayed in the Stroop test and "btn" is Title-Case button label. In wordpick exercises (words & decoys), keep all 10 words and 10 decoys as distinct concrete everyday nouns. For Latin alphabet sequences A,C,E,G and Z,X,V,T, clarify "in the Latin alphabet" in why/intro if ${meta.name} uses a non-Latin script.`
    : `Note: Keep Big Five scales.*.short labels very short (max 8-10 chars) so they fit around the radar SVG.`);

  const chunks = Math.max(1, Math.ceil(entries.length / 45));
  console.log(`    [${langCode}] ${entries.length} strings, ${chunks} chunk${chunks === 1 ? "" : "s"} of up to 45`);
  const map = await translateEntries(entries, langCode, meta, note);
  const out = applyTranslations(structuredClone(src), map);
  out.lang = langCode;

  if (isSharpMind) {
    await adaptSharpMindSeq2(out, langCode, meta);
  }

  const jsOut = `// ${path.basename(relOut)}\nwindow.COURSE = ${JSON.stringify(out, null, 2)};\n`;
  fs.writeFileSync(outPath, jsOut, "utf8");
  console.log(`  [wrote] ${relOut} (${entries.length} strings)`);
}

function walkStrings(obj, prefix, list) {
  if (typeof obj === "string") list.push(prefix);
  else if (Array.isArray(obj)) obj.forEach((v, i) => walkStrings(v, `${prefix}[${i}]`, list));
  else if (obj && typeof obj === "object") {
    for (const k of Object.keys(obj)) walkStrings(obj[k], prefix ? `${prefix}.${k}` : k, list);
  }
  return list;
}

/** Sets a value by a path such as "a.b[2].c", creating objects and arrays on the way. */
function setDot(obj, dotPath, value) {
  const keys = dotPath.match(/[^.[\]]+/g) ?? [];
  let cur = obj;
  keys.forEach((key, i) => {
    const last = i === keys.length - 1;
    const k = /^\d+$/.test(key) && Array.isArray(cur) ? Number(key) : key;
    if (last) {
      cur[k] = value;
      return;
    }
    if (!cur[k] || typeof cur[k] !== "object") cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[k];
  });
}

const UI_NOTE =
  "Note: This is UI copy for a consumer app (catalog cards, a daily session checklist, a progress dashboard, badges and achievements, a monthly progress email). Keep the tone warm, encouraging and positive, never negative or judgmental. Keep ICU plural syntax such as {count, plural, one {# day} other {# days}} and use the correct plural categories for the target language. Keep placeholders such as {name}, {n}, {minutes}, {count}, {points}, {domain}, {done}, {total}, {earned}, {xp}, {current}, {target} and {date} unchanged. Keep it short enough for buttons, badges and small cards.";

/** Strings in `src` that `dest` does not have yet, optionally only under the given key prefixes. */
function missingEntries(src, dest, include, skipFn = shouldSkipGeneric) {
  const present = new Set(walkStrings(dest, "", []));
  return collectStrings(src, skipFn).filter(
    (entry) => !present.has(entry.path) && (!include || include.some((prefix) => entry.path.startsWith(prefix))),
  );
}

/** Fill keys added to the English file without retranslating an existing locale file. */
async function translateMissingJson(relEn, relOut, langCode, meta, include, note = UI_NOTE, mode = "generic") {
  const outPath = path.join(root, relOut);
  if (!fs.existsSync(outPath)) {
    await translateJsonFile(relEn, relOut, langCode, meta, mode, mode === "generic" ? note : undefined); // whole file is new
    return;
  }
  const src = readSource(relEn);
  const dest = JSON.parse(fs.readFileSync(outPath, "utf8"));
  const { skip, note: modeNote } = modeConfig(mode);
  const missing = missingEntries(src, dest, include, skip);
  if (!missing.length) {
    console.log(`  [up to date] ${relOut}`);
    return;
  }
  const map = await translateEntries(missing, langCode, meta, mode === "generic" ? note : modeNote);
  for (const entry of missing) setDot(dest, entry.path, map[entry.path]);
  fs.writeFileSync(outPath, JSON.stringify(dest, null, 2) + "\n", "utf8");
  console.log(`  [merged] ${relOut} (+${missing.length})`);
}

/** Same for a course .js file: translate only the strings the locale file does not have yet. */
async function translateMissingCourse(relEn, relOut, langCode, meta, skipFn = shouldSkipCourse, note) {
  const load = (rel) => {
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox);
    return sandbox.window.COURSE;
  };
  const dest = load(relOut);
  const missing = missingEntries(load(relEn), dest, null, skipFn);
  if (!missing.length) {
    console.log(`  [up to date] ${relOut}`);
    return;
  }
  const map = await translateEntries(missing, langCode, meta, note ?? "");
  for (const entry of missing) setDot(dest, entry.path, map[entry.path]);
  fs.writeFileSync(path.join(root, relOut), `// ${path.basename(relOut)}\nwindow.COURSE = ${JSON.stringify(dest, null, 2)};\n`, "utf8");
  console.log(`  [merged] ${relOut} (+${missing.length})`);
}

// =============================================================================================
// TARGETS: everything that gets translated. See "HOW TO WIRE NEW TRANSLATABLE CONTENT" at the top.
//   id     short name, used by --only=
//   type   "merge" | "json" | "course" | "copy"
//   en     path of the English source;  out  path of the locale file, with {lang} in it
// =============================================================================================
const JUSTICE_DIR = "content/courses/hidden-psychology-of-justice";

const TARGETS = [
  // --- UI copy: new keys in the English file are detected and translated automatically ---
  ...["", "account", "billing", "cancel", "certificate", "login-code", "report"].map((dir) => ({
    id: dir ? `messages-${dir}` : "messages",
    type: "merge",
    en: `messages/${dir ? `${dir}/` : ""}en.json`,
    out: `messages/${dir ? `${dir}/` : ""}{lang}.json`,
  })),
  {
    // No `include` list: every key missing from a locale file is translated, so a new namespace
    // can never be silently skipped. (Add `include: ["prefix."]` only to deliberately limit a target.)
    id: "library",
    type: "merge",
    en: "messages/library/en.json",
    out: "messages/library/{lang}.json",
  },

  // --- Whole files, translated once when the locale file is missing ---
  { id: "quiz", type: "json", mode: "quiz", en: "public/test/i18n/en.json", out: "public/test/i18n/{lang}.json" },
  // public/quiz is a mirror of public/test: copied, never translated twice.
  // New quiz strings (split-test questions such as q02b, q18b, and the horizon halfway screen) are picked up from public/test/i18n/en.json.
  { id: "quiz-mirror", type: "copy", en: "public/quiz/i18n/en.json", from: "public/test/i18n/{lang}.json", out: "public/quiz/i18n/{lang}.json" },
  { id: "quick-iq", type: "json", mode: "test", en: "content/tests/quick-iq/i18n/en.json", out: "content/tests/quick-iq/i18n/{lang}.json" },
  { id: "matrix-reasoning", type: "json", mode: "test", en: "content/tests/matrix-reasoning/i18n/en.json", out: "content/tests/matrix-reasoning/i18n/{lang}.json" },
  { id: "memory-capacity", type: "json", mode: "test", en: "content/tests/memory-capacity/i18n/en.json", out: "content/tests/memory-capacity/i18n/{lang}.json" },
  { id: "spatial-thinking", type: "json", mode: "test", en: "content/tests/spatial-thinking/i18n/en.json", out: "content/tests/spatial-thinking/i18n/{lang}.json" },
  ...["verbal-intelligence", "visual-memory", "focus-concentration", "emotional-intelligence", "blind-spots", "mastermind"].map((slug) => ({
    id: slug, type: "json", mode: "member-test", en: `content/tests/${slug}/i18n/en.json`, out: `content/tests/${slug}/i18n/{lang}.json`,
  })),
  ...["decision-style", "planning-strategy", "leadership-style", "negotiation-style"].map((slug) => ({
    id: slug, type: "json", mode: "style-test", en: `content/tests/${slug}/i18n/en.json`, out: `content/tests/${slug}/i18n/{lang}.json`,
  })),
  { id: "mental-flexibility", type: "json", mode: "flex-test", en: "content/tests/mental-flexibility/i18n/en.json", out: "content/tests/mental-flexibility/i18n/{lang}.json" },

  // --- Courses (window.COURSE = {...} files) ---
  { id: "sharp-mind", type: "course", sharpMind: true, en: "content/courses/sharp-mind/content-en.js", out: "content/courses/sharp-mind/content-{lang}.js" },
  { id: "beyond-iq", type: "course", en: "content/courses/beyond-iq/portrait-en.js", out: "content/courses/beyond-iq/portrait-{lang}.js" },
  {
    id: "independent-mind", type: "course", skip: shouldSkipIndependent,
    en: "content/courses/independent-mind/independent-en.js", out: "content/courses/independent-mind/independent-{lang}.js",
    note: "Note: Keep answer positions and step types. Translate the situations, questions and explanations. Keep placeholder tokens such as {n}, {o} and {name}.",
  },
  {
    id: "justice", type: "course", skip: shouldSkipJustice, note: JUSTICE_NOTE,
    en: `${JUSTICE_DIR}/justice-en.js`, out: `${JUSTICE_DIR}/justice-{lang}.js`,
  },
  {
    id: "eastern-mind", type: "course", skip: shouldSkipEastern, note: EASTERN_NOTE,
    en: "content/courses/eastern-mind/zen-en.js", out: "content/courses/eastern-mind/zen-{lang}.js",
  },
];

for (const id of onlyTargets ?? []) {
  if (!TARGETS.some((t) => t.id === id)) throw new Error(`Unknown target "${id}". Known: ${TARGETS.map((t) => t.id).join(", ")}`);
}
const activeTargets = TARGETS.filter((t) => !onlyTargets || onlyTargets.includes(t.id));

const outFor = (target, lang) => target.out.replace("{lang}", lang);
const exists = (rel) => fs.existsSync(path.join(root, rel));

const loadCourse = (rel) => {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox);
  return sandbox.window.COURSE;
};

/** How much is left for this target and locale: 0 = done, "new" = file missing, N = strings missing. */
function pending(target, lang) {
  const out = outFor(target, lang);
  if (target.type === "copy") {
    const from = target.from.replace("{lang}", lang);
    const same = exists(out) && exists(from) && fs.readFileSync(path.join(root, out), "utf8") === fs.readFileSync(path.join(root, from), "utf8");
    if (!same) return "new";
    // The mirrored source may still be missing new English keys; the copy must wait for that job.
    const source = TARGETS.find((t) => t.out === target.from);
    if (source && source.type !== "copy" && pending(source, lang) !== 0) return "new";
    return 0;
  }
  if (!exists(out)) return "new";
  if (force && target.type !== "merge") return "new";
  if (target.type === "course") {
    return missingEntries(loadCourse(target.en), loadCourse(out), null, target.skip ?? shouldSkipCourse).length;
  }
  const src = readSource(target.en);
  const skip = target.type === "json" ? modeConfig(target.mode).skip : shouldSkipGeneric;
  return missingEntries(src, JSON.parse(fs.readFileSync(path.join(root, out), "utf8")), target.include, skip).length;
}

async function runTarget(target, lang) {
  const meta = TARGET_LOCALES[lang];
  const out = outFor(target, lang);
  if (target.type === "copy") {
    fs.mkdirSync(path.dirname(path.join(root, out)), { recursive: true });
    fs.copyFileSync(path.join(root, target.from.replace("{lang}", lang)), path.join(root, out));
    console.log(`  [copied] ${out}`);
    return;
  }
  if (target.type === "merge") return translateMissingJson(target.en, out, lang, meta, target.include, target.note);
  if (target.type === "json") {
    if (force || !exists(out)) return translateJsonFile(target.en, out, lang, meta, target.mode);
    return translateMissingJson(target.en, out, lang, meta, null, undefined, target.mode);
  }
  if (force || !exists(out)) return translateCourseFile(target.en, out, lang, meta, !!target.sharpMind, target.skip, target.note);
  return translateMissingCourse(target.en, out, lang, meta, target.skip, target.note);
}

/** English sources on disk that no TARGETS entry translates: the "left out" safety net. */
function uncoveredSources() {
  const covered = new Set(TARGETS.map((t) => t.en).filter(Boolean));
  const found = [];
  const visit = (rel) => {
    for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) visit(child);
      else if (entry.name === "en.json" || (/^[\w-]+-en\.js$/.test(entry.name) && child.startsWith("content/courses/"))) found.push(child);
    }
  };
  for (const top of ["messages", "content", "public"]) visit(top);
  return found.filter((f) => !covered.has(f)).sort();
}

function fmtDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return m ? `${m}m ${String(r).padStart(2, "0")}s` : `${r}s`;
}

(async function main() {
  console.log(`Model: ${MODEL}${keySource ? `  |  OpenRouter key from ${keySource}` : ""}`);
  console.log(`Locales (${selectedLocales.length}): ${selectedLocales.join(", ")}`);
  if (force) console.log(`--force is on: json and course files that already exist will be translated again.`);
  console.log(`Finished work is skipped. Ctrl+C is safe; run the same command again to continue.\n`);

  const uncovered = uncoveredSources();
  if (uncovered.length) {
    console.warn(`WARNING: English sources that no TARGETS entry translates (add one for each):\n  ${uncovered.join("\n  ")}\n`);
  }

  const jobs = [];
  for (const target of activeTargets) {
    const todo = [];
    for (const lang of selectedLocales) {
      const left = pending(target, lang);
      if (left !== 0) {
        todo.push(`${lang}${left === "new" ? "" : `(+${left})`}`);
        jobs.push({ target, lang });
      }
    }
    const done = selectedLocales.length - todo.length;
    console.log(`${target.id.padEnd(22)} ${String(done).padStart(2)}/${selectedLocales.length} done${todo.length ? `   todo: ${todo.join(" ")}` : ""}`);
  }

  console.log(`\n${jobs.length} file${jobs.length === 1 ? "" : "s"} left.`);
  if (!jobs.length) {
    console.log("Nothing to translate. Run: node scripts/check-locales.mjs");
    return;
  }
  if (dryRun) {
    console.log("Status only. Nothing was sent to OpenRouter.");
    return;
  }

  console.log(`Running up to ${MAX_JOBS} files at once, ${MAX_REQUESTS} requests in flight (env JOBS / REQUESTS to change).`);
  console.log("Course files are the slow ones (hundreds of strings). Each chunk line means a request is in flight.\n");
  const started = Date.now();
  let next = 0;
  let finished = 0;
  const failures = [];
  async function jobWorker() {
    while (next < jobs.length) {
      const i = next++;
      const { target, lang } = jobs[i];
      console.log(`\n[start ${i + 1}/${jobs.length}] ${lang}  ${TARGET_LOCALES[lang].name}  ${target.id}  |  elapsed ${fmtDuration(Date.now() - started)}`);
      try {
        await runTarget(target, lang);
        finished++;
        console.log(`[done ${finished}/${jobs.length}] ${lang} ${target.id}  |  elapsed ${fmtDuration(Date.now() - started)}`);
      } catch (err) {
        failures.push({ target, lang });
        console.error(`[FAILED] ${lang} ${target.id}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_JOBS, jobs.length) }, () => jobWorker()));

  // Copy targets (quiz-mirror) can become stale after the source locale file is updated.
  for (const target of activeTargets) {
    if (target.type !== "copy") continue;
    for (const lang of selectedLocales) {
      if (pending(target, lang) === 0) continue;
      console.log(`\n[copy] ${lang}  ${target.id}`);
      try {
        await runTarget(target, lang);
        finished++;
      } catch (err) {
        failures.push({ target, lang });
        console.error(`[FAILED] ${lang} ${target.id}: ${err.message}`);
      }
    }
  }

  console.log(`\nDone in ${fmtDuration(Date.now() - started)}. ${finished} file${finished === 1 ? "" : "s"} written.`);
  if (failures.length) {
    console.error(`${failures.length} failed (run the same command again to retry just those):`);
    for (const f of failures) console.error(`  ${f.lang} ${f.target.id}`);
    process.exitCode = 1;
  } else {
    console.log("Run: node scripts/check-locales.mjs");
  }
})();
