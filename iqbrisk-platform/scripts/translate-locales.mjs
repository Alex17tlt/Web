// scripts/translate-locales.mjs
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
const dryRun = args.includes("--dry-run");
const newContent = args.includes("--new-content");
const onlyArg = args.find((a) => a.startsWith("--locales="));
const selectedLocales = onlyArg
  ? onlyArg.slice("--locales=".length).split(",").map((s) => s.trim()).filter(Boolean)
  : Object.keys(TARGET_LOCALES);

for (const loc of selectedLocales) {
  if (!TARGET_LOCALES[loc]) throw new Error(`Unknown target locale: ${loc}`);
}

const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
if (!OPENROUTER_KEY && !dryRun) {
  console.error("Error: Set OPENROUTER_API_KEY in your environment first.");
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

function shouldSkipStyleTest(p, val) {
  if (shouldSkipGeneric(p, val)) return true;
  if (/^#[0-9A-Fa-f]{3,8}$/.test(String(val).trim())) return true;
  if (/gradient\(/.test(val)) return true;
  return false;
}

function shouldSkipJustice(p, val) {
  if (shouldSkipIndependent(p, val)) return true;
  if (/\.(jart|kind|pair|risk|k)$/.test(p)) return true;
  return false;
}

const STYLE_NOTE = "Note: These are member tests about decisions and planning. Translate every sentence, including option descriptions. Keep placeholders such as {n}, {t}, {g}, {u} and {p}. Keep dollar amounts and the $ symbol.";
const JUSTICE_NOTE = "Note: Keep answer positions and step types. Do not translate illustration ids (jart), exercise kinds, pair labels, risk codes (low, med, high), or item keys. Keep personal names. Keep placeholder tokens such as {n} and {m}, and keep dollar amounts.";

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

async function translateJsonFile(relEn, relOut, langCode, meta, mode = "generic") {
  const outPath = path.join(root, relOut);
  if (!force && fs.existsSync(outPath)) {
    console.log(`  [skip] ${relOut}`);
    return;
  }
  const src = JSON.parse(fs.readFileSync(path.join(root, relEn), "utf8"));
  const skipFn = mode === "quiz" ? shouldSkipQuiz : mode === "member-test" ? shouldSkipMemberTest : mode === "style-test" ? shouldSkipStyleTest : shouldSkipGeneric;
  const entries = collectStrings(src, skipFn);
  const note =
    mode === "quiz"
      ? `Note: In questions.q10.options, a..e are space objects and f ("Submarine") is the odd one out. In questions.q23, overtaking 3rd place puts you in 3rd place (option c). In questions.q33.options, keep all 6 options as distinct single concrete nouns, with option d translating "Station".`
      : mode === "member-test"
        ? `Note: These are scored member tests. Translate each option on its own and leave the correct option in the same position. In the verbal test, leave the English words being judged in English, including words inside HTML such as CANDID.`
        : mode === "style-test"
          ? STYLE_NOTE
          : "";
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

function setDot(obj, dotPath, value) {
  const parts = dotPath.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

// Library keys that are translated from en.json: catalog cards and the daily-session / progress copy.
const LIBRARY_PREFIXES = [
  "courses.independentMind.",
  "tests.verbalIntelligence.",
  "tests.visualMemory.",
  "tests.focusConcentration.",
  "tests.emotionalIntelligence.",
  "courses.hiddenJustice.",
  "tests.decisionStyle.",
  "tests.planningStrategy.",
  "daily.",
  "progress.",
  "progressEmail.",
  "skills.",
  "games.ruleRush.",
];

function missingLibraryEntries(src, dest) {
  const present = new Set(walkStrings(dest, "", []));
  return collectStrings(src, shouldSkipGeneric).filter(
    (entry) => !present.has(entry.path) && LIBRARY_PREFIXES.some((prefix) => entry.path.startsWith(prefix)),
  );
}

/** Fill library keys added to en.json without retranslating an existing locale file. */
async function translateMissingJson(relEn, relOut, langCode, meta) {
  const outPath = path.join(root, relOut);
  const src = JSON.parse(fs.readFileSync(path.join(root, relEn), "utf8"));
  const dest = JSON.parse(fs.readFileSync(outPath, "utf8"));
  const missing = missingLibraryEntries(src, dest);
  if (!missing.length) {
    console.log(`  [library up to date] ${relOut}`);
    return;
  }
  const map = await translateEntries(
    missing,
    langCode,
    meta,
    "Note: This is UI copy for a consumer app (catalog card titles, a daily session checklist, a progress dashboard and a monthly progress email). Keep the tone warm, encouraging and positive, never negative or judgmental. Keep ICU plural syntax such as {count, plural, one {# day} other {# days}} and use the correct plural categories for the target language. Keep placeholders such as {name}, {n}, {minutes}, {count}, {points}, {domain}, {done} and {total} unchanged. Keep it short enough for buttons and small cards.",
  );
  for (const entry of missing) setDot(dest, entry.path, map[entry.path]);
  fs.writeFileSync(outPath, JSON.stringify(dest, null, 2) + "\n", "utf8");
  console.log(`  [merged] ${relOut} (+${missing.length})`);
}

const MESSAGE_DIRS = [
  "messages",
  "messages/account",
  "messages/billing",
  "messages/cancel",
  "messages/certificate",
  "messages/library",
  "messages/login-code",
  "messages/report",
];

const NEW_TESTS = ["decision-style", "planning-strategy"];
const JUSTICE_EN = "content/courses/hidden-psychology-of-justice/justice-en.js";
const justiceOut = (lang) => `content/courses/hidden-psychology-of-justice/justice-${lang}.js`;

function cardsMissing(lang) {
  const file = path.join(root, `messages/library/${lang}.json`);
  const src = JSON.parse(fs.readFileSync(path.join(root, "messages/library/en.json"), "utf8"));
  if (!fs.existsSync(file)) return missingLibraryEntries(src, {}).length;
  return missingLibraryEntries(src, JSON.parse(fs.readFileSync(file, "utf8"))).length;
}

function fmtDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return m ? `${m}m ${String(r).padStart(2, "0")}s` : `${r}s`;
}

async function translateNewContent() {
  const rows = selectedLocales.map((lang) => {
    const tests = Object.fromEntries(NEW_TESTS.map((slug) => [
      slug,
      !force && fs.existsSync(path.join(root, `content/tests/${slug}/i18n/${lang}.json`)),
    ]));
    const course = !force && fs.existsSync(path.join(root, justiceOut(lang)));
    const cards = !force && cardsMissing(lang) === 0;
    return { lang, tests, course, cards };
  });

  console.log(`New content translation`);
  console.log(`Model: ${MODEL}`);
  console.log(`Locales (${selectedLocales.length}): ${selectedLocales.join(", ")}`);
  if (force) console.log(`--force is on: test and course files that already exist will be translated again.`);
  console.log(`\nAlready finished files are skipped. Ctrl+C is safe; run the same command again to continue.\n`);
  const col = (value) => String(value).padEnd(8);
  console.log(`${col("locale")} ${col("decision")} ${col("planning")} ${col("justice")} ${col("cards")}`);
  for (const row of rows) {
    const mark = (done) => col(done ? "ok" : "todo");
    console.log(
      `${col(row.lang)} ${mark(row.tests["decision-style"])} ${mark(row.tests["planning-strategy"])} ${mark(row.course)} ${mark(row.cards)}`,
    );
  }

  const jobs = [];
  for (const row of rows) {
    for (const slug of NEW_TESTS) {
      if (!row.tests[slug]) jobs.push({ lang: row.lang, label: slug, kind: "test", slug });
    }
    if (!row.course) jobs.push({ lang: row.lang, label: "hidden-psychology-of-justice", kind: "course" });
    if (!row.cards) jobs.push({ lang: row.lang, label: "library copy", kind: "cards" });
  }

  const doneLocales = rows.filter((row) => NEW_TESTS.every((slug) => row.tests[slug]) && row.course && row.cards).length;
  console.log(`\n${doneLocales}/${rows.length} locales already complete. ${jobs.length} files left.`);
  if (!jobs.length) {
    console.log("Nothing to translate. Run: node scripts/check-locales.mjs");
    return;
  }
  if (dryRun) {
    console.log("Dry run only. Nothing was sent to OpenRouter.");
    return;
  }

  console.log("The course file is the slow one (about 900 strings). Each chunk line means a request is in flight.\n");
  console.log(`Running up to ${MAX_JOBS} files at once, ${MAX_REQUESTS} requests in flight (env JOBS / REQUESTS to change).\n`);
  const started = Date.now();
  let next = 0;
  let finished = 0;
  const failures = [];
  async function jobWorker() {
    while (next < jobs.length) {
      const i = next++;
      const job = jobs[i];
      const meta = TARGET_LOCALES[job.lang];
      console.log(`\n[start ${i + 1}/${jobs.length}] ${job.lang}  ${meta.name}  ${job.label}  |  elapsed ${fmtDuration(Date.now() - started)}`);
      try {
        if (job.kind === "test") {
          await translateJsonFile(`content/tests/${job.slug}/i18n/en.json`, `content/tests/${job.slug}/i18n/${job.lang}.json`, job.lang, meta, "style-test");
        } else if (job.kind === "course") {
          await translateCourseFile(JUSTICE_EN, justiceOut(job.lang), job.lang, meta, false, shouldSkipJustice, JUSTICE_NOTE);
        } else {
          await translateMissingJson("messages/library/en.json", `messages/library/${job.lang}.json`, job.lang, meta);
        }
        finished++;
        console.log(`[done ${finished}/${jobs.length}] ${job.lang} ${job.label}  |  elapsed ${fmtDuration(Date.now() - started)}`);
      } catch (err) {
        failures.push({ job, err });
        console.error(`[FAILED] ${job.lang} ${job.label}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_JOBS, jobs.length) }, () => jobWorker()));

  console.log(`\nDone in ${fmtDuration(Date.now() - started)}. ${finished}/${jobs.length} files written.`);
  if (failures.length) {
    console.error(`${failures.length} failed (run the same command again to retry just those):`);
    for (const f of failures) console.error(`  ${f.job.lang} ${f.job.label}`);
    process.exitCode = 1;
  } else {
    console.log("Run: node scripts/check-locales.mjs");
  }
}

(async function main() {
  if (newContent) {
    await translateNewContent();
    return;
  }
  console.log(`Using provider=openrouter, model=${MODEL}`);
  console.log(`Locales (${selectedLocales.length}): ${selectedLocales.join(", ")}\n`);

  for (const lang of selectedLocales) {
    const meta = TARGET_LOCALES[lang];
    console.log(`=== [${lang.toUpperCase()}] ${meta.name} (${meta.bcp47}) ===`);

    for (const dir of MESSAGE_DIRS) {
      await translateJsonFile(`${dir}/en.json`, `${dir}/${lang}.json`, lang, meta, "messages");
    }
    await translateJsonFile("public/test/i18n/en.json", `public/test/i18n/${lang}.json`, lang, meta, "quiz");
    await translateJsonFile("content/tests/quick-iq/i18n/en.json", `content/tests/quick-iq/i18n/${lang}.json`, lang, meta, "test");
    await translateJsonFile("content/tests/spatial-thinking/i18n/en.json", `content/tests/spatial-thinking/i18n/${lang}.json`, lang, meta, "test");
    await translateCourseFile("content/courses/sharp-mind/content-en.js", `content/courses/sharp-mind/content-${lang}.js`, lang, meta, true);
    await translateCourseFile("content/courses/beyond-iq/portrait-en.js", `content/courses/beyond-iq/portrait-${lang}.js`, lang, meta, false);
    for (const slug of ["verbal-intelligence", "visual-memory", "focus-concentration", "emotional-intelligence"]) {
      await translateJsonFile(`content/tests/${slug}/i18n/en.json`, `content/tests/${slug}/i18n/${lang}.json`, lang, meta, "member-test");
    }
    await translateCourseFile(
      "content/courses/independent-mind/independent-en.js",
      `content/courses/independent-mind/independent-${lang}.js`,
      lang,
      meta,
      false,
      shouldSkipIndependent,
      "Note: Keep answer positions and step types. Translate the situations, questions and explanations. Keep placeholder tokens such as {n}, {o} and {name}.",
    );
    for (const slug of ["decision-style", "planning-strategy"]) {
      await translateJsonFile(`content/tests/${slug}/i18n/en.json`, `content/tests/${slug}/i18n/${lang}.json`, lang, meta, "style-test");
    }
    await translateCourseFile(JUSTICE_EN, justiceOut(lang), lang, meta, false, shouldSkipJustice, JUSTICE_NOTE);
    await translateMissingJson("messages/library/en.json", `messages/library/${lang}.json`, lang, meta);
  }

  console.log("\nDone! Run: node scripts/check-locales.mjs");
})();
