import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const HEADER = `<header class="hd"><div class="hdi"><div class="logo">\${LOGO}<span>IQ<b>Brisk</b></span></div></div></header>`;
const HEADER_NEXT = `<header class="hd"><div class="hdi">\${BACK}<a class="logo" href="/tests">\${LOGO}<span>IQ<b>Brisk</b></span></a></div></header>`;
const PART = `const header = i => \`<header class="hd"><div class="hdi"><span class="cnt">`;
const PART_NEXT = `const header = i => \`<header class="hd"><div class="hdi">\${BACK}<span class="cnt">`;
const AGAIN = `<button class="btn ghost" id="again" style="margin-top:6px">\${U.again}</button>`;
const AGAIN_NEXT = `<div class="actions"><button class="btn ghost" id="again">\${U.again}</button><a class="btn" href="/tests">\${U.backTests}</a></div>`;
const ACTIVITY = `try{fetch('/api/activity',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'test',ref:location.pathname.split('/')[2],score:null})}).catch(function(){})}catch(e){}`;
const ACTIVITY_PCT = `try{fetch('/api/activity',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'test',ref:location.pathname.split('/')[2],score:null,pct:idx})}).catch(function(){})}catch(e){}`;

const moves = [
  ["blind spots test/index.html", "content/tests/blind-spots/index.html"],
  ["mastermind-test/index.html", "content/tests/mastermind/index.html"],
  ["leadership-style-test/leadership-style-test.html", "content/tests/leadership-style/index.html"],
  ["negotiation-style-test/negotiation-style-test.html", "content/tests/negotiation-style/index.html"],
];

for (const [from, to] of moves) {
  const src = path.join(root, from);
  const dest = path.join(root, to);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!fs.existsSync(dest)) {
    if (!fs.existsSync(src)) throw new Error(`missing ${from}`);
    fs.copyFileSync(src, dest);
    console.log("copied", from, "->", to);
  } else {
    console.log("already present", to);
  }
}

const tests = [
  "content/tests/blind-spots/index.html",
  "content/tests/mastermind/index.html",
  "content/tests/leadership-style/index.html",
  "content/tests/negotiation-style/index.html",
];

for (const rel of tests) {
  const file = path.join(root, rel);
  let html = fs.readFileSync(file, "utf8");
  if (html.includes("function loadContent()")) {
    console.log("already split", rel);
  } else {
    if (!html.includes(".back{")) {
      html = html.replace(
        ".logo{display:flex;gap:8px;align-items:center;font-weight:800;font-size:19px;letter-spacing:-.02em}",
        ".logo{display:flex;gap:8px;align-items:center;font-weight:800;font-size:19px;letter-spacing:-.02em;text-decoration:none;color:inherit}\n.back{display:inline-flex;align-items:center;gap:2px;min-height:44px;padding:0 12px 0 8px;border-radius:14px;background:var(--soft);color:inherit;text-decoration:none;font-weight:800;font-size:15px;flex:none;line-height:1}\n.back svg{flex:none}\na.btn{display:grid;place-items:center;text-decoration:none;color:#fff}\n.actions{display:flex;flex-direction:column;gap:10px;margin-top:10px}\n.box{margin-top:28px;padding:20px;border:1.5px solid var(--line);border-radius:20px;text-align:center}",
      );
    }

    const { json, from, to } = extractAssigned(html, "D");
    const data = JSON.parse(json);
    data.ui.backAria = "Back to tests";
    data.ui.navLabel = "Tests";
    data.ui.backTests = "Back to tests";
    const dir = path.join(path.dirname(file), "i18n");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "en.json"), JSON.stringify(data, null, 2) + "\n", "utf8");

    const scriptAt = html.lastIndexOf("<script>", from);
    if (scriptAt < 0) throw new Error(`no script tag before content in ${rel}`);
    const scriptEnd = html.indexOf(">", scriptAt) + 1;
    html = html.slice(0, scriptEnd) + "\n" + LOADER + "\n" + html.slice(scriptEnd);
    const shift = LOADER.length + 2;
    html = html.slice(0, from + shift) + "loadContent().then(function(D){" + html.slice(to + shift);
    const closeAt = html.lastIndexOf("</script>");
    html = html.slice(0, closeAt) + "}).catch(showLoadError);\n" + html.slice(closeAt);

    const logoAt = html.indexOf("const LOGO = ");
    const logoEnd = html.indexOf("\n", logoAt);
    const BACK = `const BACK = \`<a class="back" href="/tests" aria-label="\${U.backAria}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg><span>\${U.navLabel}</span></a>\`;`;
    html = html.slice(0, logoEnd) + "\n" + BACK + html.slice(logoEnd);

    if (!html.includes(HEADER)) throw new Error(`intro header missing in ${rel}`);
    html = html.replaceAll(HEADER, HEADER_NEXT);
    if (!html.includes(PART)) throw new Error(`part header missing in ${rel}`);
    html = html.replace(PART, PART_NEXT);
    if (!html.includes(AGAIN)) throw new Error(`again button missing in ${rel}`);
    html = html.replace(AGAIN, AGAIN_NEXT);
    fs.writeFileSync(file, html, "utf8");
    console.log("split", rel, "minutes", data.minutes);
  }

  html = fs.readFileSync(file, "utf8");
  if (!html.includes("/api/activity")) {
    if (rel.includes("/mastermind/")) {
      const marker = "const idx = Math.round(avg(TR.map(k => s[k])) * 100)";
      if (!html.includes(marker)) throw new Error(`mastermind idx missing in ${rel}`);
      html = html.replace(marker, `${ACTIVITY_PCT}\n  ${marker}`);
    } else {
      if (!html.includes("function result(){")) throw new Error(`result() missing in ${rel}`);
      html = html.replace("function result(){", `function result(){\n  ${ACTIVITY}`);
    }
    fs.writeFileSync(file, html, "utf8");
    console.log("activity", rel);
  }
}
