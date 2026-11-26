import fs from "fs";

const file = new URL("../public/test/index.html", import.meta.url);
let html = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

function once(from, to, label) {
  const n = html.split(from).length - 1;
  if (n !== 1) throw new Error(label + " count " + n);
  html = html.replace(from, to);
}

const lines = html.split("\n");
let inserted = false;
const kept = [];
for (const line of lines) {
  if (/^const (LOADER_Q|UI2|CT|OFFER_TXT|CATS) =/.test(line)) {
    if (!inserted) {
      kept.push("let LOADER_Q,UI2,CT,OFFER_TXT,CATS,CHROME,PACK;");
      kept.push("let QUIZ_LOCALE='en';");
      inserted = true;
    }
    continue;
  }
  kept.push(line);
}
if (!inserted) throw new Error("string consts not found");
html = kept.join("\n");

const helpers = `
function normLang(v){if(!v)return null;const b=String(v).trim().toLowerCase().split(/[-_]/)[0];return ['en','de','fr','es','it','ja'].includes(b)?b:null}
function cookieLocale(){const m=document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/);try{return m?normLang(decodeURIComponent(m[1])):null}catch(e){return null}}
function pickLocale(){const list=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];return normLang(QS_.get('lang'))||cookieLocale()||list.map(normLang).find(Boolean)||'en'}
function fill(s,m){return String(s==null?'':s).replace(/\\{(\\w+)\\}/g,function(_,k){return m[k]==null?'':m[k]})}
function overlay(base,extra){if(extra==null||typeof extra!=='object')return base;if(Array.isArray(extra))return extra;const out=Array.isArray(base)?base.slice():Object.assign({},base);Object.keys(extra).forEach(function(k){const e=extra[k],b=base&&base[k];out[k]=(e&&typeof e==='object'&&!Array.isArray(e)&&b&&typeof b==='object'&&!Array.isArray(b))?overlay(b,e):e});return out}
function applyPack(pack){LOADER_Q=pack.loaderQ;UI2=pack.ui2;CT=pack.ct;OFFER_TXT=pack.offer;CATS=pack.cats;CHROME=pack.chrome;PACK=pack;document.documentElement.lang=QUIZ_LOCALE;const backBtn=document.getElementById('back');if(backBtn)backBtn.setAttribute('aria-label',CHROME.back);const skipBtn=document.getElementById('skiptest');if(skipBtn)skipBtn.textContent=CHROME.skip;S.forEach(function(s){const t=pack.screens&&pack.screens[s.id];if(!t)return;if(t.title)s.title=t.title;if(t.sub)s.sub=t.sub;if(t.text)s.text=t.text;if(t.btn)s.btn=t.btn;if(t.opts)s.opts=t.opts.slice();if(t.word&&s.v)s.v=Object.assign({},s.v,{word:t.word})})}
function applyQuestions(data){const qs=PACK&&PACK.questions||{};data.questions.forEach(function(q){const t=qs[q.id];if(!t)return;if(t.title)q.title=t.title;if(t.sub)q.sub=t.sub;if(t.options)q.options.forEach(function(o){if(t.options[o.id])o.label=t.options[o.id]})})}
async function loadPack(){QUIZ_LOCALE=pickLocale();const en=await fetch('i18n/en.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()});if(QUIZ_LOCALE==='en'){applyPack(en);return}try{const loc=await fetch('i18n/'+QUIZ_LOCALE+'.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()});applyPack(overlay(en,loc))}catch(e){QUIZ_LOCALE='en';applyPack(en)}}
`;

once("(async function boot(){", helpers + "(async function boot(){", "boot");

once(
  "fbclid();\n  const u={source:QS_.get('utm_source'),medium:QS_.get('utm_medium'),campaign:QS_.get('utm_campaign')};\n  if(u.source||u.medium||u.campaign){st.utm=Object.fromEntries(Object.entries(u).filter(([,v])=>v));save()}\n  try{const data=await fetch('questions.json'",
  "fbclid();\n  const u={source:QS_.get('utm_source'),medium:QS_.get('utm_medium'),campaign:QS_.get('utm_campaign')};\n  if(u.source||u.medium||u.campaign){st.utm=Object.fromEntries(Object.entries(u).filter(([,v])=>v));save()}\n  try{await loadPack()}catch(e){app.innerHTML='<div class=\"errbox\" role=\"alert\"><p>Something went wrong. Please try again.</p><button class=\"btn\" onclick=\"location.reload()\">Try again</button></div>';return}\n  try{const data=await fetch('questions.json'",
  "loadPack",
);

once(
  "const byId={};data.questions.forEach(q=>byId[q.id]=q);",
  "applyQuestions(data);const byId={};data.questions.forEach(q=>byId[q.id]=q);",
  "applyQuestions",
);

