import fs from "fs";

const dir = new URL("../public/test/i18n/", import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, dir), "utf8"));
const questions = JSON.parse(fs.readFileSync(new URL("../public/test/questions.json", import.meta.url), "utf8"));

const offer = read("_OFFER_TXT.json");
offer.payWord = "Pay";

const qOut = {};
for (const item of questions.questions) {
  const entry = { title: item.title, sub: item.sub };
  if (["q10", "q23", "q33"].includes(item.id)) {
    entry.options = {};
    for (const o of item.options) entry.options[o.id] = o.label;
  }
  qOut[item.id] = entry;
}

const en = {
  intl: "en-US",
  chrome: {
    back: "Back",
    skip: "Skip to email",
    qCounter: "Question {n} of {total}",
    pick: "Pick your answer:",
    cardDeclined: "Your card was declined.",
    continueNoPay: "Continue without payment",
    email: "Email",
    cardForm: "Card form",
  },
  half: {
    title: "You're <em>halfway</em> there!",
    sub: "You've answered {nb} of {total} questions. The next {na} focus on logic, numbers and shapes.",
    tips: [
      "Answer instinctively. Your first thought is often right",
      "There's no time limit, but speed counts toward your score",
      "Your full report is ready right after the test",
    ],
    btn: "Continue",
  },
  email: {
    title: "Enter your email to get your <em>IQ results</em>",
    sub: "We'll send your report and personal plan there",
    privacy: "We respect your privacy and never share your email. See our <a href=\"{privacy}\" target=\"_blank\" rel=\"noopener\" style=\"color:var(--p)\">Privacy Policy</a>.",
    btn: "See my results",
  },
  loader: {
    title: "Analysing your <em>answers</em>",
    sub: "Comparing your results with thousands of test takers",
    steps: ["Checking answers", "Calculating your IQ score", "Building your training plan"],
    tips: [
      "Your IQ score with a detailed breakdown",
      "Strengths across 4 cognitive areas",
      "A personal plan to train every day",
    ],
  },
  screens: {
    mword: { title: "Remember this <em>word</em>", sub: "You'll need it later", word: "STATION" },
    mnum1: { title: "Remember the <em>numbers</em>", sub: "You'll be asked about them on the next screen" },
    lk1: { title: "I have a good memory for symbols and their order" },
    mnum2: { title: "Remember the <em>numbers</em>", sub: "You'll be asked about them on the next screen" },
    lk2: { title: "I easily match and identify shapes" },
    mshp: { title: "Remember the <em>shapes</em> and their order", sub: "You'll be asked about them on the next screen" },
    form: {
      title: "Your thinking pattern is <em>taking shape</em>",
      text: "Each answer refines your cognitive portrait: how you think, remember and handle pressure. Just a few more and your analysis will be ready.",
    },
    mnum3: { title: "Remember the <em>numbers</em>", sub: "You'll be asked about them on the next screen" },
    almost: { title: "Almost <em>there!</em>", text: "{pc}% complete. A few more answers and your full IQ profile is ready." },
    lk3: { title: "You don't need to be a natural genius. Steady practice is what really develops your mind" },
    lk4: { title: "I often compare my performance with people around me" },
    edu: {
      title: "What's your <em>education</em> level?",
      sub: "We use it to compare you with people like you",
      opts: ["Some secondary education", "High school graduate", "College or vocational school", "Bachelor's degree", "Master's degree or PhD"],
    },
    confirm: {
      title: "Confirm your <em>answers?</em>",
      text: "After this point, your answers can't be changed.",
      btn: "Confirm and continue",
    },
  },
  questions: qOut,
  loaderQ: read("_LOADER_Q.json"),
  ui2: read("_UI2.json"),
  ct: read("_CT.json"),
  offer,
  cats: read("_CATS.json"),
};

const map = {
  ...JSON.parse(fs.readFileSync(new URL("./_tr-a.json", import.meta.url), "utf8")),
  ...JSON.parse(fs.readFileSync(new URL("./_tr-b.json", import.meta.url), "utf8")),
};
const intl = { de: "de-DE", fr: "fr-FR", es: "es-ES", it: "it-IT" };

function placeholders(s) {
  return [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
}
function tags(s) {
  return (String(s).match(/<\/?(?:em|b|a|span)\b/g) || []).length;
}

function translate(pack, lang) {
  function walk(v) {
    if (typeof v === "string") return Object.prototype.hasOwnProperty.call(map, v) ? map[v][lang] : v;
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v)) out[k] = walk(v[k]);
      return out;
    }
    return v;
  }
  const out = walk(pack);
  out.intl = intl[lang];
  out.offer.locale = intl[lang];
  return out;
}

const seen = [];
(function walk(v) {
  if (typeof v === "string") {
    if (!seen.includes(v)) seen.push(v);
  } else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === "object") Object.values(v).forEach(walk);
})(en);

const keep = new Set([
  "en-US", "your@email.com", "Apple Pay", "Google Pay", "Da Vinci", "Marie Curie", "Einstein", "Tesla",
  "IQ 132", "IQ 160", "book", "cal", "tag", "MM / YY", "CVC", "Brain Boost Pack", "Memory Mastery",
  "<b>Emily Carter</b>", "<b>James Wilson</b>", "<b>Sophie Bennett</b>",
]);
const missing = [];
for (const s of seen) {
  if (keep.has(s) || map[s]) continue;
  missing.push(s);
}
if (missing.length) {
  console.error("UNTRANSLATED\n" + missing.join("\n"));
  process.exit(1);
}
for (const [enText, row] of Object.entries(map)) {
  if (!seen.includes(enText)) console.warn("UNUSED KEY", enText.slice(0, 80));
  for (const lang of ["de", "fr", "es", "it"]) {
    if (placeholders(enText) !== placeholders(row[lang])) {
      console.error("PLACEHOLDER", lang, enText.slice(0, 60));
      process.exit(1);
    }
    if (tags(enText) !== tags(row[lang])) {
      console.error("TAGS", lang, enText.slice(0, 80));
      process.exit(1);
    }
  }
}

fs.writeFileSync(new URL("en.json", dir), JSON.stringify(en, null, 2) + "\n");
for (const lang of ["de", "fr", "es", "it"]) {
  const pack = translate(structuredClone(en), lang);
  const shown = pack.screens.mword.word.toLocaleLowerCase(pack.intl);
  const option = pack.questions.q33.options.d.toLocaleLowerCase(pack.intl);
  if (shown !== option) {
    console.error("MEMORY WORD", lang, shown, option);
    process.exit(1);
  }
  if (pack.questions.q10.options.f === "Submarine") {
    console.error("ODD ONE OUT", lang);
    process.exit(1);
  }
  fs.writeFileSync(new URL(lang + ".json", dir), JSON.stringify(pack, null, 2) + "\n");
}
console.log("wrote locales", seen.length, "strings");
