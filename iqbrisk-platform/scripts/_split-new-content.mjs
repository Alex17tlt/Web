import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const moves = [
  ["verbal-intelligence-test", "content/tests/verbal-intelligence"],
  ["visual-memory-test", "content/tests/visual-memory"],
  ["focus-concentration-test", "content/tests/focus-concentration"],
  ["emotional-intelligence-test", "content/tests/emotional-intelligence"],
  ["independent-mind-course", "content/courses/independent-mind"],
];

for (const [from, to] of moves) {
  const src = path.join(root, from);
  const dest = path.join(root, to);
  if (!fs.existsSync(src)) {
    if (fs.existsSync(dest)) {
      console.log("already moved", to);
      continue;
    }
    throw new Error(`missing ${from}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(src, dest);
  console.log("moved", from, "->", to);
}

const LOADER = `const LOCALES=['en','es','pt','fr','de','pl','tr','hu','ro','da','no','sv','hr','it','bg','el','lv','lt','sk','fi','cs','et','ja'];
function normLang(v){if(!v)return null;let b=String(v).trim().toLowerCase().split(/[-_]/)[0];if(b==='nb'||b==='nn')b='no';return LOCALES.includes(b)?b:null}
function cookieLocale(){const m=document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/);try{return m?normLang(decodeURIComponent(m[1])):null}catch(e){return null}}
function pickLocale(){const q=new URLSearchParams(location.search);const list=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];return normLang(q.get('lang'))||cookieLocale()||list.map(normLang).find(Boolean)||'en'}
function overlay(base,extra){if(extra==null||typeof extra!=='object')return base;if(Array.isArray(extra))return extra;const out=Array.isArray(base)?base.slice():Object.assign({},base);Object.keys(extra).forEach(function(k){const e=extra[k],b=base&&base[k];out[k]=(e&&typeof e==='object'&&!Array.isArray(e)&&b&&typeof b==='object'&&!Array.isArray(b))?overlay(b,e):e});return out}
function loadContent(){const locale=pickLocale();return fetch('i18n/en.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(en){if(locale==='en'){document.documentElement.lang='en';return en}return fetch('i18n/'+locale+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(loc){document.documentElement.lang=locale;return overlay(en,loc)},function(){document.documentElement.lang='en';return en})})}
function showLoadError(){var app=document.getElementById('app');if(app)app.innerHTML='<div class="box" role="alert"><p>Something went wrong. Please try again.</p><button class="btn" onclick="location.reload()">Try again</button></div>'}`;

function extractAssigned(source, varName) {
  const marker = `const ${varName} = `;
  const i = source.indexOf(marker);
  if (i < 0) throw new Error(`no assignment for ${varName}`);
  const start = i + marker.length;
  if (source[start] !== "{") throw new Error(`${varName} is not an object`);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let j = start; j < source.length; j++) {
    const c = source[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        const json = source.slice(start, j + 1);
        let to = j + 1;
        if (source[to] === ";") to++;
        return { json, from: i, to };
      }
    }
  }
  throw new Error(`unbalanced object for ${varName}`);
}

const tests = [
  ["content/tests/verbal-intelligence/index.html", "T"],
  ["content/tests/visual-memory/index.html", "D"],
  ["content/tests/focus-concentration/index.html", "D"],
  ["content/tests/emotional-intelligence/index.html", "D"],
];

for (const [rel, varName] of tests) {
  const file = path.join(root, rel);
  let html = fs.readFileSync(file, "utf8");
  if (html.includes("function loadContent()")) {
    console.log("already split", rel);
    continue;
  }
  const { json, from, to } = extractAssigned(html, varName);
  const data = JSON.parse(json);
  const dir = path.join(path.dirname(file), "i18n");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "en.json"), JSON.stringify(data, null, 2) + "\n", "utf8");
  const scriptAt = html.lastIndexOf("<script>", from);
  if (scriptAt < 0) throw new Error(`no script tag before content in ${rel}`);
  const scriptEnd = html.indexOf(">", scriptAt) + 1;
  html = html.slice(0, scriptEnd) + "\n" + LOADER + "\n" + html.slice(scriptEnd);
  const shift = LOADER.length + 2;
  html = html.slice(0, from + shift) + `loadContent().then(function(${varName}){` + html.slice(to + shift);
  const closeAt = html.lastIndexOf("</script>");
  if (closeAt < 0) throw new Error(`no script end in ${rel}`);
  html = html.slice(0, closeAt) + "}).catch(showLoadError);\n" + html.slice(closeAt);
  fs.writeFileSync(file, html, "utf8");
  const q = Array.isArray(data.q) ? data.q.length : null;
  console.log("split", rel, "minutes", data.minutes, "questions", q, "bytes", json.length);
}