once(
  "Question ${n} of ${QUIZ.length}",
  "${fill(CHROME.qCounter,{n:n,total:QUIZ.length})}",
  "counter",
);
once("Pick your answer:", "${CHROME.pick}", "pick");
once(
  "<h1>You're <em>halfway</em> there!</h1><p class=\"sub\">You've answered ${nb} of ${QUIZ.length} questions. The next ${na} focus on logic, numbers and shapes.</p>\n  <div class=\"box\"><ul class=\"list\"><li>Answer instinctively. Your first thought is often right</li><li>There's no time limit, but speed counts toward your score</li><li>Your full report is ready right after the test</li></ul></div>\n  <button class=\"btn\" data-next>Continue</button>",
  "<h1>${PACK.half.title}</h1><p class=\"sub\">${fill(PACK.half.sub,{nb:nb,total:QUIZ.length,na:na})}</p>\n  <div class=\"box\"><ul class=\"list\">${PACK.half.tips.map(function(t){return '<li>'+t+'</li>'}).join('')}</ul></div>\n  <button class=\"btn\" data-next>${PACK.half.btn}</button>",
  "half",
);
once(
  ">Continue</button></div>`}",
  ">${UI2.cont}</button></div>`}",
  "multi-continue",
);
once(
  "<h1>Enter your email to get your <em>IQ results</em></h1><p class=\"sub\">We'll send your report and personal plan there</p>",
  "<h1>${PACK.email.title}</h1><p class=\"sub\">${PACK.email.sub}</p>",
  "email-title",
);
once(
  "placeholder=\"your@email.com\"",
  "placeholder=\"${CT.emailPh}\"",
  "email-ph",
);
once(
  "<p class=\"small\">We respect your privacy and never share your email. See our <a href=\"${LEGAL.privacy}\" target=\"_blank\" rel=\"noopener\" style=\"color:var(--p)\">Privacy Policy</a>.</p><button class=\"btn\" type=\"button\" id=\"go\">See my results</button>",
  "<p class=\"small\">${fill(PACK.email.privacy,{privacy:LEGAL.privacy})}</p><button class=\"btn\" type=\"button\" id=\"go\">${PACK.email.btn}</button>",
  "email-privacy",
);
once(
  "<h1>Analysing your <em>answers</em></h1><p class=\"sub\">Comparing your results with thousands of test takers</p>\n  <div class=\"ld\">${['Checking answers','Calculating your IQ score','Building your training plan'].map((t,i)=>`<div><div class=\"ldl\"><span>${t}</span><span id=\"lp${i}\">0%</span></div><div class=\"ldb\"><i id=\"lb${i}\"></i></div></div>`).join('')}</div>\n  <div class=\"box\"><ul class=\"list\"><li>Your IQ score with a detailed breakdown</li><li>Strengths across 4 cognitive areas</li><li>A personal plan to train every day</li></ul></div>",
  "<h1>${PACK.loader.title}</h1><p class=\"sub\">${PACK.loader.sub}</p>\n  <div class=\"ld\">${PACK.loader.steps.map((t,i)=>`<div><div class=\"ldl\"><span>${t}</span><span id=\"lp${i}\">0%</span></div><div class=\"ldb\"><i id=\"lb${i}\"></i></div></div>`).join('')}</div>\n  <div class=\"box\"><ul class=\"list\">${PACK.loader.tips.map(t=>`<li>${t}</li>`).join('')}</ul></div>",
  "loader",
);
once("er.textContent='Please enter a valid email'", "er.textContent=CT.badEmail", "bad-email");
once("btn.textContent='See my results'", "btn.textContent=PACK.email.btn", "see-results");
once("message='Your card was declined.'", "message=CHROME.cardDeclined", "declined");
once(">Continue without payment</button>", ">${CHROME.continueNoPay}</button>", "no-pay");
once('aria-label="Email"', 'aria-label="${CHROME.email}"', "email-aria");
once('aria-label="Card form"', 'aria-label="${CHROME.cardForm}"', "card-aria");
once("</svg> Pay</button>", "</svg> ${T.payWord}</button>", "apple-pay");
once("</svg> Pay</span>", "</svg> ${T.payWord}</span>", "google-pay");
once(
  "const body={attemptId:id,email,consent:true}",
  "const body={attemptId:id,email,consent:true,locale:QUIZ_LOCALE}",
  "checkout",
);
once(
  "consent:true,devBypass",
  "consent:true,locale:QUIZ_LOCALE,devBypass",
  "dev-checkout",
);

fs.writeFileSync(file, html);
console.log("patched", html.length);
