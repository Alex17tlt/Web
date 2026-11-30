// scripts/translate-locales.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const TARGET_LOCALES = {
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
const onlyArg = args.find((a) => a.startsWith("--locales="));
const selectedLocales = onlyArg
  ? onlyArg.slice("--locales=".length).split(",").map((s) => s.trim()).filter(Boolean)
  : Object.keys(TARGET_LOCALES);

for (const loc of selectedLocales) {
  if (!TARGET_LOCALES[loc]) throw new Error(`Unknown target locale: ${loc}`);
}

const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
if (!OPENROUTER_KEY) {
  console.error("Error: Set OPENROUTER_API_KEY in your environment first.");
  process.exit(1);
}
const MODEL = process.env.MODEL || "google/gemini-3.1-flash-lite";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "IQBrisk locale translation",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      if (useJsonMode && res.status === 400 && /response_format|json_object/i.test(text)) {
        console.warn("  [json mode unsupported, retrying without response_format]");
        return callJsonLLM(systemPrompt, userPayload, attempt, false);
      }
      throw new Error(`OpenRouter HTTP ${res.status}: ${text}`);
    }
    const data = await res.json();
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
  const CONCURRENCY = 3;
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
      const res = await callJsonLLM(systemPrompt, payload);
      const outItems = res?.items || {};

      const failed = [];
      chunk.forEach((entry, i) => {
        const candidate = outItems[String(i)];
        const err = validatePair(entry.text, candidate);
        if (err) failed.push({ i, entry, err, candidate });
        else resultByPath[entry.path] = fixEdgeWhitespace(entry.text, candidate);
      });

      if (failed.length > 0) {
        const repairPrompt =
          systemPrompt +
          "\nCRITICAL FIX: Your previous attempt had placeholder or HTML tag mismatches. Match every {placeholder}, ${var}, and HTML tag (<...>) from the English string character-for-character!";
        const repairPayload = {
          items: Object.fromEntries(failed.map((f) => [String(f.i), f.entry.text])),
        };
        const repaired = (await callJsonLLM(repairPrompt, repairPayload))?.items || {};
        for (const f of failed) {
          const cand2 = repaired[String(f.i)];
          const err2 = validatePair(f.entry.text, cand2);
          if (err2) {
            throw new Error(
              `Validation failed after retry on [${langCode}] ${f.entry.path}: ${err2}\n  EN: ${f.entry.text}\n  OUT: ${cand2}`,
            );
          }
          resultByPath[f.entry.path] = fixEdgeWhitespace(f.entry.text, cand2);
        }
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, () => worker()));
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
  const skipFn = mode === "quiz" ? shouldSkipQuiz : shouldSkipGeneric;
  const entries = collectStrings(src, skipFn);
  const note =
    mode === "quiz"
      ? `Note: In questions.q10.options, a..e are space objects and f ("Submarine") is the odd one out. In questions.q23, overtaking 3rd place puts you in 3rd place (option c). In questions.q33.options, keep all 6 options as distinct single concrete nouns, with option d translating "Station".`
      : "";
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

async function translateCourseFile(relEn, relOut, langCode, meta, isSharpMind = false) {
  const outPath = path.join(root, relOut);
  if (!force && fs.existsSync(outPath)) {
    console.log(`  [skip] ${relOut}`);
    return;
  }
  const code = fs.readFileSync(path.join(root, relEn), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  const src = sandbox.window.COURSE;

  const entries = collectStrings(src, shouldSkipCourse);
  const note = isSharpMind
    ? `Note: In ui.colors, "name" is ALL-CAPS colour word displayed in the Stroop test and "btn" is Title-Case button label. In wordpick exercises (words & decoys), keep all 10 words and 10 decoys as distinct concrete everyday nouns. For Latin alphabet sequences A,C,E,G and Z,X,V,T, clarify "in the Latin alphabet" in why/intro if ${meta.name} uses a non-Latin script.`
    : `Note: Keep Big Five scales.*.short labels very short (max 8-10 chars) so they fit around the radar SVG.`;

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

(async function main() {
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
  }

  console.log("\nDone! Run: node scripts/check-locales.mjs");
})();
