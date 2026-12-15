/* IQBrisk course engine. Content comes from window.COURSE (content-xx.js). */
(function(){
'use strict';
const C = window.COURSE, U = C.ui;
const app = document.getElementById('app');
const KEY = 'iqbc_' + C.id;
let st; try{ st = JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ st = {}; }
st.done = st.done || {}; st.res = st.res || {}; st.portrait = st.portrait || {};
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(st)); }catch(e){} };

/* ---------- helpers ---------- */
let timers = [];
const T = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
const clearT = () => { timers.forEach(t => clearTimeout(t)); timers = []; };
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o[k] !== undefined ? o[k] : m);
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = n => Math.random() * n | 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const now = () => performance.now();
const TOPIC = {memory:{c:'#6D3DF2',bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'}, logic:{c:'#4B5BF0',bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'}, attention:{c:'#0FA88B',bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'}};
const tc = id => { const t = C.topics.find(x => x.id === id) || {}; return t.c ? {c:t.c, bg:t.bg || t.c} : (TOPIC[id] || TOPIC.memory); };
const resOf = id => (st.res[id] = st.res[id] || {sums:{}, quiz:[0,0]});

const LOGO = `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset=".6" stop-color="#5D49EE"/><stop offset="1" stop-color="#17C3A2"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M18 6l-8 11h6l-2 9 8-11h-6z" fill="#fff"/></svg>`;
const ICON = {
  x:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#17142B" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  chev:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`,
  clock:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6D3DF2" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  book:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6D3DF2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>`,
  bolt:`<svg width="15" height="15" viewBox="0 0 24 24" fill="#6D3DF2"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>`,
  bulb:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>`,
  check:`<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`
};

/* ---------- illustrations ---------- */
const G = `<defs><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/></linearGradient></defs>`;
const ART = {
  brain: () => `<img src="brain.jpg" alt="">`,
  chunk: () => `<svg viewBox="0 0 340 180">${G}
    ${[...'741928305612'].map((d,i)=>`<g transform="translate(${18+i*26},28)"><rect width="22" height="34" rx="6" fill="#fff" stroke="#DCD3FB"/><text x="11" y="23" text-anchor="middle" font-size="17" font-weight="800" fill="#6E6A85">${d}</text></g>`).join('')}
    <path d="M170 74v18" stroke="#B8A8F5" stroke-width="3" stroke-linecap="round"/><path d="M162 86l8 8 8-8" fill="none" stroke="#B8A8F5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${['741','928','305','612'].map((g,i)=>`<g transform="translate(${20+i*78},106)"><rect width="68" height="46" rx="12" fill="url(#ag)"/><text x="34" y="30" text-anchor="middle" font-size="21" font-weight="800" fill="#fff" letter-spacing="1">${g}</text></g>`).join('')}</svg>`,
  chain: () => `<svg viewBox="0 0 340 180">${G}
    <path d="M50 120 C 100 30, 140 30, 170 90 S 250 150, 290 60" fill="none" stroke="#C9BCF8" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
    ${[[50,120,'🎹'],[118,58,'🍌'],[170,90,'🚀'],[232,128,'🌙'],[290,60,'⭐']].map(([x,y,e],i)=>`<g><circle cx="${x}" cy="${y}" r="27" fill="#fff" stroke="url(#ag)" stroke-width="3"/><text x="${x}" y="${y+9}" text-anchor="middle" font-size="25">${e}</text></g>`).join('')}</svg>`,
  loci: () => `<svg viewBox="0 0 340 180">${G}
    <path d="M70 80 L170 22 L270 80" fill="none" stroke="#6D3DF2" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="86" y="78" width="168" height="88" rx="10" fill="#fff" stroke="#DCD3FB" stroke-width="2"/>
    <path d="M142 78v88M198 78v88M86 122h56M198 122h56" stroke="#E8E5F3" stroke-width="2"/>
    <path d="M114 150 Q 130 104 170 140 T 226 100" fill="none" stroke="url(#ag)" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>
    ${[[114,150,1],[170,140,2],[226,100,3],[226,150,4],[114,100,5]].map(([x,y,n])=>`<g transform="translate(${x},${y-16})"><path d="M0 16c-8-9-12-14-12-20a12 12 0 0 1 24 0c0 6-4 11-12 20z" fill="url(#ag)"/><text y="-1" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${n}</text></g>`).join('')}</svg>`,
  curve: () => `<svg viewBox="0 0 340 180">${G}
    <path d="M40 30v120h270" fill="none" stroke="#C9C3E0" stroke-width="2"/>
    <path d="M44 34 C 70 110, 120 130, 300 142" fill="none" stroke="#D3CBEE" stroke-width="3" stroke-dasharray="5 6"/>
    <path d="M44 34 C 56 70, 70 80, 84 86 L84 36 C 104 70, 124 74, 150 78 L150 38 C 180 60, 210 64, 240 66 L240 40 C 262 50, 284 52, 304 54" fill="none" stroke="url(#ag)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
    ${[84,150,240].map(x=>`<circle cx="${x}" cy="38" r="7" fill="#17C3A2" stroke="#fff" stroke-width="3"/>`).join('')}</svg>`,
  pattern: () => `<svg viewBox="0 0 340 180">${G}
    ${[1,2,4,8].map((v,i)=>`<g transform="translate(${30+i*62},0)"><rect x="0" y="${150-v*13}" width="44" height="${v*13}" rx="10" fill="url(#ag)" opacity="${.55+i*.15}"/><text x="22" y="${140-v*13}" text-anchor="middle" font-size="17" font-weight="800" fill="#6D3DF2">${v}</text></g>`).join('')}
    <g transform="translate(278,0)"><rect x="0" y="46" width="44" height="104" rx="10" fill="none" stroke="#B8A8F5" stroke-width="2.5" stroke-dasharray="6 5"/><text x="22" y="108" text-anchor="middle" font-size="28" font-weight="800" fill="#6D3DF2">?</text></g></svg>`,
  matrix: () => `<svg viewBox="0 0 340 180">${G}<g transform="translate(110,16)">${[0,1,2].map(r=>[0,1,2].map(c=>{const x=c*42,y=r*50;if(r==2&&c==2)return `<rect x="${x}" y="${y}" width="38" height="46" rx="8" fill="none" stroke="#B8A8F5" stroke-width="2" stroke-dasharray="4 4"/><text x="${x+19}" y="${y+31}" text-anchor="middle" font-size="20" font-weight="800" fill="#6D3DF2">?</text>`;const sh=[`<circle cx="${x+19}" cy="${y+23}" r="11"`,`<rect x="${x+8}" y="${y+12}" width="22" height="22" rx="3"`,`<path d="M${x+19} ${y+10}l13 24h-26z"`][(r+c)%3];return `<rect x="${x}" y="${y}" width="38" height="46" rx="8" fill="#fff"/>${sh} fill="${c==1?'#fff':c==0?'#6D3DF2':'#17C3A2'}" stroke="${c==2?'#17C3A2':'#6D3DF2'}" stroke-width="3"/>`}).join('')).join('')}</g></svg>`,
  logic: () => `<svg viewBox="0 0 340 180">${G}
    <circle cx="140" cy="92" r="62" fill="#6D3DF2" opacity=".14" stroke="#6D3DF2" stroke-width="3"/><circle cx="140" cy="92" r="30" fill="url(#ag)"/>
    <circle cx="222" cy="92" r="48" fill="#17C3A2" opacity=".12" stroke="#17C3A2" stroke-width="3" stroke-dasharray="7 6"/>
    <text x="140" y="98" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">A</text><text x="104" y="54" font-size="16" font-weight="800" fill="#6D3DF2">B</text><text x="244" y="70" font-size="16" font-weight="800" fill="#0FA88B">C</text></svg>`,
  focus: () => `<svg viewBox="0 0 340 180">${G}
    ${Array.from({length:26},(_,i)=>{const x=24+(i*53)%300,y=22+((i*37)%140);return `<circle cx="${x}" cy="${y}" r="${4+i%3}" fill="#D9D2F2"/>`}).join('')}
    <circle cx="170" cy="90" r="64" fill="#fff" opacity=".85"/><circle cx="170" cy="90" r="62" fill="none" stroke="url(#ag)" stroke-width="4"/><circle cx="170" cy="90" r="40" fill="none" stroke="#C9BCF8" stroke-width="3"/><circle cx="170" cy="90" r="17" fill="url(#ag)"/></svg>`,
  switch: () => `<svg viewBox="0 0 340 180">${G}
    <rect x="34" y="48" width="96" height="84" rx="18" fill="#fff" stroke="#DCD3FB" stroke-width="2"/><rect x="210" y="48" width="96" height="84" rx="18" fill="#fff" stroke="#BFEDE3" stroke-width="2"/>
    <path d="M56 76h52M56 92h40M56 108h48" stroke="#B8A8F5" stroke-width="5" stroke-linecap="round"/><path d="M232 76h52M232 92h30M232 108h46" stroke="#8FE0CF" stroke-width="5" stroke-linecap="round"/>
    <path d="M142 74 h52 m-10 -9 l10 9 -10 9" fill="none" stroke="url(#ag)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M198 108 h-52 m10 -9 l-10 9 10 9" fill="none" stroke="url(#ag)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="170" y="150" text-anchor="middle" font-size="13" font-weight="800" fill="#E5484D">+ ⏱</text></svg>`,
  speed: () => `<svg viewBox="0 0 340 180">${G}
    <path d="M70 140 A 100 100 0 0 1 270 140" fill="none" stroke="#E8E5F3" stroke-width="18" stroke-linecap="round"/>
    <path d="M70 140 A 100 100 0 0 1 238 70" fill="none" stroke="url(#ag)" stroke-width="18" stroke-linecap="round"/>
    <path d="M170 140 L228 82" stroke="#17142B" stroke-width="6" stroke-linecap="round"/><circle cx="170" cy="140" r="12" fill="#17142B"/></svg>`,
  grid: () => `<svg viewBox="0 0 340 180">${G}<g transform="translate(95,12)">${shuffle([...Array(25)].map((_,i)=>i+1)).map((n,i)=>{const x=(i%5)*31,y=(i/5|0)*31;return `<rect x="${x}" y="${y}" width="27" height="27" rx="7" fill="${n<6?'#EFE9FF':'#fff'}" stroke="#DCD3FB"/><text x="${x+13.5}" y="${y+19}" text-anchor="middle" font-size="13" font-weight="800" fill="${n<6?'#B6A6F2':'#17142B'}">${n}</text>`}).join('')}</g></svg>`,
  radar: () => `<svg viewBox="0 0 340 180">${G}<g transform="translate(170,92)">${[70,47,24].map(r=>`<polygon points="${[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*2*Math.PI/5;return (Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1)}).join(' ')}" fill="none" stroke="#DCD3FB" stroke-width="1.5"/>`).join('')}<polygon points="${[62,40,55,30,50].map((r,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;return (Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1)}).join(' ')}" fill="url(#ag)" fill-opacity=".35" stroke="url(#ag)" stroke-width="3" stroke-linejoin="round"/>${[62,40,55,30,50].map((r,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;return `<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="5" fill="#fff" stroke="#6D3DF2" stroke-width="3"/>`}).join('')}</g></svg>`,
  wave: () => `<svg viewBox="0 0 340 180">${G}<path d="M20 100 C 60 30, 90 30, 120 95 S 180 160, 215 90 S 280 40, 320 85" fill="none" stroke="url(#ag)" stroke-width="6" stroke-linecap="round"/><path d="M20 112 C 60 70, 90 70, 120 107 S 180 140, 215 102 S 280 76, 320 97" fill="none" stroke="#D9D0F7" stroke-width="3" stroke-linecap="round"/>${[[70,46,'#F2668B'],[168,140,'#6D3DF2'],[262,54,'#17C3A2']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${c}" stroke-width="4"/>`).join('')}</svg>`,
  balance: () => `<svg viewBox="0 0 340 180">${G}<path d="M170 30v120M120 150h100" stroke="#17142B" stroke-width="5" stroke-linecap="round"/><path d="M80 62 L260 44" stroke="url(#ag)" stroke-width="6" stroke-linecap="round"/><path d="M80 62 l-28 52 h56z" fill="#EFE9FF" stroke="#6D3DF2" stroke-width="3" stroke-linejoin="round"/><path d="M260 44 l-28 52 h56z" fill="#E3F8F3" stroke="#17C3A2" stroke-width="3" stroke-linejoin="round"/><text x="80" y="104" text-anchor="middle" font-size="18" font-weight="800" fill="#6D3DF2">50</text><text x="260" y="86" text-anchor="middle" font-size="18" font-weight="800" fill="#0FA88B">?</text><circle cx="170" cy="53" r="9" fill="#17142B"/></svg>`,
  compass: () => `<svg viewBox="0 0 340 180">${G}<circle cx="170" cy="90" r="70" fill="#fff" stroke="#DCD3FB" stroke-width="3"/><circle cx="170" cy="90" r="52" fill="none" stroke="#EFE9FF" stroke-width="12"/><path d="M170 34 L184 90 L170 146 L156 90Z" fill="url(#ag)"/><path d="M170 90 L184 90 L170 146 L156 90Z" fill="#17142B" opacity=".18"/><circle cx="170" cy="90" r="7" fill="#fff" stroke="#17142B" stroke-width="3"/></svg>`,
  finish: () => `<svg viewBox="0 0 340 180">${G}
    <path d="M60 150 L130 90 L180 120 L280 40" fill="none" stroke="url(#ag)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[60,150],[130,90],[180,120]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#6D3DF2" stroke-width="4"/>`).join('')}
    <path d="M280 40v-26l26 10-26 10" fill="#17C3A2"/><circle cx="280" cy="40" r="10" fill="#17C3A2" stroke="#fff" stroke-width="3"/></svg>`
};

/* ---------- routing ---------- */
function route(){
  clearT(); document.body.style.overflow = ''; document.querySelectorAll('.confetti').forEach(c => c.remove());
  const h = location.hash.replace(/^#\/?/, '').split('/');
  const li = C.lessons.findIndex(l => l.id === h[0]);
  if(li < 0) return home();
  if(h[1] === 'done') return complete(li);
  const si = Math.max(0, Math.min(C.lessons[li].steps.length - 1, parseInt(h[1] || '0', 10) || 0));
  lesson(li, si);
}
const go = h => { if(location.hash === h) route(); else location.hash = h; };

/* ---------- home ---------- */
function home(){
  const L = C.lessons, n = L.filter(l => st.done[l.id]).length;
  const nextI = L.findIndex(l => !st.done[l.id]);
  const mins = L.reduce((a, l) => a + l.min, 0);
  app.innerHTML = `<header class="hd"><div class="hdi"><a class="back" href="/courses" aria-label="${U.backLibrary}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg><span>${U.backLibrary}</span></a><a class="logo" href="/courses">${LOGO}<span>IQ<b>Brisk</b></span></a></div></header>
  <section class="hero"><span class="tag">${U.course}</span><h1>${C.title}</h1><p>${C.sub}</p><img src="brain.jpg" alt="">
    <div class="meta"><span>${ICON.book}${fill(U.nLessons,{n:L.length})}</span><span>${ICON.clock}${fill(U.minutes,{n:mins})}</span><span>${ICON.bolt}${U.level}</span></div>
    <div class="prog"><div class="pb"><i style="width:${n / L.length * 100}%"></i></div><b>${fill(U.progress,{n, t:L.length})}</b></div>
    <a class="btn" href="#/${L[nextI < 0 ? 0 : nextI].id}" style="display:grid;place-items:center;text-decoration:none">${nextI < 0 ? U.reviewCourse : n ? fill(U.continueL,{n:nextI + 1}) : U.startCourse}</a>
  </section>
  ${C.portrait && Object.keys(st.portrait).length ? `<a class="pcard" href="#/${C.lessons[C.lessons.length - 1].id}/${C.lessons[C.lessons.length - 1].steps.findIndex(x => x.t === 'portrait')}"><span class="pci">${(C.portraitIcon ? C.portraitIcon(st.portrait) : radarSVG(st.portrait.big5 || {}, 60, true))}</span><span><b>${U.myPortrait}</b><span class="mn">${fill(U.portraitFilled,{n:portraitCount(), t:C.portrait.sections.length})}</span></span><span class="go">${ICON.chev}</span></a>` : ''}
  <div class="sect">${U.youLearn}</div>
  <div class="chips">${C.topics.map(t => `<span class="chip" style="color:${tc(t.id).c}">${t.name}</span>`).join('')}</div>
  <div class="sect">${U.lessonsH}</div>
  <div class="lessons">${L.map((l, i) => `<a class="lc${i === nextI ? ' next' : ''}" href="#/${l.id}">
    <span class="ic${st.done[l.id] ? ' done' : ''}" style="background:${tc(l.topic).bg}">${i + 1}</span>
    <span class="tx"><span class="tp" style="color:${tc(l.topic).c}">${C.topics.find(t => t.id === l.topic).name}</span><h3>${l.title}</h3><span class="mn">${fill(U.minShort,{n:l.min})}${st.done[l.id] ? ' · ' + U.completed : i === nextI ? ' · ' + U.upNext : ''}</span></span>
    <span class="go">${ICON.chev}</span></a>`).join('')}</div>
  <div class="foot2"><button class="link" id="reset">${U.reset}</button></div>`;
  app.querySelector('#reset').onclick = () => { if(!n && !Object.keys(st.res).length && !Object.keys(st.portrait).length) return; st = {done:{}, res:{}, portrait:{}}; save(); home(); };
  window.scrollTo(0, 0);
}

/* ---------- lesson ---------- */
function lesson(li, si){
  const L = C.lessons[li], s = L.steps[si], last = si === L.steps.length - 1;
  if(si === 0){ const r = resOf(L.id); r.quiz = [0, 0]; r.sums = {}; r.seen = {}; save(); }
  const gate = s.t === 'quiz' || s.t === 'ex';
  app.innerHTML = `<header class="hd"><div class="hdi"><a class="x" href="#/" aria-label="${U.close}">${ICON.x}</a><div class="segs">${L.steps.map((_, i) => `<i class="${i < si ? 'on' : i === si ? 'cur' : ''}"></i>`).join('')}</div><span class="sc">${si + 1}/${L.steps.length}</span></div></header>
  <section class="step" id="step"></section>
  <div class="foot${gate ? ' off' : ''}" id="foot"><div class="in"><button class="btn" id="cont">${last ? U.finish : U.cont}</button></div></div>`;
  const el = app.querySelector('#step'), cont = app.querySelector('#cont');
  const ctx = {
    lesson: L, res: resOf(L.id),
    ready(sum){ app.querySelector('#foot').classList.remove('off'); if(sum){ ctx.res.sums[sum.k] = sum.v; save(); } },
    skip(){ return `<p class="center" style="margin-top:6px"><button class="link" data-skip>${U.skip}</button></p>`; }
  };
  RENDER[s.t](el, s, ctx);
  el.addEventListener('click', e => { if(e.target.closest('[data-skip]')){ clearT(); ctx.ready(); go(next()); } });
  const next = () => last ? `#/${L.id}/done` : `#/${L.id}/${si + 1}`;
  cont.onclick = () => go(next());
  window.scrollTo(0, 0);
}

const kick = (s, ctx) => `<div class="kicker">${s.kicker || C.topics.find(t => t.id === ctx.lesson.topic).name}</div>`;
const RENDER = {
  text(el, s, ctx){
    el.innerHTML = `${s.art ? `<div class="art">${ART[s.art]()}</div>` : ''}${kick(s, ctx)}<h2>${s.h}</h2><div class="body">${s.body}</div>`;
  },
  tip(el, s){
    el.innerHTML = `<div class="tip"><div class="ti">${ICON.bulb}</div><div class="kicker">${s.kicker || U.tryToday}</div><h2>${s.h}</h2>${s.body ? `<div class="body">${s.body}</div>` : ''}${s.list ? `<ul>${s.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}</div>`;
  },
  quiz(el, s, ctx){
    el.innerHTML = `<div class="kicker">${s.kicker || U.quickCheck}</div><p class="q">${s.q}</p><div class="opts">${s.opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div id="why"></div>`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const i = +b.dataset.i, ok = i === s.a;
      el.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; x.classList.add(j === s.a ? 'ok' : j === i ? 'no' : 'dim'); });
      el.querySelector('#why').innerHTML = `<div class="why ${ok ? 'good' : 'bad'}"><b>${ok ? U.right : U.notQuite}</b><p>${s.why}</p></div>`;
      ctx.res.quiz[1]++; if(ok) ctx.res.quiz[0]++; save(); ctx.ready();
    });
  },
  portrait(el){ portraitView(el); },
  sum(el, s, ctx){
    el.innerHTML = `${kick({kicker:U.keyPoints}, ctx)}<h2>${s.h || U.recap}</h2><ul class="sumlist">${s.points.map((p, i) => `<li><span class="n">${i + 1}</span><span>${p}</span></li>`).join('')}</ul>`;
  },
  ex(el, s, ctx){
    el.innerHTML = `<div class="exh"><span class="badge">${U.exercise}</span><span class="small mut">${s.time || ''}</span></div><h2>${s.h}</h2><p class="mut">${s.intro}</p><div id="ex"></div>`;
    EX[s.kind](el.querySelector('#ex'), s, ctx);
  }
};

/* ---------- exercises ---------- */
const startCard = (box, txt, fn) => { box.innerHTML = `<button class="btn" id="go" style="margin-top:8px">${txt || U.start}</button>`; box.querySelector('#go').onclick = fn; };
const timerBar = (box, ms) => { const b = box.querySelector('.tbar i'); if(!b) return; b.style.transition = 'none'; b.style.transform = 'scaleX(1)'; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transition = `transform ${ms}ms linear`; b.style.transform = 'scaleX(0)'; })); };
const resultCard = (inner, again) => `<div class="card" style="margin-top:8px">${inner}</div>${again ? `<p class="center" style="margin-top:10px"><button class="link" id="again">${U.tryAgain}</button></p>` : ''}`;
const compareBars = rows => { const mx = Math.max(...rows.map(r => r.v), 1); return `<div class="cmp">${rows.map(r => `<div class="ln${r.hl ? ' hl' : ''}"><span>${r.l}</span><span class="tr"><i style="width:${Math.max(4, r.v / mx * 100)}%"></i></span><b>${r.t}</b></div>`).join('')}</div>`; };
const randDigits = n => { let s = '' + (1 + rnd(9)); while(s.length < n){ const d = '' + rnd(10); if(d !== s[s.length - 1]) s += d; } return s; };
const numInput = (box, label, onCheck) => {
  box.innerHTML = `<p class="center mut" style="margin:10px 0">${label}</p><input class="field" id="inp" inputmode="numeric" autocomplete="off" pattern="[0-9]*" aria-label="${esc(label)}"><button class="btn" id="chk" style="margin-top:12px">${U.check}</button>`;
  const inp = box.querySelector('#inp'), f = () => onCheck(inp.value.replace(/\D/g, ''));
  inp.focus(); box.querySelector('#chk').onclick = f; inp.onkeydown = e => { if(e.key === 'Enter') f(); };
};

const EX = {
  /* questionnaire: one statement at a time, 5-point scale */
  survey(box, s, ctx){
    const items = s.items, ans = items.map(() => null), L = U.scales[s.scale];
    let i = 0;
    const show = () => {
      const it = items[i];
      box.innerHTML = `<div class="hud"><span>${fill(U.qOf,{n:i + 1, t:items.length})}</span>${i ? `<button class="link" id="bk" style="padding:0">${U.back}</button>` : ''}</div><div class="pbar"><i style="width:${i / items.length * 100}%"></i></div>${s.stem ? `<p class="mut small" style="margin:14px 0 4px">${s.stem}</p>` : ''}<p class="q svq">${it.t}</p><div class="lik">${L.map((l, k) => `<button class="${ans[i] === k ? 'sel' : ''}" data-k="${k}"><i>${k + 1}</i><span>${l}</span></button>`).join('')}</div>`;
      const bk = box.querySelector('#bk'); if(bk) bk.onclick = () => { clearT(); i--; show(); };
      box.querySelectorAll('.lik button').forEach(b => b.onclick = () => {
        ans[i] = +b.dataset.k; box.querySelectorAll('.lik button').forEach(x => x.classList.toggle('sel', x === b));
        clearT(); T(() => { i++; i < items.length ? show() : end(); }, 230);
      });
    };
    const end = () => {
      const sc = {};
      Object.keys(s.scales).forEach(k => { const v = items.map((it, j) => it.k === k ? (it.r ? 4 - ans[j] : ans[j]) : null).filter(x => x !== null); sc[k] = Math.round(v.reduce((a, b) => a + b, 0) / v.length / 4 * 100); });
      st.portrait[s.save] = sc; save();
      box.innerHTML = resultCard(`<h3 style="margin-bottom:6px">${s.resultH || U.yourProfile}</h3>${scaleBars(sc, s.scales, true)}<p class="small mut" style="margin:12px 0 0">${s.note || U.scaleNote}</p>`, true);
      box.querySelector('#again').onclick = () => { ans.fill(null); i = 0; show(); };
      ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${U.savedToPortrait}</b>`});
    };
    startCard(box, U.start, show); box.insertAdjacentHTML('beforeend', `<p class="center small mut" style="margin:10px 0 0">${fill(U.nStatements,{n:items.length, m:Math.max(1, Math.round(items.length * 7 / 60))})}</p>`);
  },

  /* series of two-option choices (risk, losses, patience) */
  choices(box, s, ctx){
    const items = s.items, pick = items.map(() => null); let i = 0;
    const show = () => {
      const it = items[i];
      box.innerHTML = `<div class="hud"><span>${fill(U.qOf,{n:i + 1, t:items.length})}</span>${i ? `<button class="link" id="bk" style="padding:0">${U.back}</button>` : ''}</div><div class="pbar"><i style="width:${i / items.length * 100}%"></i></div>${it.q ? `<p class="q svq" style="margin-top:14px">${it.q}</p>` : `<p class="q svq" style="margin-top:14px">${U.whichPick}</p>`}<div class="chs"><button data-v="0"><b>A</b><span>${it.a}</span></button><button data-v="1"><b>B</b><span>${it.b}</span></button></div>`;
      const bk = box.querySelector('#bk'); if(bk) bk.onclick = () => { clearT(); i--; show(); };
      box.querySelectorAll('.chs button').forEach(b => b.onclick = () => { pick[i] = +b.dataset.v; b.classList.add('sel'); clearT(); T(() => { i++; i < items.length ? show() : end(); }, 230); });
    };
    const end = () => {
      const sc = {};
      Object.keys(s.scales).forEach(k => { const own = items.map((it, j) => it.k === k ? pick[j] : null).filter(x => x !== null); sc[k] = Math.round(own.reduce((a, b) => a + b, 0) / own.length * 100); });
      st.portrait[s.save] = sc; save();
      box.innerHTML = resultCard(`<h3 style="margin-bottom:6px">${s.resultH || U.yourProfile}</h3>${scaleBars(sc, s.scales, true)}<p class="small mut" style="margin:12px 0 0">${s.note || ''}</p>`, true);
      box.querySelector('#again').onclick = () => { pick.fill(null); i = 0; show(); };
      ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${U.savedToPortrait}</b>`});
    };
    startCard(box, U.start, show);
  },

  /* values card sort: 3 most important, then 2 least important */
  cardsort(box, s, ctx){
    const V = s.values;
    const stage = (phase, top) => {
      const need = phase === 0 ? 3 : 2, sel = new Set(), list = phase === 0 ? V : V.filter(v => !top.includes(v.id));
      box.innerHTML = `<p style="font-weight:800;margin:6px 0 4px">${phase === 0 ? U.pickTop : U.pickLow}</p><p class="small mut" style="margin:0 0 12px" id="cnt">${fill(U.chosenOf,{n:0, t:need})}</p><div class="vals">${list.map(v => `<button data-id="${v.id}"><b>${v.name}</b><span>${v.desc}</span></button>`).join('')}</div><button class="btn" id="nx" style="margin-top:14px" disabled hidden>${phase === 0 ? U.nextStep : U.check}</button>`;
      const nx = box.querySelector('#nx');
      box.querySelectorAll('.vals button').forEach(b => b.onclick = () => {
        const id = b.dataset.id;
        if(sel.has(id)) sel.delete(id); else { if(sel.size >= need) return; sel.add(id); }
        b.classList.toggle('sel', sel.has(id)); b.classList.toggle('low', phase === 1 && sel.has(id));
        box.querySelector('#cnt').textContent = fill(U.chosenOf,{n:sel.size, t:need}); nx.disabled = sel.size !== need; nx.hidden = sel.size !== need;
      });
      nx.onclick = () => { window.scrollTo({top:0, behavior:'smooth'}); phase === 0 ? stage(1, [...sel]) : end(top, [...sel]); };
    };
    const end = (top, low) => {
      st.portrait[s.save] = {top, low}; save();
      box.innerHTML = resultCard(valuesBlock({top, low}, s), true);
      box.querySelector('#again').onclick = () => stage(0);
      ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${top.map(id => V.find(v => v.id === id).name).join(', ')}</b>`});
    };
    startCard(box, U.start, () => stage(0));
  },
  /* adaptive digit span: digits one at a time */
  digitspan(box, s, ctx){
    const begin = () => {
      let len = s.start || 3, fails = 0, best = 0;
      const round = () => {
        const seq = randDigits(len); let i = 0;
        box.innerHTML = `<div class="stage"><div><p class="mut small">${fill(U.digitsN,{n:len})}</p><div id="d"></div></div></div>`;
        const d = box.querySelector('#d');
        const show = () => {
          if(i >= seq.length){ d.innerHTML = ''; return T(ask, 300); }
          d.innerHTML = `<div class="digit">${seq[i]}</div>`; i++;
          T(() => { d.innerHTML = `<div style="width:130px;height:130px"></div>`; T(show, 220); }, 780);
        };
        const ask = () => numInput(box, U.typeDigits, v => {
          const ok = v === seq;
          if(ok){ best = len; fails = 0; len++; }
          else fails++;
          box.innerHTML = `<div class="stage"><div><div class="big" style="color:${ok ? '#0F9C81' : '#C22F3A'}">${ok ? U.right : U.notQuite}</div><p class="mut">${ok ? '' : fill(U.itWas,{x:seq})}</p></div></div>`;
          if(fails >= 2 || len > (s.max || 10)) T(end, 1100); else T(round, 1100);
        });
        T(show, 600);
      };
      const end = () => {
        const v = best || (s.start || 3) - 1;
        box.innerHTML = resultCard(`<p class="mut center" style="margin:0">${U.yourSpan}</p><div class="big center">${v}</div><p class="center" style="margin:8px 0 0">${v >= 7 ? U.spanHigh : v >= 5 ? U.spanMid : U.spanLow}</p>`, true);
        box.querySelector('#again').onclick = begin;
        ctx.ready({k:s.key || 'span', v:fill(U.sumSpan,{n:v})});
      };
      round();
    };
    startCard(box, U.start, begin); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* chunking: same length number, plain then grouped */
  chunk(box, s, ctx){
    const len = s.len || 12, ms = s.ms || 6000, g = s.group || 3, sc = [];
    const score = (a, b) => [...b].reduce((n, c, i) => n + (a[i] === c ? 1 : 0), 0);
    const round = k => {
      const num = randDigits(len), chunked = k === 1;
      const shown = chunked ? num.match(new RegExp(`.{1,${g}}`, 'g')).join(' ') : num;
      box.innerHTML = `<p class="center" style="font-weight:800;margin:6px 0">${chunked ? U.round2chunk : U.round1plain}</p><div class="tbar"><i></i></div><div class="numline center${chunked ? ' chunked' : ''}">${shown}</div>`;
      timerBar(box, ms);
      T(() => numInput(box, fill(U.typeN,{n:len}), v => {
        sc[k] = score(v, num);
        box.innerHTML = `<div class="stage"><div><div class="big">${sc[k]}/${len}</div><p class="mut">${fill(U.itWas,{x:shown})}</p>${k === 0 ? `<button class="btn" id="n2">${U.nextRound}</button>` : ''}</div></div>`;
        if(k === 0) box.querySelector('#n2').onclick = () => round(1); else T(end, 1300);
      }), ms);
    };
    const end = () => {
      box.innerHTML = resultCard(`<h3>${U.yourResult}</h3>${compareBars([{l:U.noChunks, v:sc[0], t:`${sc[0]}/${len}`}, {l:U.withChunks, v:sc[1], t:`${sc[1]}/${len}`, hl:1}])}<p style="margin:0">${sc[1] > sc[0] ? U.chunkBetter : U.chunkSame}</p>`, true);
      box.querySelector('#again').onclick = () => round(0);
      ctx.ready({k:s.key || 'chunk', v:fill(U.sumChunk,{a:sc[0], b:sc[1], n:len})});
    };
    startCard(box, U.start, () => round(0)); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* word list: study, then pick from targets + decoys */
  wordpick(box, s, ctx){
    const sec = s.sec || 30;
    const study = () => {
      box.innerHTML = `<div class="hud"><span>${U.memorise}</span><b id="cd">${sec}</b></div><div class="tbar"><i></i></div><div class="words">${shuffle(s.words).map(w => `<div>${w}</div>`).join('')}</div><button class="btn ghost sm" id="rd" style="margin-top:14px">${U.imReady}</button>`;
      timerBar(box, sec * 1000);
      let left = sec; const cd = box.querySelector('#cd');
      const tick = () => { left--; if(left <= 0) return recall(); cd.textContent = left; T(tick, 1000); };
      T(tick, 1000); box.querySelector('#rd').onclick = () => { clearT(); recall(); };
    };
    const recall = () => {
      clearT();
      const pool = shuffle(s.words.concat(s.decoys)), sel = new Set();
      box.innerHTML = `<p style="font-weight:800;margin:4px 0 12px">${fill(U.pickWords,{n:s.words.length})}</p><div class="pick">${pool.map(w => `<button>${w}</button>`).join('')}</div><p class="center small mut" id="cnt" style="margin:10px 0 0">${fill(U.selected,{n:0})}</p><button class="btn" id="chk" style="margin-top:10px">${U.check}</button>`;
      const btns = [...box.querySelectorAll('.pick button')];
      btns.forEach(b => b.onclick = () => { const w = b.textContent; sel.has(w) ? sel.delete(w) : sel.add(w); b.classList.toggle('sel'); box.querySelector('#cnt').textContent = fill(U.selected,{n:sel.size}); });
      box.querySelector('#chk').onclick = () => {
        let hit = 0, fa = 0;
        btns.forEach(b => { const w = b.textContent, t = s.words.includes(w); b.disabled = true; b.classList.remove('sel'); if(sel.has(w)){ if(t){ hit++; b.classList.add('hit'); } else { fa++; b.classList.add('fa'); } } else if(t) b.classList.add('miss'); });
        const v = Math.max(0, hit - fa);
        ctx.res[s.key] = v; save();
        const base = s.compare !== undefined ? ctx.res[s.compare] : undefined;
        box.querySelector('#chk').remove(); box.querySelector('#cnt').remove();
        box.insertAdjacentHTML('beforeend', resultCard(`<div class="stat">${U.found}<b>${hit}/${s.words.length}</b></div><div class="stat">${U.wrongPicks}<b>${fa}</b></div>${base !== undefined ? `<h3 style="margin-top:12px">${U.beforeAfter}</h3>${compareBars([{l:U.before, v:base, t:`${base}/${s.words.length}`}, {l:U.withStory, v, t:`${v}/${s.words.length}`, hl:1}])}<p style="margin:0">${v > base ? U.storyBetter : U.storySame}</p>` : `<p class="small mut" style="margin:10px 0 0">${U.scoreNote}</p>`}`));
        ctx.ready({k:s.key, v:fill(s.sumLabel || U.sumWords,{n:v, t:s.words.length})});
      };
    };
    startCard(box, U.start, study); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* generic set of multiple-choice items with explanations */
  set(box, s, ctx){ runSet(box, s.items.map(it => ({...it, qHtml: s.style === 'plain' ? `<div class="syl">${it.q}</div>` : s.style === 'syl' ? `<div class="syl">${it.q}<span class="cn">${it.c}</span></div>` : `<div class="seqq">${it.q}</div>`, optHtml: it.opts.map(esc), cls: s.style === 'syl' || s.style === 'plain' ? '' : 'g2'})), s, ctx); },

  /* generated 3x3 matrices */
  matrix(box, s, ctx){
    const items = s.items.map(spec => {
      const P = {s: shuffle([0,1,2]), n: [0,1,2], f: shuffle([0,1,2])};
      const val = (m, k, r, c) => { const p = P[k]; return m === 'row' ? p[r] : m === 'col' ? p[c] : m === 'const' ? p[0] : m === 'latin' ? p[(r + c) % 3] : p[(r + 2 * c) % 3]; };
      const cell = (r, c) => ({s: val(spec.shape, 's', r, c), n: val(spec.count, 'n', r, c), f: val(spec.fill, 'f', r, c)});
      const ans = cell(2, 2), key = o => `${o.s}${o.n}${o.f}`, seen = new Set([key(ans)]), opts = [ans];
      for(const k of ['s','n','f','s','n','f']){
        if(opts.length >= 4) break;
        const o = {...ans}; o[k] = (o[k] + 1 + rnd(2)) % 3;
        if(opts.length >= 3 && seen.has(key(o))){ const k2 = k === 's' ? 'f' : 's'; o[k2] = (o[k2] + 1) % 3; }
        if(!seen.has(key(o))){ seen.add(key(o)); opts.push(o); }
      }
      while(opts.length < 4){ const o = {s: rnd(3), n: rnd(3), f: rnd(3)}; if(!seen.has(key(o))){ seen.add(key(o)); opts.push(o); } }
      const order = shuffle([0,1,2,3]);
      const grid = [0,1,2].map(r => [0,1,2].map(c => r === 2 && c === 2 ? `<div class="q">?</div>` : `<div>${cellSVG(cell(r, c))}</div>`).join('')).join('');
      return {qHtml: `<div class="mx">${grid}</div>`, optHtml: order.map(i => cellSVG(opts[i])), a: order.indexOf(0), why: spec.why, hint: spec.hint, cls: 'mxo'};
    });
    runSet(box, items, s, ctx);
  },

  /* Stroop: name the ink colour */
  stroop(box, s, ctx){
    const COL = U.colors, n = s.n || 10, data = [[], []];
    const block = b => {
      let i = 0, t0 = 0, cur = null;
      const trial = () => {
        if(i >= n) return b === 0 ? between() : end();
        const ink = rnd(COL.length); let word = ink;
        if(b === 1) while(word === ink) word = rnd(COL.length);
        cur = {ink}; i++;
        box.querySelector('.stw').innerHTML = `<span style="color:${COL[ink].hex}">${COL[word].name}</span>`;
        box.querySelector('#bn').textContent = `${i}/${n}`;
        t0 = now();
      };
      box.innerHTML = `<div class="hud"><span>${b === 0 ? U.stroopB1 : U.stroopB2}</span><b id="bn"></b></div><div class="card center"><p class="small mut" style="margin:0">${U.tapInk}</p><div class="stw"></div><div class="row2">${COL.map((c, k) => `<button class="cbtn" data-k="${k}"><i style="background:${c.hex}"></i>${c.btn}</button>`).join('')}</div></div>`;
      box.querySelectorAll('.cbtn').forEach(btn => btn.onclick = () => {
        if(!cur) return;
        const ok = +btn.dataset.k === cur.ink, rt = now() - t0;
        data[b].push({ok, rt}); cur = null;
        const w = box.querySelector('.stw');
        if(!ok){ w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }
        w.innerHTML = ''; T(trial, ok ? 250 : 500);
      });
      T(trial, 500);
    };
    const between = () => { box.innerHTML = `<div class="card center"><h3>${U.stroopMid}</h3><p class="mut" style="margin:6px 0 14px">${U.stroopMidTxt}</p><button class="btn" id="b2">${U.start}</button></div>`; box.querySelector('#b2').onclick = () => block(1); };
    const avg = a => { const ok = a.filter(x => x.ok); return ok.length ? Math.round(ok.reduce((m, x) => m + x.rt, 0) / ok.length) : 0; };
    const end = () => {
      const a = avg(data[0]), b = avg(data[1]), e = data[1].filter(x => !x.ok).length + data[0].filter(x => !x.ok).length;
      box.innerHTML = resultCard(`<h3>${U.yourResult}</h3>${compareBars([{l:U.matching, v:a, t:`${a} ${U.ms}`}, {l:U.conflicting, v:b, t:`${b} ${U.ms}`, hl:1}])}<div class="stat">${U.stroopCost}<b>${b - a > 0 ? '+' : ''}${b - a} ${U.ms}</b></div><div class="stat">${U.mistakes}<b>${e}</b></div>`, true);
      box.querySelector('#again').onclick = () => { data[0] = []; data[1] = []; block(0); };
      ctx.ready({k:s.key || 'stroop', v:fill(U.sumStroop,{n:b - a})});
    };
    startCard(box, U.start, () => block(0)); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* letter cancellation: tap all targets */
  cancel(box, s, ctx){
    const cols = 8, rows = s.rows || 6, total = cols * rows, nt = s.targets || 12, sec = s.sec || 30;
    const play = () => {
      const pos = new Set(shuffle([...Array(total).keys()]).slice(0, nt));
      const cells = [...Array(total)].map((_, i) => pos.has(i) ? s.target : s.distract[rnd(s.distract.length)]);
      let hit = 0, fa = 0, t0 = now(), over = false;
      box.innerHTML = `<div class="hud"><span>${fill(U.findAll,{x:s.target})}</span><b id="cd">${sec}</b></div><div class="tbar"><i></i></div><div class="grid-l">${cells.map((c, i) => `<button data-i="${i}">${c}</button>`).join('')}</div><button class="btn ghost sm" id="dn" style="margin-top:14px">${U.done}</button>`;
      timerBar(box, sec * 1000);
      let left = sec; const cd = box.querySelector('#cd');
      const tick = () => { left--; cd.textContent = Math.max(0, left); if(left <= 0) return finish(); T(tick, 1000); }; T(tick, 1000);
      box.querySelectorAll('.grid-l button').forEach(b => b.onclick = () => {
        if(over || b.classList.contains('hit') || b.classList.contains('fa')) return;
        if(pos.has(+b.dataset.i)){ b.classList.add('hit'); hit++; if(hit === nt) finish(); } else { b.classList.add('fa'); fa++; }
      });
      box.querySelector('#dn').onclick = finish;
      function finish(){
        if(over) return; over = true; clearT();
        const secs = Math.round((now() - t0) / 100) / 10;
        box.querySelectorAll('.grid-l button').forEach(b => { b.disabled = true; if(pos.has(+b.dataset.i) && !b.classList.contains('hit')) b.classList.add('miss'); });
        box.querySelector('#dn').remove();
        box.insertAdjacentHTML('beforeend', resultCard(`<div class="stat">${U.found}<b>${hit}/${nt}</b></div><div class="stat">${U.wrongTaps}<b>${fa}</b></div><div class="stat">${U.time}<b>${secs} ${U.s}</b></div>`, true));
        box.querySelector('#again').onclick = play;
        ctx.ready({k:s.key || 'cancel', v:fill(U.sumCancel,{n:hit, t:nt, s:secs})});
      }
    };
    startCard(box, U.start, play); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* Schulte table 1..25 */
  schulte(box, s, ctx){
    const times = [];
    const play = () => {
      let need = 1, t0 = now(); const nums = shuffle([...Array(25)].map((_, i) => i + 1));
      box.innerHTML = `<div class="hud"><span>${U.find} <b id="nx" style="color:var(--p);font-size:18px">1</b></span><b id="tm">0.0 ${U.s}</b></div><div class="sch">${nums.map(n => `<button>${n}</button>`).join('')}</div>`;
      const tm = box.querySelector('#tm'), nx = box.querySelector('#nx');
      const tick = () => { tm.textContent = ((now() - t0) / 1000).toFixed(1) + ' ' + U.s; T(tick, 100); }; tick();
      box.querySelectorAll('.sch button').forEach(b => b.onclick = () => {
        const v = +b.textContent;
        if(v === need){ b.classList.add('done'); b.disabled = true; need++; nx.textContent = need; if(need > 25) end(); }
        else if(!b.disabled){ b.classList.remove('no'); void b.offsetWidth; b.classList.add('no', 'shake'); T(() => b.classList.remove('no', 'shake'), 350); }
      });
      function end(){
        clearT(); const t = Math.round((now() - t0) / 100) / 10; times.push(t);
        const best = Math.min(...times);
        box.innerHTML = resultCard(`<p class="mut center" style="margin:0">${U.yourTime}</p><div class="big center">${t} ${U.s}</div>${times.length > 1 ? `<div class="stat">${U.attempts}<b>${times.join(' · ')}</b></div><div class="stat">${U.best}<b>${best} ${U.s}</b></div>` : ''}<p class="center" style="margin:8px 0 0">${t < 25 ? U.schFast : t < 45 ? U.schMid : U.schSlow}</p>`, true);
        box.querySelector('#again').onclick = play;
        ctx.ready({k:s.key || 'schulte', v:fill(U.sumSchulte,{n:best})});
      }
    };
    startCard(box, U.start, play); box.insertAdjacentHTML('beforeend', ctx.skip());
  },

  /* same / different codes, timed */
  samediff(box, s, ctx){
    const sec = s.sec || 30, AL = '23456789ABCDEFGHJKLMNPRSTUVXYZ';
    const make = () => { const n = 5 + rnd(2); let a = ''; while(a.length < n) a += AL[rnd(AL.length)]; let b = a, same = Math.random() < .5;
      if(!same){ const i = rnd(n - 1); if(Math.random() < .5 && a[i] !== a[i + 1]) b = a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2); else { let c; do c = AL[rnd(AL.length)]; while(c === a[i]); b = a.slice(0, i) + c + a.slice(i + 1); } }
      return {a, b, same: a === b}; };
    const play = () => {
      let ok = 0, bad = 0, cur, over = false;
      box.innerHTML = `<div class="hud"><span>${U.correct}: <b id="ok">0</b></span><b id="cd">${sec}</b></div><div class="tbar"><i></i></div><div class="pair" id="pr"><div></div><div></div></div><div class="row2"><button class="btn ghost" data-v="1">${U.same}</button><button class="btn ghost" data-v="0">${U.different}</button></div>`;
      timerBar(box, sec * 1000);
      const pr = box.querySelector('#pr'), show = () => { cur = make(); pr.children[0].textContent = cur.a; pr.children[1].textContent = cur.b; };
      show();
      let left = sec; const cd = box.querySelector('#cd');
      const tick = () => { left--; cd.textContent = Math.max(0, left); if(left <= 0) return end(); T(tick, 1000); }; T(tick, 1000);
      box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
        if(over) return;
        const right = (b.dataset.v === '1') === cur.same;
        right ? ok++ : bad++; box.querySelector('#ok').textContent = ok;
        pr.classList.remove('shake', 'flash-ok'); void pr.offsetWidth; pr.classList.add(right ? 'flash-ok' : 'shake');
        show();
      });
      function end(){
        over = true; clearT();
        const acc = ok + bad ? Math.round(ok / (ok + bad) * 100) : 0;
        box.innerHTML = resultCard(`<p class="mut center" style="margin:0">${U.correctIn}</p><div class="big center">${ok}</div><div class="stat">${U.mistakes}<b>${bad}</b></div><div class="stat">${U.accuracy}<b>${acc}%</b></div><p style="margin:8px 0 0">${acc < 85 ? U.sdSlow : U.sdGood}</p>`, true);
        box.querySelector('#again').onclick = play;
        ctx.ready({k:s.key || 'samediff', v:fill(U.sumSD,{n:ok, a:acc})});
      }
    };
    startCard(box, U.start, play); box.insertAdjacentHTML('beforeend', ctx.skip());
  }
};


/* ---------- portrait helpers ---------- */
const band = v => v < 40 ? 'low' : v > 60 ? 'high' : 'mid';
function scaleBars(sc, defs, withText){
  return `<div class="sbars">${Object.keys(defs).filter(k => sc[k] !== undefined).map(k => { const d = defs[k], v = sc[k], b = band(v);
    return `<div class="sb"><div class="sbh"><b>${d.name}</b><span class="bd ${d.inv ? (b === 'high' ? 'warn' : b === 'low' ? 'good' : '') : ''}">${U.bands[b]} · ${v}</span></div><div class="sbt"><i style="width:${Math.max(3, v)}%"></i></div>${d.lo ? `<div class="sbl"><span>${d.lo}</span><span>${d.hi}</span></div>` : ''}${withText && d[b] ? `<p class="small" style="margin:6px 0 0">${d[b]}</p>` : ''}</div>`; }).join('')}</div>`;
}
function radarSVG(sc, size, mini){
  const keys = ['O','C','E','A','S'], R = mini ? size / 2 - 4 : 84, cx = mini ? size / 2 : 190, cy = mini ? size / 2 : 122, W = mini ? size : 380, H = mini ? size : 244;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const defs = findScales('big5') || {};
  const poly = keys.map((k, i) => pt(i, R * Math.max(.06, (sc[k] || 0) / 100)).map(n => n.toFixed(1)).join(',')).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" ${mini ? `width="${size}" height="${size}"` : ''} aria-hidden="true"><defs><linearGradient id="rg${mini ? 'm' : ''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/></linearGradient></defs>
    ${[1, .66, .33].map(f => `<polygon points="${keys.map((_, i) => pt(i, R * f).join(',')).join(' ')}" fill="${f === 1 ? '#FBFAFF' : 'none'}" stroke="#E3DCFA" stroke-width="1.5"/>`).join('')}
    ${keys.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" stroke="#ECE7FB" stroke-width="1.5"/>`).join('')}
    ${Object.keys(sc).length ? `<polygon points="${poly}" fill="url(#rg${mini ? 'm' : ''})" fill-opacity=".32" stroke="url(#rg${mini ? 'm' : ''})" stroke-width="${mini ? 2 : 3}" stroke-linejoin="round"/>` : ''}
    ${mini ? '' : keys.map((k, i) => { const [x, y] = pt(i, R + 20); return `<text x="${x}" y="${y + 4}" text-anchor="${Math.abs(x - cx) < 5 ? 'middle' : x > cx ? 'start' : 'end'}" font-size="12.5" font-weight="800" fill="#6E6A85">${(defs[k] && defs[k].short) || k}${sc[k] !== undefined ? ' ' + sc[k] : ''}</text>`; }).join('')}</svg>`;
}
function findStep(save){ for(const l of C.lessons) for(const s of l.steps) if(s.save === save) return {s, l}; return null; }
function findScales(save){ const f = findStep(save); return f && f.s.scales; }
function portraitCount(){ return C.portrait ? C.portrait.sections.filter(x => st.portrait[x.save]).length : 0; }
function valuesBlock(v, s){
  const V = s.values, by = id => V.find(x => x.id === id);
  const ax = s.axes.map(a => { const sc = id => (v.top.includes(id) ? 2 : 0) - (v.low.includes(id) ? 2 : 0); const d = a.a.reduce((m, id) => m + sc(id), 0) - a.b.reduce((m, id) => m + sc(id), 0); return d > 0 ? a.aTxt : d < 0 ? a.bTxt : a.eq; });
  return `<h3>${U.topValues}</h3><div class="vals res">${v.top.map(id => `<div class="sel"><b>${by(id).name}</b><span>${by(id).desc}</span></div>`).join('')}</div>
    <h3 style="margin-top:14px">${U.lowValues}</h3><p style="margin:6px 0 0;font-weight:700">${v.low.map(id => by(id).name).join(', ')}</p>
    <h3 style="margin-top:14px">${U.valueAxes}</h3><ul class="axl">${ax.map(t => `<li>${t}</li>`).join('')}</ul>`;
}
function portraitView(el){
  const P = C.portrait, D = st.portrait, strengths = [], tips = [];
  const sec = x => {
    const has = D[x.save], f = findStep(x.save), lessonN = f ? C.lessons.indexOf(f.l) + 1 : 0;
    let body = '';
    if(!has) body = `<p class="mut" style="margin:0">${fill(P.empty,{n:lessonN})} <a href="#/${f ? f.l.id : ''}">${U.openLesson}</a></p>`;
    else if(x.type === 'radar'){ body = `<div class="radar">${radarSVG(D[x.save], 0, false)}</div>${scaleBars(D[x.save], f.s.scales, true)}`; }
    else if(x.type === 'bars'){ body = scaleBars(D[x.save], f.s.scales, x.text !== false); }
    else if(x.type === 'score'){ const r = D[x.save]; body = `<div class="stat">${x.label}<b>${r.score}/${r.total}</b></div>${x.lureLabel ? `<div class="stat">${x.lureLabel}<b>${r.lures}</b></div>` : ''}<p class="small" style="margin:8px 0 0">${r.pct >= 70 ? x.high : r.pct >= 40 ? x.mid : x.low}</p>`; }
    else if(x.type === 'values'){ body = valuesBlock(D[x.save], f.s); }
    if(has && f && f.s.scales) Object.entries(f.s.scales).forEach(([k, d]) => { const b = band(D[x.save][k]); if(D[x.save][k] === undefined) return; if(d.str && b === (d.inv ? 'low' : 'high')) strengths.push(d.str); if(d.tip && b === (d.inv ? 'high' : 'low')) tips.push(d.tip); });
    return `<div class="psec"><div class="psh"><span class="pdot" style="background:${tc(x.topic).bg}"></span><h3>${x.title}</h3></div>${body}</div>`;
  };
  const secs = P.sections.map(sec).join('');
  const date = new Date().toLocaleDateString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', {day:'numeric', month:'long', year:'numeric'}).replace(/\s?\u0433\.$/, '');
  el.innerHTML = `<div class="phead"><div class="kicker">${P.kicker}</div><h1>${P.h}</h1><p class="mut" style="margin:8px 0 0">${fill(P.sub,{d:date, n:portraitCount(), t:P.sections.length})}</p></div>
    ${secs}
    ${strengths.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#17C3A2"></span><h3>${P.strengthsH}</h3></div><ul class="axl">${strengths.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}
    ${tips.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#6D3DF2"></span><h3>${P.growthH}</h3></div><ul class="axl">${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}
    <p class="small mut" style="margin:18px 2px 0">${P.disclaimer}</p>`;
}

function runSet(box, items, s, ctx){
  let i = 0, score = 0, lures = 0;
  const show = () => {
    const it = items[i];
    box.innerHTML = `<div class="hud"><span>${fill(U.qOf,{n:i + 1, t:items.length})}</span><b>${score} ✓</b></div>${it.qHtml}<div class="opts ${it.cls || ''}">${it.optHtml.map((o, k) => `<button class="opt" data-i="${k}">${o}</button>`).join('')}</div>${it.hint ? `<p class="center hint"><button class="link" id="hn">${U.hint}</button></p>` : ''}<div id="why"></div>`;
    const hn = box.querySelector('#hn'); if(hn) hn.onclick = () => { hn.parentNode.outerHTML = `<div class="why"><p>💡 ${it.hint}</p></div>`; };
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.i, ok = k === it.a; if(ok) score++; if(it.lure !== undefined && k === it.lure) lures++;
      box.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; x.classList.add(j === it.a ? 'ok' : j === k ? 'no' : 'dim'); });
      const h = box.querySelector('.hint'); if(h) h.remove();
      const lastQ = i === items.length - 1;
      box.querySelector('#why').innerHTML = `<div class="why ${ok ? 'good' : 'bad'}"><b>${ok ? U.right : U.notQuite}</b><p>${it.why}</p></div><button class="btn sm ghost" id="nq" style="margin-top:12px">${lastQ ? U.seeResult : U.nextQ}</button>`;
      box.querySelector('#nq').onclick = () => { if(lastQ) end(); else { i++; show(); window.scrollTo({top:0, behavior:'smooth'}); } };
    });
  };
  const end = () => {
    box.innerHTML = resultCard(`<p class="mut center" style="margin:0">${U.yourScore}</p><div class="big center">${score}/${items.length}</div><p class="center" style="margin:8px 0 0">${score === items.length ? U.setPerfect : score >= items.length / 2 ? U.setGood : U.setLow}</p>`, true);
    box.querySelector('#again').onclick = () => { i = 0; score = 0; lures = 0; show(); };
    if(s.save){ st.portrait[s.save] = {score, total:items.length, lures, pct:Math.round(score / items.length * 100)}; save(); }
    ctx.ready({k:s.key, v:fill(s.sumLabel,{n:score, t:items.length})});
  };
  startCard(box, U.start, show); box.insertAdjacentHTML('beforeend', ctx.skip());
}

const FILLS = [{f:'#6D3DF2', s:'#6D3DF2'}, {f:'#fff', s:'#6D3DF2'}, {f:'#17C3A2', s:'#17C3A2'}];
function cellSVG(c){
  const P = [[[42,42]], [[25,42],[59,42]], [[42,24],[24,60],[60,60]]][c.n], r = c.n === 0 ? 17 : c.n === 1 ? 13 : 12, F = FILLS[c.f];
  const a = `fill="${F.f}" stroke="${F.s}" stroke-width="3.2" stroke-linejoin="round"`;
  return `<svg viewBox="0 0 84 84" aria-hidden="true">${P.map(([x, y]) => c.s === 0 ? `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>` : c.s === 1 ? `<rect x="${x - r * .88}" y="${y - r * .88}" width="${r * 1.76}" height="${r * 1.76}" rx="3" ${a}/>` : `<path d="M${x} ${y - r}L${x + r * 1.05} ${y + r * .8}L${x - r * 1.05} ${y + r * .8}Z" ${a}/>`).join('')}</svg>`;
}

/* ---------- lesson complete ---------- */
function complete(li){
  const L = C.lessons[li], r = resOf(L.id), nextL = C.lessons[li + 1];
  st.done[L.id] = true; save();
  try{fetch('/api/activity',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'lesson',ref:location.pathname.split('/')[2]+':'+li,score:null})}).catch(function(){})}catch(e){}
  const all = C.lessons.every(l => st.done[l.id]);
  const sums = Object.values(r.sums);
  app.innerHTML = `<header class="hd"><div class="hdi"><a class="x" href="#/" aria-label="${U.close}">${ICON.x}</a><div class="segs">${L.steps.map(() => '<i class="on"></i>').join('')}</div><span class="sc">✓</span></div></header>
  <section class="step"><div class="done-hero"><div class="done-ic">${ICON.check}</div><div class="kicker">${fill(U.lessonN,{n:li + 1})}</div><h1>${all && !nextL ? U.courseDone : U.lessonDone}</h1><p class="mut" style="margin-top:8px">${all && !nextL ? U.courseDoneTxt : L.title}</p></div>
  ${sums.length || r.quiz[1] ? `<div class="card" style="margin-top:12px"><h3 style="margin-bottom:4px">${U.yourResults}</h3>${sums.map(v => { const m = String(v).match(/^([^:]+):\s*(.*)$/); return m ? `<div class="stat">${m[1]}<b>${m[2].replace(/<\/?b>/g, '')}</b></div>` : `<div class="stat">${v}</div>`; }).join('')}${r.quiz[1] ? `<div class="stat">${U.quizScore}<b>${r.quiz[0]}/${r.quiz[1]}</b></div>` : ''}</div>` : ''}
  ${L.takeaway ? `<div class="tip" style="margin-top:14px"><div class="kicker">${U.remember}</div><p style="margin:0;font-weight:700">${L.takeaway}</p></div>` : ''}</section>
  <div class="foot"><div class="in">${nextL ? `<button class="btn" id="nx">${fill(U.nextLesson,{n:li + 2})}</button>` : ''}<button class="btn ghost sm" id="hm" style="margin-top:10px">${U.backCourse}</button></div></div>`;
  if(nextL) app.querySelector('#nx').onclick = () => go('#/' + nextL.id);
  app.querySelector('#hm').onclick = () => go('#/');
  app.querySelector('.step').style.paddingBottom = '90px';
  confetti(); window.scrollTo(0, 0);
}
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
  const dpr = devicePixelRatio || 1, W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr, x = cv.getContext('2d');
  const ps = [...Array(90)].map(() => ({x: W / 2 + (Math.random() - .5) * W * .3, y: H * .3, vx: (Math.random() - .5) * 14 * dpr, vy: (-6 - Math.random() * 10) * dpr, r: (4 + Math.random() * 5) * dpr, c: ['#6D3DF2','#17C3A2','#9B7BFF','#7EE3CF'][rnd(4)], a: Math.random() * 6}));
  let f = 0; const step = () => { x.clearRect(0, 0, W, H); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .4 * dpr; p.vx *= .99; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if(++f < 110 && cv.isConnected) requestAnimationFrame(step); else cv.remove(); };
  step();
}

/* optional course plugin: adds exercise kinds or replaces renderers (used by Independent Mind) */
if(window.COURSE_PLUGIN) window.COURSE_PLUGIN({EX, RENDER, C, U, get st(){ return st; }, save, T, clearT, fill, shuffle, rnd, esc, startCard, resultCard, compareBars});
document.documentElement.lang = C.lang;
document.title = C.title + ' · IQBrisk';
window.addEventListener('hashchange', route);
route();
})();
