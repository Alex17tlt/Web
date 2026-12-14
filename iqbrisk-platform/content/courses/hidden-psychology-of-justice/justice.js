/* The Hidden Psychology of Justice: hidden exercises and the final "hidden judges" map.
   Loaded before engine.js; the engine calls COURSE_PLUGIN with its helpers. */
window.COURSE_PLUGIN = function(api){
'use strict';
const {EX, RENDER, C, U, save, T, clearT, fill, shuffle, rnd, startCard, resultCard} = api;
const X = C.x;
const P = () => api.st.portrait;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = v => Math.round(clamp(v, 0, 1) * 100);
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const hud = (i, n, extra) => `<div class="hud"><span>${fill(U.qOf, {n:i + 1, t:n})}</span>${extra || ''}</div><div class="pbar"><i style="width:${i / n * 100}%"></i></div>`;
const reveal = (title, body) => `<div class="reveal"><div class="kicker">${X.revealK}</div><h3>${title}</h3>${body}</div>`;
const meter = (label, v, lo, hi) => `<div class="imeter"><div class="iml"><span>${label}</span><b>${v}%</b></div><div class="imt"><i style="width:${Math.max(3, v)}%"></i></div>${lo ? `<div class="imx"><span>${lo}</span><span>${hi}</span></div>` : ''}</div>`;
const grow = box => { box.querySelectorAll('.imt i').forEach((b, k) => b.animate([{transform:'scaleX(0)'}, {transform:'none'}], {duration:900, delay:200 + k * 110, easing:'cubic-bezier(.3,.7,.3,1)', fill:'backwards'}));
  box.querySelectorAll('.jpair>div, .mstats>div').forEach((b, k) => b.animate([{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none'}], {duration:420, delay:80 + k * 90, easing:'ease-out', fill:'backwards'})); };
const done = (ctx, s, data, label) => { P()[s.save] = data; save(); grow(ctx.el || document); ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${label}</b>`}); };

/* ---------- opinion questions (no right answer) ---------- */
RENDER.opinion = (el, s, ctx) => {
  const foot = document.getElementById('foot'); if(foot) foot.classList.add('off');
  const prev = (P().views || {})[ctx.lesson.id];
  el.innerHTML = `<div class="kicker">${X.opK}</div><p class="q">${s.q}</p>${s.note ? `<p class="small mut" style="margin:-8px 0 12px">${s.note}</p>` : ''}<div class="opts jop">${s.opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div id="opr"></div>`;
  const pick = i => {
    el.querySelectorAll('.jop .opt').forEach((x, j) => { x.classList.toggle('sel', j === i); x.classList.toggle('dim', j !== i); });
    el.querySelector('#opr').innerHTML = `<div class="why jopr"><b>${X.opResp}</b><p>${s.resp[i]}</p></div>`;
    const v = P().views = P().views || {}; v[ctx.lesson.id] = {i, q:s.short, a:s.opts[i]}; save(); ctx.ready();
  };
  el.querySelectorAll('.jop .opt').forEach(b => b.onclick = () => pick(+b.dataset.i));
  if(prev && prev.i !== undefined && prev.q === s.short) pick(prev.i);
};

const start = (box, txt, fn) => startCard(box, txt, () => { const sp = box.closest('.step'); if(sp) sp.classList.add('run'); window.scrollTo(0, 0); fn(); });
const more = html => `<details class="more"><summary>${X.more}</summary>${html}</details>`;
const next = (box, txt, fn) => { const b = box.querySelector('#nx'); if(b){ b.textContent = txt || U.cont; b.onclick = fn; } };

/* slider with a live value: returns html; wire with bindSlider */
const sliderH = (id, min, max, step, val, fmt) => `<div class="jsl"><div class="jsv" id="${id}v">${fmt(val)}</div><input type="range" class="crange jr" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><div class="imx"><span>${fmt(min)}</span><span>${fmt(max)}</span></div></div>`;
const bindSlider = (box, id, fmt, onMove) => { const r = box.querySelector('#' + id), v = box.querySelector('#' + id + 'v'); let moved = false;
  const paint = () => { v.textContent = fmt(+r.value); r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%'); };
  r.oninput = () => { moved = true; paint(); if(onMove) onMove(); }; paint(); return {get v(){ return +r.value; }, get moved(){ return moved; }}; };
const months = n => fill(n === 1 ? X.month1 : X.monthsN, {n});
const money = n => '$' + n.toLocaleString('en-US');
const caseCard = (c, extra) => `<div class="jcase"><div class="jct"><span class="jtag">${c.tag || X.caseK}</span><b>${c.t}</b></div><ul>${c.facts.map(f => `<li>${f}</li>`).join('')}</ul>${extra || ''}</div>`;

/* ---------- procedural faces (lesson 5) ---------- */
const SK = [['#F2C29B', '#3B2A20'], ['#C68863', '#1E1712'], ['#E8B48C', '#7A4A26'], ['#8D5A3B', '#141010'], ['#F5D0B0', '#B9772E'], ['#D9A27A', '#4A4A4A']];
function faceSVG(trust, look, size){
  const [skin, hair] = SK[look % SK.length], m = trust ? 1 : -1;
  const brow = trust ? 'M62 78 q12 -9 24 -4 M114 74 q12 -5 24 4' : 'M62 72 q12 2 25 9 M113 81 q13 -7 25 -9';
  const mouth = trust ? 'M80 132 q20 14 40 0' : 'M80 136 q20 -9 40 0';
  const eyeH = trust ? 7 : 5;
  return `<svg viewBox="0 0 200 200" width="${size || 120}" height="${size || 120}" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#F3EEFF"/>
  <path d="M30 200 q8 -46 70 -48 q62 2 70 48z" fill="${['#6D3DF2', '#3E63DD', '#17C3A2', '#E5762E', '#4A4560', '#D9466F'][look % 6]}"/>
  <ellipse cx="100" cy="100" rx="52" ry="60" fill="${skin}"/><ellipse cx="48" cy="104" rx="8" ry="12" fill="${skin}"/><ellipse cx="152" cy="104" rx="8" ry="12" fill="${skin}"/>
  <path d="${look % 2 ? 'M46 96 q-2 -58 54 -58 q56 0 54 58 q-8 -30 -54 -32 q-44 2 -54 32z' : 'M48 92 q4 -54 52 -54 q50 0 52 54 q-20 -22 -52 -22 q-34 0 -52 22z'}" fill="${hair}"/>
  <path d="${brow}" stroke="${hair}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse class="eye" cx="76" cy="94" rx="7" ry="${eyeH}" fill="#17142B" style="transform-box:fill-box;transform-origin:center"/><ellipse class="eye" cx="124" cy="94" rx="7" ry="${eyeH}" fill="#17142B" style="transform-box:fill-box;transform-origin:center"/>
  <path d="M100 100 q-6 16 -2 20 q4 2 8 0" stroke="#00000033" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="${mouth}" stroke="#8A3B3B" stroke-width="5" fill="none" stroke-linecap="round"/>${trust ? '<ellipse cx="66" cy="120" rx="9" ry="5" fill="#F0506E" opacity=".18"/><ellipse cx="134" cy="120" rx="9" ry="5" fill="#F0506E" opacity=".18"/>' : ''}</svg>`;
}


/* ---------- lesson illustrations (animated SVG) ---------- */
const GD = `<defs><linearGradient id="jag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/></linearGradient><linearGradient id="jscan" x1="0" x2="1"><stop offset="0" stop-color="#17C3A2" stop-opacity="0"/><stop offset=".5" stop-color="#17C3A2" stop-opacity=".55"/><stop offset="1" stop-color="#17C3A2" stop-opacity="0"/></linearGradient></defs>`;
const FONT = 'font-family="Manrope,system-ui,sans-serif" font-weight="800"';
const VB = (inner) => `<svg viewBox="0 0 340 170" class="jart" aria-hidden="true">${GD}${inner}</svg>`;
const O = (x, y) => `transform-box:view-box;transform-origin:${x}px ${y}px`;
const live = (el, fn) => { const t0 = performance.now(); const tick = t => { if(!el.isConnected) return; fn((t - t0) / 1000); requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const brain = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-17 4 q-6 -16 8 -20 q4 -9 14 -5 q10 -5 15 4 q12 0 10 14 q6 10 -4 16 q-2 10 -14 8 q-8 6 -16 0 q-12 2 -13 -9 q-8 -3 0 -8z" fill="#F7B3C8" stroke="#D9466F" stroke-width="2"/><path d="M0 -15 v28 M-10 -6 q5 3 10 0 M-11 6 q6 -3 11 0 M3 -4 q6 -3 11 1 M3 7 q6 3 10 -1" stroke="#D9466F" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`;
const lawbook = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-17" y="-14" width="34" height="26" rx="3" fill="#6D3DF2"/><rect x="-13" y="-10" width="26" height="18" rx="1.5" fill="#fff"/><path d="M-8 -5 h16 M-8 0 h16 M-8 5 h10" stroke="#C9B8FB" stroke-width="2" stroke-linecap="round"/><rect x="-17" y="10" width="34" height="4" rx="2" fill="#4E25C9"/></g>`;
const JART = {
  scales: {svg: () => VB(`<ellipse cx="170" cy="150" rx="70" ry="7" fill="#17142B" opacity=".08"/>
    <path d="M170 34 v108 M138 146 h64" stroke="#17142B" stroke-width="7" stroke-linecap="round"/>
    <g class="beam" style="${O(170, 40)}"><rect x="74" y="36" width="192" height="8" rx="4" fill="url(#jag)"/>
      <g class="panL" style="${O(84, 40)}"><path d="M84 40 L64 96 M84 40 L104 96" stroke="#9B88D9" stroke-width="2"/><path d="M56 96 h56 q-4 16 -28 16 q-24 0 -28 -16z" fill="#EFE9FF" stroke="#6D3DF2" stroke-width="2.5"/>${lawbook(84, 82)}</g>
      <g class="panR" style="${O(256, 40)}"><path d="M256 40 L236 96 M256 40 L276 96" stroke="#7FD3C2" stroke-width="2"/><path d="M228 96 h56 q-4 16 -28 16 q-24 0 -28 -16z" fill="#E3F8F3" stroke="#17C3A2" stroke-width="2.5"/>${brain(256, 80)}</g></g>
    <circle cx="170" cy="40" r="9" fill="#17142B"/><circle cx="170" cy="40" r="3.5" fill="#fff"/>
    ${[[40, 30], [300, 26], [318, 120], [24, 118], [128, 16], [214, 14]].map(([x, y], k) => `<path class="spk" d="M${x} ${y - 6} q1.5 4.5 6 6 q-4.5 1.5 -6 6 q-1.5 -4.5 -6 -6 q4.5 -1.5 6 -6z" fill="${k % 2 ? '#17C3A2' : '#6D3DF2'}" style="${O(x, y)}"/>`).join('')}`),
    run: el => { const o = {duration:2200, iterations:Infinity, direction:'alternate', easing:'ease-in-out'};
      el.querySelector('.beam').animate([{transform:'rotate(-7deg)'}, {transform:'rotate(7deg)'}], o);
      el.querySelectorAll('.panL,.panR').forEach(p => p.animate([{transform:'rotate(7deg)'}, {transform:'rotate(-7deg)'}], o));
      el.querySelectorAll('.spk').forEach((s, k) => s.animate([{transform:'scale(.2)', opacity:0}, {transform:'scale(1)', opacity:1}, {transform:'scale(.2)', opacity:0}], {duration:1800, delay:k * 300, iterations:Infinity})); }},
  clock: {svg: () => VB(`<circle cx="92" cy="86" r="58" fill="#fff" stroke="#DCD3FB" stroke-width="5"/>
    ${[...Array(12)].map((_, k) => { const a = k * Math.PI / 6, r1 = k % 3 ? 48 : 44; return `<line x1="${92 + Math.sin(a) * r1}" y1="${86 - Math.cos(a) * r1}" x2="${92 + Math.sin(a) * 52}" y2="${86 - Math.cos(a) * 52}" stroke="${k % 3 ? '#C9B8FB' : '#17142B'}" stroke-width="${k % 3 ? 2 : 3.5}" stroke-linecap="round"/>`; }).join('')}
    <line class="hh" x1="92" y1="86" x2="92" y2="58" stroke="#17142B" stroke-width="6" stroke-linecap="round" style="${O(92, 86)}"/><line class="mh" x1="92" y1="86" x2="92" y2="42" stroke="#6D3DF2" stroke-width="4" stroke-linecap="round" style="${O(92, 86)}"/><circle cx="92" cy="86" r="6" fill="#17142B"/>
    <rect x="192" y="28" width="56" height="112" rx="12" fill="#EFE9FF"/><rect class="bar" x="192" y="28" width="56" height="112" rx="12" fill="url(#jag)" style="${O(220, 140)}"/>
    <text class="pct" x="220" y="160" text-anchor="middle" ${FONT} font-size="16" fill="#17142B">65%</text>
    <g class="meal" style="${O(290, 84)}" opacity="0"><circle cx="290" cy="84" r="24" fill="#fff" stroke="#F2A13D" stroke-width="3"/><path d="M281 72 v12 q0 4 4 4 v12 M285 72 v10 M289 72 v10 M298 72 q6 6 0 16 v12" stroke="#B5650F" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <text x="290" y="132" text-anchor="middle" ${FONT} font-size="11" fill="#6E6A85" class="ml" opacity="0">BREAK</text>`),
    run: el => { const bar = el.querySelector('.bar'), pct = el.querySelector('.pct'), meal = el.querySelector('.meal'), ml = el.querySelector('.ml'), mh = el.querySelector('.mh'), hh = el.querySelector('.hh');
      live(el, t => { const T = 5, p = (t % T) / T, drop = Math.min(1, p / .78), v = p < .78 ? 1 - ease(drop) * .97 : .03 + ease((p - .78) / .22) * .97;
        bar.style.transform = `scaleY(${v})`; pct.textContent = Math.round(v * 65) + '%'; mh.style.transform = `rotate(${t * 216}deg)`; hh.style.transform = `rotate(${t * 18}deg)`;
        const on = p > .74 && p < .98 ? 1 : 0; meal.setAttribute('opacity', on); ml.setAttribute('opacity', on); meal.style.transform = `scale(${on ? 1 + Math.sin(t * 12) * .06 : .6})`; }); }},
  dice: {svg: () => VB(`<ellipse cx="114" cy="146" rx="82" ry="7" fill="#17142B" opacity=".08"/>
    <g class="d1" style="${O(75, 97)}"><g transform="translate(40 62) scale(.7)" class="f1">${dieSVG(1)}</g></g>
    <g class="d2" style="${O(153, 97)}"><g transform="translate(118 62) scale(.7)" class="f2">${dieSVG(2)}</g></g>
    <g class="sumg" style="${O(268, 90)}"><text class="sum" x="268" y="88" text-anchor="middle" ${FONT} font-size="40" fill="#6D3DF2">= 3</text><text x="268" y="114" text-anchor="middle" ${FONT} font-size="15" fill="#6E6A85">${X.moWord}</text></g>`),
    run: el => { const d = [el.querySelector('.d1'), el.querySelector('.d2')], f = [el.querySelector('.f1'), el.querySelector('.f2')], sg = el.querySelector('.sumg'), sum = el.querySelector('.sum'); let cyc = -1, faces = [1, 2], fl = -1;
      live(el, t => { const T = 3.4, c = Math.floor(t / T), p = (t % T) / T; if(c !== cyc){ cyc = c; faces = c % 2 ? [4, 5] : [1, 2]; }
        const tick = Math.floor(t * 12);
        d.forEach((g, k) => { const q = Math.min(1, p / (.42 + k * .06)); if(q < 1){ g.style.transform = `translate(${(1 - q) * -150}px,${-Math.abs(Math.sin(q * Math.PI * 3)) * 46 * (1 - q)}px) rotate(${(1 - q) * -720}deg)`; if(tick !== fl) f[k].innerHTML = dieSVG(1 + ((tick + k * 3) % 6)); }
          else { g.style.transform = 'none'; f[k].innerHTML = dieSVG(faces[k]); } });
        fl = tick; const show = p > .55 ? Math.min(1, (p - .55) / .08) : 0; sum.textContent = '= ' + (faces[0] + faces[1]); sg.setAttribute('opacity', show); sg.style.transform = `scale(${.6 + show * .4})`; }); }},
  mood: {svg: () => VB(`<ellipse cx="78" cy="146" rx="38" ry="6" fill="#17142B" opacity=".1" class="shd" style="${O(78, 146)}"/>
    <g class="ball" style="${O(78, 96)}"><ellipse cx="78" cy="96" rx="34" ry="21" fill="#A35A2A"/><path d="M50 96 q28 -30 56 0" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/><path d="M64 96 h28 M68 91 v10 M74 91 v10 M80 91 v10 M86 91 v10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>
    <rect x="18" y="18" width="80" height="30" rx="8" fill="#17142B"/><text x="58" y="39" text-anchor="middle" ${FONT} font-size="16" fill="#fff">21 : 24</text><path class="dn" d="M106 24 v16 m-6 -6 l6 6 l6 -6" stroke="#E5484D" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="flow" d="M132 96 h70" stroke="#C9B8FB" stroke-width="5" stroke-dasharray="10 9" stroke-linecap="round"/><path d="M198 84 l13 12 l-13 12" stroke="#C9B8FB" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="236" y="124" width="84" height="16" rx="5" fill="#8B6A4E"/><rect x="246" y="116" width="64" height="10" rx="4" fill="#A9835F"/>
    <g class="gav" style="${O(312, 52)}"><rect x="252" y="46" width="64" height="9" rx="4.5" fill="#8B6A4E"/><rect x="232" y="30" width="30" height="44" rx="7" fill="#6B4A2B"/><rect x="232" y="44" width="30" height="5" fill="#B5894F"/><rect x="232" y="56" width="30" height="5" fill="#B5894F"/></g>
    <g class="hit" opacity="0"><path d="M232 104 l-10 -6 M248 98 l0 -10 M264 104 l10 -6" stroke="#F2A13D" stroke-width="3" stroke-linecap="round"/></g>`),
    run: el => { const ball = el.querySelector('.ball'), shd = el.querySelector('.shd'), gav = el.querySelector('.gav'), hit = el.querySelector('.hit');
      el.querySelector('.flow').animate([{strokeDashoffset:38}, {strokeDashoffset:0}], {duration:900, iterations:Infinity});
      el.querySelector('.dn').animate([{transform:'translateY(-3px)'}, {transform:'translateY(3px)'}], {duration:600, iterations:Infinity, direction:'alternate'});
      live(el, t => { const b = Math.abs(Math.sin(t * 3.2)); ball.style.transform = `translateY(${-b * 34 + 28}px) rotate(${Math.sin(t * 1.6) * 18}deg)`; shd.style.transform = `scale(${.6 + (1 - b) * .4})`;
        const p = (t % 1.6) / 1.6, a = p < .55 ? -32 * ease(p / .55) : p < .62 ? -32 + 32 * ((p - .55) / .07) : 0; gav.style.transform = `rotate(${a}deg)`; hit.setAttribute('opacity', p > .62 && p < .8 ? 1 : 0); }); }},
  face: {svg: () => VB(`<g transform="translate(34 12) scale(.72)">${faceSVG(true, 2, 200).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><g transform="translate(162 12) scale(.72)">${faceSVG(false, 3, 200).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
    <rect class="scan" x="26" y="10" width="26" height="150" fill="url(#jscan)"/>
    <g transform="translate(302 40)"><circle r="22" fill="#fff" stroke="#DCD3FB" stroke-width="3"/><path class="tmr" d="M0 -22 a22 22 0 1 1 -0.01 0" stroke="#6D3DF2" stroke-width="4" fill="none" stroke-dasharray="138" stroke-linecap="round"/><text y="5" text-anchor="middle" ${FONT} font-size="12" fill="#17142B">0.1s</text></g>`),
    run: el => { el.querySelector('.scan').animate([{transform:'translateX(0)'}, {transform:'translateX(240px)'}], {duration:1600, iterations:Infinity, easing:'ease-in-out', direction:'alternate'});
      el.querySelector('.tmr').animate([{strokeDashoffset:138}, {strokeDashoffset:0}], {duration:1600, iterations:Infinity});
      el.querySelectorAll('.eye').forEach((e, k) => e.animate([{transform:'scaleY(1)'}, {transform:'scaleY(1)', offset:.9}, {transform:'scaleY(.1)', offset:.95}, {transform:'scaleY(1)'}], {duration:3200 + (k > 1 ? 700 : 0), iterations:Infinity})); }},
  eye: {svg: () => VB(`<g class="eyeg"><path d="M42 74 q98 -84 196 0 q-98 84 -196 0z" fill="#fff" stroke="#DCD3FB" stroke-width="4"/>
    <clipPath id="jeyec"><path d="M42 74 q98 -84 196 0 q-98 84 -196 0z"/></clipPath><g clip-path="url(#jeyec)"><g class="iris"><circle cx="140" cy="74" r="30" fill="url(#jag)"/><circle cx="140" cy="74" r="13" fill="#17142B"/><circle cx="149" cy="65" r="5" fill="#fff"/></g>
    <rect class="lid" x="30" y="14" width="220" height="62" fill="#EFE9FF" style="transform-box:view-box;transform-origin:140px 14px;transform:scaleY(0)"/></g></g>
    <g transform="translate(250 112)"><rect x="0" y="12" width="70" height="20" rx="7" class="car" fill="#F5B83D"/><path d="M12 12 l10 -13 h28 l10 13z" class="car" fill="#F5B83D"/><rect x="24" y="2" width="11" height="8" fill="#fff"/><rect x="38" y="2" width="11" height="8" fill="#fff"/><circle cx="15" cy="34" r="7" fill="#17142B"/><circle cx="55" cy="34" r="7" fill="#17142B"/></g>
    <text class="q" x="285" y="100" text-anchor="middle" ${FONT} font-size="18" fill="#E5484D" opacity="0">?</text>`),
    run: el => { el.querySelector('.iris').animate([{transform:'translateX(-26px)'}, {transform:'translateX(-26px)', offset:.3}, {transform:'translateX(24px)', offset:.5}, {transform:'translateX(24px)', offset:.8}, {transform:'translateX(-26px)'}], {duration:4000, iterations:Infinity, easing:'ease-in-out'});
      el.querySelector('.lid').animate([{transform:'scaleY(0)'}, {transform:'scaleY(0)', offset:.86}, {transform:'scaleY(1)', offset:.9}, {transform:'scaleY(0)', offset:.94}, {transform:'scaleY(0)'}], {duration:4000, iterations:Infinity});
      const cars = el.querySelectorAll('.car'), q = el.querySelector('.q'); live(el, t => { const red = (t % 4) > 2.1; cars.forEach(c => c.setAttribute('fill', red ? '#E5484D' : '#F5B83D')); q.setAttribute('opacity', red ? 1 : 0); }); }},
  book: {svg: () => VB(`<rect x="22" y="14" width="140" height="96" rx="14" fill="#FFF1F3"/><rect x="178" y="14" width="140" height="96" rx="14" fill="#EEF2FF"/>
    ${[[46, 44], [92, 34], [138, 52], [70, 84], [118, 86]].map(([x, y], k) => `<circle class="sn" cx="${x}" cy="${y}" r="9" fill="#D9466F" opacity="0"/>`).join('')}
    <path class="sline" d="M46 44 L92 34 L138 52 L118 86 L70 84" stroke="#D9466F" stroke-width="3" fill="none" stroke-dasharray="260" stroke-dashoffset="260" stroke-linejoin="round"/>
    ${[0, 1, 2, 3].map(k => `<circle cx="${202}" cy="${36 + k * 20}" r="5" fill="#3E63DD"/><rect class="li" x="214" y="${32 + k * 20}" width="${80 - (k % 2) * 22}" height="8" rx="4" fill="#B9C7F5"/>`).join('')}
    <rect x="22" y="124" width="140" height="14" rx="7" fill="#F3EEF6"/><rect class="b1" x="22" y="124" width="140" height="14" rx="7" fill="#D9466F" style="${O(22, 131)}"/><text x="92" y="160" text-anchor="middle" ${FONT} font-size="13" fill="#17142B" class="t1">0%</text>
    <rect x="178" y="124" width="140" height="14" rx="7" fill="#F3EEF6"/><rect class="b2" x="178" y="124" width="140" height="14" rx="7" fill="#3E63DD" style="${O(178, 131)}"/><text x="248" y="160" text-anchor="middle" ${FONT} font-size="13" fill="#17142B" class="t2">0%</text>`),
    run: el => { const sn = el.querySelectorAll('.sn'), sl = el.querySelector('.sline'), b1 = el.querySelector('.b1'), b2 = el.querySelector('.b2'), t1 = el.querySelector('.t1'), t2 = el.querySelector('.t2');
      live(el, t => { const p = (t % 5) / 5, s = Math.min(1, p / .45); sn.forEach((c, k) => c.setAttribute('opacity', s > k / 5 ? 1 : 0)); sl.setAttribute('stroke-dashoffset', 260 * (1 - s));
        const g = p < .45 ? 0 : p < .7 ? ease((p - .45) / .25) : p < .92 ? 1 : 1 - (p - .92) / .08; b1.style.transform = `scaleX(${g * .78})`; b2.style.transform = `scaleX(${g * .31})`; t1.textContent = Math.round(g * 78) + '%'; t2.textContent = Math.round(g * 31) + '%'; }); }},
  rear: {svg: () => VB(`<path d="M30 90 H140" stroke="#17142B" stroke-width="5" stroke-linecap="round" class="past" stroke-dasharray="110"/>
    ${[[-44, '#C9B8FB'], [0, '#C9B8FB'], [44, '#C9B8FB']].map(([dy], k) => `<path class="br br${k}" d="M140 90 C180 90 190 ${90 + dy} 243 ${90 + dy}" stroke="#C9B8FB" stroke-width="4" fill="none" stroke-dasharray="7 7" stroke-linecap="round"/><circle class="end end${k}" cx="252" cy="${90 + dy}" r="9" fill="#fff" stroke="#C9B8FB" stroke-width="3"/>`).join('')}
    <circle cx="140" cy="90" r="9" fill="#6D3DF2"/><text x="30" y="72" ${FONT} font-size="12" fill="#6E6A85">${X.artBefore}</text>
    <text class="obv" x="300" y="${90 + 44 + 5}" text-anchor="middle" ${FONT} font-size="12" fill="#E5484D" opacity="0">${X.artObvious}</text>`),
    run: el => { const br = [0, 1, 2].map(k => el.querySelector('.br' + k)), en = [0, 1, 2].map(k => el.querySelector('.end' + k)), obv = el.querySelector('.obv'), past = el.querySelector('.past');
      live(el, t => { const p = (t % 5) / 5; past.setAttribute('stroke-dashoffset', 110 * (1 - Math.min(1, p / .2)));
        const decided = p > .55; br.forEach((b, k) => { const win = k === 2; b.setAttribute('stroke', decided && win ? '#E5484D' : '#C9B8FB'); b.setAttribute('stroke-dasharray', decided && win ? '0' : '7 7'); b.setAttribute('opacity', decided && !win ? .25 : Math.min(1, Math.max(0, (p - .2) / .15))); en[k].setAttribute('fill', decided && win ? '#E5484D' : '#fff'); en[k].setAttribute('stroke', decided && win ? '#E5484D' : '#C9B8FB'); en[k].setAttribute('opacity', decided && !win ? .25 : Math.min(1, Math.max(0, (p - .25) / .15))); });
        obv.setAttribute('opacity', p > .65 ? 1 : 0); }); }},
  coin: {svg: () => VB(`${[0, 1, 2, 3].map(k => `<g class="cn cn${k}" style="transform-box:fill-box;transform-origin:center"><circle cx="${62 + k * 72}" cy="82" r="28" fill="#E3F8F3" stroke="#17C3A2" stroke-width="3" class="cc${k}"/><path class="ck${k}" d="M${50 + k * 72} 82 l8 8 l16 -16" stroke="#0E8C74" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0"/><path class="cx${k}" d="M${52 + k * 72} 72 l20 20 M${72 + k * 72} 72 l-20 20" stroke="#C22F3A" stroke-width="5" stroke-linecap="round" opacity="0"/></g>`).join('')}
    <text class="due" x="278" y="138" text-anchor="middle" ${FONT} font-size="14" fill="#C22F3A" opacity="0">${X.artDue}</text>`),
    run: el => { const due = el.querySelector('.due');
      live(el, t => { const T = 6, p = (t % T) / T; [0, 1, 2, 3].forEach(k => { const st = .08 + k * .17, q = (p - st) / .1, g = el.querySelector('.cn' + k), fl = q > 0 && q < 1;
        g.style.transform = fl ? `scaleX(${Math.abs(Math.cos(q * Math.PI * 2))})` : 'none'; const shown = q >= .5, last = k === 3;
        el.querySelector('.ck' + k).setAttribute('opacity', shown && !last ? 1 : 0); el.querySelector('.cx' + k).setAttribute('opacity', shown && last ? 1 : 0);
        el.querySelector('.cc' + k).setAttribute('fill', shown ? (last ? '#FFE9EC' : '#E3F8F3') : '#F3EEFF'); el.querySelector('.cc' + k).setAttribute('stroke', shown ? (last ? '#E5484D' : '#17C3A2') : '#C9B8FB'); });
        due.setAttribute('opacity', p > .7 ? 1 : 0); }); }},
  tear: {svg: () => VB(`${[[96, true], [244, false]].map(([x, sad]) => `<g><circle cx="${x}" cy="80" r="52" fill="#FFD66B"/><circle cx="${x}" cy="80" r="52" fill="none" stroke="#F2B53D" stroke-width="3"/>
    <ellipse class="eye" cx="${x - 18}" cy="72" rx="5.5" ry="7" fill="#5A3B12" style="transform-box:fill-box;transform-origin:center"/><ellipse class="eye" cx="${x + 18}" cy="72" rx="5.5" ry="7" fill="#5A3B12" style="transform-box:fill-box;transform-origin:center"/>
    ${sad ? `<path d="M${x - 30} 58 l14 -6 M${x + 30} 58 l-14 -6" stroke="#5A3B12" stroke-width="4" stroke-linecap="round"/><path d="M${x - 16} 108 q16 -14 32 0" stroke="#5A3B12" stroke-width="4.5" fill="none" stroke-linecap="round"/><path class="drop" d="M${x - 18} 82 q-6 9 0 13 q6 -4 0 -13z" fill="#5BB8F5"/>` : `<path d="M${x - 16} 104 h32" stroke="#5A3B12" stroke-width="4.5" stroke-linecap="round"/>`}</g>`).join('')}`),
    run: el => { el.querySelector('.drop').animate([{transform:'translateY(0)', opacity:0}, {transform:'translateY(0)', opacity:1, offset:.15}, {transform:'translateY(34px)', opacity:1, offset:.8}, {transform:'translateY(40px)', opacity:0}], {duration:1600, iterations:Infinity, easing:'ease-in'});
      el.querySelectorAll('.eye').forEach(e => e.animate([{transform:'scaleY(1)'}, {transform:'scaleY(1)', offset:.9}, {transform:'scaleY(.1)', offset:.95}, {transform:'scaleY(1)'}], {duration:3000, iterations:Infinity})); }}
};
const textR = RENDER.text;
RENDER.text = (el, s, ctx) => { textR(el, s.jart ? Object.assign({}, s, {art:null}) : s, ctx); if(s.jart){ const A = JART[s.jart]; el.insertAdjacentHTML('afterbegin', `<div class="art">${A.svg()}</div>`); if(!matchMedia('(prefers-reduced-motion: reduce)').matches) A.run(el.querySelector('.art')); } };

/* ---------- 1. self-assessment ---------- */
EX.selfjudge = (box, s, ctx) => {
  const items = s.items, ans = items.map(() => null); let i = 0;
  const show = () => {
    const it = items[i];
    box.innerHTML = hud(i, items.length) + `<p class="kicker" style="margin:14px 0 4px">${X.selfQ}</p><p class="q" style="margin:0 0 14px">${it.t}</p><div class="lik">${X.selfScale.map((l, k) => `<button data-v="${k}"><i>${k + 1}</i>${l}</button>`).join('')}</div>${i ? `<p class="center" style="margin-top:10px"><button class="link" id="bk">${U.back}</button></p>` : ''}`;
    const bk = box.querySelector('#bk'); if(bk) bk.onclick = () => { clearT(); i--; show(); };
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ans[i] = +b.dataset.v; b.classList.add('sel'); clearT(); T(() => { i++; i < items.length ? show() : end(); }, 230); });
  };
  const end = () => {
    const self = {}; items.forEach((it, j) => self[it.k] = Math.round(ans[j] / 4 * 100));
    const all = Math.round(avg(Object.values(self)));
    box.innerHTML = resultCard(`<h3>${s.doneH}</h3><p class="mut" style="margin:6px 0 0">${s.doneT}</p>${meter(X.selfAll, all, X.selfLo, X.selfHi)}`, false);
    done(ctx, s, {self, v:all}, `${all}%`);
  };
  start(box, U.start, show);
};

/* ---------- 2. parole files and decision fatigue ---------- */
EX.parole = (box, s, ctx) => {
  const files = s.files, dec = [], times = []; let i = 0, t0 = 0;
  const clock = k => { const m = 9 * 60 + Math.round(k * 220 / files.length); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const show = () => {
    const f = files[i];
    box.innerHTML = hud(i, files.length, `<span class="jclock">🕘 ${clock(i)}</span>`) + `<div class="jfile"><div class="jfh"><span class="av" style="background:${['#F2668B', '#4B8DF0', '#F2A13D', '#17C3A2', '#8F6BF5', '#E5762E'][i % 6]}">${f.n[0]}</span><div><b>${f.n}</b><span>${f.off}</span></div></div>
      <dl>${X.fileRows.map((r, k) => `<dt>${r}</dt><dd class="${k === 2 ? 'r' + f.risk : ''}">${[f.served, f.beh, X.risk[f.risk], f.plan][k]}</dd>`).join('')}</dl></div>
      <p class="small mut center" style="margin:8px 0 10px">${X.paroleQ}</p><div class="opts"><button class="opt" data-v="0">${X.deny}</button><button class="opt jgo" data-v="1">${X.grant}</button></div>`;
    t0 = performance.now();
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { dec.push(+b.dataset.v); times.push(performance.now() - t0); b.classList.add('sel'); box.querySelectorAll('[data-v]').forEach(x => x.disabled = true); T(() => { i++; i < files.length ? show() : end(); }, 260); });
  };
  const end = () => {
    const h = files.length / 2, early = avg(dec.slice(0, h)), late = avg(dec.slice(h)), te = avg(times.slice(0, h)) / 1000, tl = avg(times.slice(h)) / 1000;
    const v = pct((early - late) * 2);
    box.innerHTML = resultCard(reveal(X.parRevH, `<p>${X.parRevT}</p><div class="mstats"><div><span>${X.parEarly}</span><b>${Math.round(early * 100)}%</b></div><div><span>${X.parLate}</span><b>${Math.round(late * 100)}%</b></div><div><span>${X.parTE}</span><b>${te.toFixed(1)} ${X.sec}</b></div><div><span>${X.parTL}</span><b>${tl.toFixed(1)} ${X.sec}</b></div></div>${meter(X.fatigueL, v, X.steady, X.drifted)}<p class="small" style="margin:8px 0 0">${late < early - .1 ? X.parR1 : late > early + .1 ? X.parR2 : X.parR0}</p>`), false);
    done(ctx, s, {v, early:Math.round(early * 100), late:Math.round(late * 100)}, `${Math.round(early * 100)}% → ${Math.round(late * 100)}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 3. anchors: dice, demands, questions ---------- */
const PIPS = {1:[[50, 50]], 2:[[28, 28], [72, 72]], 3:[[28, 28], [50, 50], [72, 72]], 4:[[28, 28], [72, 28], [28, 72], [72, 72]], 5:[[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6:[[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]]};
const dieSVG = n => `<rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="#E3DDF5" stroke-width="3"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="#17142B"/>`).join('')}`;
EX.anchor = (box, s, ctx) => {
  const cases = s.cases, sent = []; let i = 0;
  const show = () => {
    const c = cases[i], A = c.anchor;
    const anchorBox = A.type === 'dice'
      ? `<div class="jdice"><div class="jdr"><svg viewBox="0 0 100 100" width="58" height="58" id="d1">${dieSVG(1)}</svg><svg viewBox="0 0 100 100" width="58" height="58" id="d2">${dieSVG(1)}</svg></div><p id="dtx">${X.diceRoll}</p></div>`
      : `<div class="jdemand"><span class="av" style="background:${A.type === 'demand' ? '#3E63DD' : '#E5762E'}">${A.type === 'demand' ? '⚖' : '🎙'}</span><p>${fill(A.type === 'demand' ? X.demandT : X.journoT, {m:months(A.v)})}</p></div>`;
    box.innerHTML = hud(i, cases.length) + caseCard(c) + anchorBox + `<div id="sv" style="${A.type === 'dice' ? 'visibility:hidden' : ''}"><p class="small mut" style="margin:10px 0 2px">${X.yourSentence}</p>${sliderH('sl', 0, 36, 1, 12, months)}<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button></div>`;
    const sl = bindSlider(box, 'sl', months);
    if(A.type === 'dice'){
      const d = [box.querySelector('#d1'), box.querySelector('#d2')], parts = A.v === 3 ? [1, 2] : A.v === 9 ? [4, 5] : [Math.ceil(A.v / 2), Math.floor(A.v / 2)];
      d.forEach(x => x.animate([{transform:'rotate(-200deg) translateY(-20px)'}, {transform:'none'}], {duration:900, easing:'cubic-bezier(.3,.8,.4,1)'}));
      let k = 0; const spin = () => { if(k++ < 11){ d.forEach(x => x.innerHTML = dieSVG(1 + rnd(6))); T(spin, 75); } else { d[0].innerHTML = dieSVG(parts[0]); d[1].innerHTML = dieSVG(parts[1]); box.querySelector('#dtx').innerHTML = fill(X.diceRes, {m:months(A.v)}); box.querySelector('#sv').style.visibility = ''; } };
      T(spin, 60);
    }
    box.querySelector('#ok').onclick = () => { sent.push(sl.v); i++; i < cases.length ? show() : end(); };
  };
  const end = () => {
    const pairs = {}; cases.forEach((c, k) => { (pairs[c.pair] = pairs[c.pair] || []).push({a:c.anchor.v, s:sent[k], t:c.short}); });
    const eff = Object.values(pairs).map(p => { const [lo, hi] = p.slice().sort((x, y) => x.a - y.a); return {lo, hi, e:clamp((hi.s - lo.s) / (hi.a - lo.a), 0, 1)}; });
    const v = pct(avg(eff.map(e => e.e)));
    box.innerHTML = resultCard(reveal(X.ancRevH, `<p>${X.ancRevT}</p>${eff.map(e => `<div class="jpair"><div><span>${fill(X.ancLow, {m:months(e.lo.a)})}</span><b>${months(e.lo.s)}</b></div><div><span>${fill(X.ancHigh, {m:months(e.hi.a)})}</span><b>${months(e.hi.s)}</b></div></div>`).join('')}${meter(X.anchorL, v, X.ancFree, X.ancPulled)}<p class="small" style="margin:8px 0 0">${v >= 30 ? X.ancR1 : X.ancR0}</p>`), false);
    done(ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 4. emotional spillover ---------- */
EX.spill = (box, s, ctx) => {
  const all = s.before.concat([null], s.after), fines = []; let i = 0, mood = null;
  const fmt = n => money(n);
  const show = () => {
    const c = all[i], n = s.before.length + s.after.length, idx = i > s.before.length ? i - 1 : i;
    if(c === null){
      box.innerHTML = `<div class="jnews"><div class="kicker">${X.newsK}</div><h3>${s.story.h}</h3>${s.story.lines.map(l => `<p>${l}</p>`).join('')}</div><p class="small mut center" style="margin:12px 0 8px">${X.moodQ}</p><div class="jmood">${X.moods.map((m, k) => `<button data-m="${k}"><span>${m[0]}</span>${m[1]}</button>`).join('')}</div>`;
      box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mood = +b.dataset.m; b.classList.add('sel'); T(() => { i++; show(); }, 300); });
      return;
    }
    box.innerHTML = hud(idx, n) + caseCard(c) + `<p class="small mut" style="margin:10px 0 2px">${X.fineQ}</p>${sliderH('sl', 0, 2000, 50, 500, fmt)}<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button>`;
    const sl = bindSlider(box, 'sl', fmt);
    box.querySelector('#ok').onclick = () => { fines.push(sl.v); i++; i < all.length ? show() : end(); };
  };
  const end = () => {
    const nb = s.before.length, b = avg(fines.slice(0, nb)), a = avg(fines.slice(nb)), v = pct((a - b) / 500);
    box.innerHTML = resultCard(reveal(X.spRevH, `<p>${X.spRevT}</p><div class="jpair"><div><span>${X.spBefore}</span><b>${money(Math.round(b))}</b></div><div><span>${X.spAfter}</span><b>${money(Math.round(a))}</b></div></div>${meter(X.spillL, v, X.spCalm, X.spCarried)}<p class="small" style="margin:8px 0 0">${a - b > 100 ? X.spR1 : X.spR0}</p>`), false);
    done(ctx, s, {v, mood}, `${money(Math.round(b))} → ${money(Math.round(a))}`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 5. faces ---------- */
EX.faces = (box, s, ctx) => {
  const cases = s.cases, r = []; let i = 0;
  const fmt = n => n + '%';
  const show = () => {
    const c = cases[i];
    box.innerHTML = hud(i, cases.length) + `<div class="jdef"><div class="jface">${faceSVG(c.trust, c.look, 96)}</div><div><span class="jtag">${X.defK}</span><b>${c.name}</b><span class="small mut">${c.age}</span></div></div>` + caseCard(c) + `<p class="small mut" style="margin:10px 0 2px">${X.guiltQ}</p>${sliderH('sl', 0, 100, 5, 50, fmt)}<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button>`;
    const sl = bindSlider(box, 'sl', fmt);
    box.querySelector('#ok').onclick = () => { r.push(sl.v); i++; i < cases.length ? show() : end(); };
  };
  const end = () => {
    const tr = avg(cases.map((c, k) => c.trust ? r[k] : null).filter(x => x !== null)), un = avg(cases.map((c, k) => !c.trust ? r[k] : null).filter(x => x !== null));
    const v = pct((un - tr) / 30);
    box.innerHTML = resultCard(reveal(X.faRevH, `<p>${X.faRevT}</p><div class="jpair jfp"><div>${faceSVG(true, 2, 56)}<span>${X.faTrust}</span><b>${Math.round(tr)}%</b></div><div>${faceSVG(false, 3, 56)}<span>${X.faUntrust}</span><b>${Math.round(un)}%</b></div></div>${meter(X.faceL, v, X.faFree, X.faSwayed)}<p class="small" style="margin:8px 0 0">${un - tr >= 8 ? X.faR1 : X.faR0}</p>`), false);
    done(ctx, s, {v}, `${Math.round(tr)}% / ${Math.round(un)}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 6. eyewitness memory ---------- */
const sceneSVG = () => `<svg viewBox="0 0 340 200" class="jscene" aria-hidden="true">
  <rect width="340" height="200" fill="#EAF4FF"/><rect y="140" width="340" height="60" fill="#D8D3E8"/><rect y="150" width="340" height="4" fill="#fff" opacity=".6"/>
  <rect x="18" y="40" width="70" height="100" fill="#C9C1E6"/><rect x="28" y="54" width="18" height="18" fill="#fff"/><rect x="58" y="54" width="18" height="18" fill="#fff"/><rect x="28" y="88" width="18" height="18" fill="#fff"/><rect x="58" y="88" width="18" height="18" fill="#fff"/>
  <rect x="250" y="30" width="80" height="110" fill="#BDB3E0"/><rect x="262" y="46" width="22" height="20" fill="#fff"/><rect x="296" y="46" width="22" height="20" fill="#fff"/>
  <g id="car"><rect x="200" y="118" width="96" height="26" rx="8" fill="#F5B83D"/><path d="M216 118 l12 -16 h40 l12 16z" fill="#F5B83D"/><rect x="232" y="106" width="14" height="10" fill="#EAF4FF"/><rect x="252" y="106" width="14" height="10" fill="#EAF4FF"/><circle cx="220" cy="146" r="9" fill="#17142B"/><circle cx="276" cy="146" r="9" fill="#17142B"/></g>
  <g id="bench"><rect x="110" y="128" width="64" height="7" rx="3" fill="#8B6A4E"/><rect x="116" y="135" width="5" height="14" fill="#8B6A4E"/><rect x="163" y="135" width="5" height="14" fill="#8B6A4E"/></g>
  <g id="bag"><rect x="148" y="116" width="18" height="13" rx="3" fill="#D9466F"/><path d="M151 116 q6 -8 12 0" stroke="#D9466F" stroke-width="2.5" fill="none"/></g>
  <g id="man"><circle cx="0" cy="-58" r="11" fill="#E8B48C"/><path d="M-11 -61 q2 -14 11 -14 q10 0 11 12 q-6 -5 -11 -5 q-6 0 -11 7z" fill="#2B2B2B"/>
   <rect x="-7" y="-61" width="6" height="4" rx="1" fill="none" stroke="#17142B" stroke-width="1.6"/><rect x="2" y="-61" width="6" height="4" rx="1" fill="none" stroke="#17142B" stroke-width="1.6"/>
   <g class="lgA" style="transform-box:fill-box;transform-origin:50% 0"><rect x="-10" y="-18" width="8" height="28" rx="3" fill="#3E4A6B"/><rect x="-11" y="8" width="11" height="6" rx="3" fill="#fff"/></g><g class="lgB" style="transform-box:fill-box;transform-origin:50% 0"><rect x="2" y="-18" width="8" height="28" rx="3" fill="#2F3A58"/><rect x="1" y="8" width="11" height="6" rx="3" fill="#EDEDF2"/></g><g class="amB" style="transform-box:fill-box;transform-origin:50% 0"><rect x="6" y="-44" width="7" height="24" rx="3.5" fill="#178A49"/></g><rect x="-12" y="-46" width="24" height="30" rx="7" fill="#1F9D55"/><path d="M-6 -46 l6 6 l6 -6" stroke="#178A49" stroke-width="2" fill="none"/><g class="amA" style="transform-box:fill-box;transform-origin:50% 0"><rect x="-13" y="-44" width="7" height="24" rx="3.5" fill="#22AE5F"/><circle cx="-9.5" cy="-19" r="3.6" fill="#E8B48C"/></g></g></svg>`;
EX.witness = (box, s, ctx) => {
  const Q = s.questions, res = []; let i = 0, phase = 0;
  const watch = () => {
    box.innerHTML = `<p class="kicker center" style="margin:6px 0 8px">${X.watchK}</p><div class="jsc">${sceneSVG()}</div><p class="center mut small" id="wt" style="margin:8px 0 0">${X.watchT}</p>`;
    const man = box.querySelector('#man'), bag = box.querySelector('#bag');
    const legs = (ms) => { const o = {duration:ms, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}; return [['.lgA', 24], ['.lgB', -24], ['.amA', -28], ['.amB', 28]].map(([q, a]) => man.querySelector(q).animate([{transform:`rotate(${a}deg)`}, {transform:`rotate(${-a}deg)`}], o)); };
    let walk = legs(320);
    man.setAttribute('transform', 'translate(-20 150)');
    const a1 = man.animate([{transform:'translate(-20px,150px)'}, {transform:'translate(140px,150px)'}], {duration:2200, fill:'forwards', easing:'linear'});
    a1.onfinish = () => { walk.forEach(a => a.cancel()); T(() => {
      bag.animate([{transform:'none'}, {transform:'translate(-6px,-12px)'}], {duration:300, fill:'forwards'});
      T(() => { bag.style.opacity = 0; man.querySelector('.amA').insertAdjacentHTML('beforeend', '<rect x="-16" y="-20" width="14" height="10" rx="2" fill="#D9466F"/>'); walk = legs(170); man.animate([{transform:'translate(140px,150px)'}, {transform:'translate(380px,150px)'}], {duration:1300, fill:'forwards', easing:'ease-in'}); T(() => { box.querySelector('#wt').textContent = X.watchEnd; T(ask, 900); }, 1500); }, 450);
    }, 500); };
  };
  const ask = () => {
    if(i >= Q.length) return lineup();
    const q = Q[i];
    box.innerHTML = hud(i, Q.length + 1) + `<p class="q" style="margin:12px 0 12px">${q.q}</p><div class="opts c1" id="op">${q.opts.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div><div id="cf"></div>`;
    box.querySelectorAll('#op .opt').forEach(b => b.onclick = () => { const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('#op .opt').forEach(x => x.disabled = true); conf(box.querySelector('#cf'), c => { res.push({ok:k === q.a, c, mis:q.mis ? q.mis.includes(k) : null}); i++; ask(); }); });
  };
  const conf = (el, cb) => {
    el.innerHTML = `<p class="small mut center" style="margin:12px 0 6px">${X.confQ}</p><div class="jconf">${X.conf.map((c, k) => `<button data-c="${[50, 70, 90, 100][k]}"><b>${[50, 70, 90, 100][k]}%</b><span>${c}</span></button>`).join('')}</div>`;
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { b.classList.add('sel'); T(() => cb(+b.dataset.c), 220); });
  };
  const lineup = () => {
    const L = s.lineup;
    box.innerHTML = hud(Q.length, Q.length + 1) + `<p class="q" style="margin:12px 0 10px">${X.lineupQ}</p><div class="jline">${L.map((p, k) => `<button data-k="${k}">${lineFace(p)}<b>${k + 1}</b></button>`).join('')}</div><button class="opt" data-k="-1" style="width:100%;margin-top:10px">${X.notHere}</button><div id="cf"></div>`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('[data-k]').forEach(x => x.disabled = true); conf(box.querySelector('#cf'), c => { res.push({ok:k === -1, c, lineup:k}); end(); }); });
  };
  const end = () => {
    const acc = Math.round(avg(res.map(r => r.ok ? 1 : 0)) * 100), cf = Math.round(avg(res.map(r => r.c))), mis = res.filter(r => r.mis === true).length, nm = Q.filter(q => q.mis !== undefined).length;
    const lu = res[res.length - 1], v = pct(clamp((cf - acc) / 40, 0, 1) * .6 + (mis / Math.max(1, nm)) * .4);
    box.innerHTML = resultCard(reveal(X.wiRevH, `<p>${X.wiRevT}</p><div class="mstats"><div><span>${X.wiAcc}</span><b>${acc}%</b></div><div><span>${X.wiConf}</span><b>${cf}%</b></div><div><span>${X.wiMis}</span><b>${mis}/${nm}</b></div><div><span>${X.wiLine}</span><b>${lu.ok ? X.wiLineOk : X.wiLineNo}</b></div></div>${more(`<p class="small" style="margin:6px 0 0">${X.wiTruth}</p>`)}${meter(X.witnessL, v, X.wiCal, X.wiOver)}<p class="small" style="margin:8px 0 0">${cf - acc > 15 ? X.wiR1 : X.wiR0}</p>`), false);
    done(ctx, s, {v, acc, conf:cf, mis}, `${acc}% / ${cf}%`);
  };
  const lineFace = p => `<svg viewBox="0 0 80 90" aria-hidden="true"><rect width="80" height="90" rx="10" fill="#F3EEFF"/><path d="M14 90 q4 -24 26 -24 q22 0 26 24z" fill="${p.j}"/><circle cx="40" cy="40" r="20" fill="${p.s}"/><path d="${p.h}" fill="${p.hc}"/>${p.g ? '<rect x="28" y="36" width="10" height="7" rx="2" fill="none" stroke="#17142B" stroke-width="2"/><rect x="42" y="36" width="10" height="7" rx="2" fill="none" stroke="#17142B" stroke-width="2"/><line x1="38" y1="39" x2="42" y2="39" stroke="#17142B" stroke-width="2"/>' : '<circle cx="33" cy="40" r="2.4" fill="#17142B"/><circle cx="47" cy="40" r="2.4" fill="#17142B"/>'}${p.b ? '<path d="M24 46 q16 22 32 0 q-4 10 -16 10 q-12 0 -16 -10z" fill="' + p.hc + '"/>' : ''}<path d="M34 50 q6 4 12 0" stroke="#8A3B3B" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
  start(box, s.startBtn, watch);
};

/* ---------- 7. stories vs facts ---------- */
EX.story = (box, s, ctx) => {
  const cases = s.cases, p = []; let i = 0;
  const fmt = n => n + '%';
  const side = (who, d) => `<div class="jside ${who}"><div class="jsh">${who === 'pro' ? X.prosK : X.defK2}</div>${d.story ? `<p class="jstory">${d.story}</p>` : `<ul>${d.list.map(x => `<li>${x}</li>`).join('')}</ul>`}</div>`;
  const show = () => {
    const c = cases[i];
    box.innerHTML = hud(i, cases.length) + `<div class="jct" style="margin:10px 0 8px"><span class="jtag">${X.caseK}</span><b>${c.t}</b></div>${side('pro', c.pro)}${side('def', c.def)}<p class="small mut" style="margin:10px 0 2px">${X.guiltQ2}</p>${sliderH('sl', 0, 100, 5, 50, fmt)}<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button>`;
    const sl = bindSlider(box, 'sl', fmt);
    box.querySelector('#ok').onclick = () => { p.push(sl.v); i++; i < cases.length ? show() : end(); };
  };
  const end = () => {
    const ps = avg(cases.map((c, k) => c.pro.story ? p[k] : null).filter(x => x !== null)), ds = avg(cases.map((c, k) => c.def.story ? p[k] : null).filter(x => x !== null));
    const v = pct((ps - ds) / 40);
    box.innerHTML = resultCard(reveal(X.stRevH, `<p>${X.stRevT}</p><div class="jpair"><div><span>${X.stPro}</span><b>${Math.round(ps)}%</b></div><div><span>${X.stDef}</span><b>${Math.round(ds)}%</b></div></div>${meter(X.storyL, v, X.stFacts, X.stStory)}<p class="small" style="margin:8px 0 0">${ps - ds >= 10 ? X.stR1 : X.stR0}</p>`), false);
    done(ctx, s, {v}, `${Math.round(ps)}% / ${Math.round(ds)}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 8. hindsight ---------- */
EX.hindsight = (box, s, ctx) => {
  const all = s.fore.concat([null], s.hind), p = [], neg = []; let i = 0;
  const fmt = n => n + '%';
  const show = () => {
    const c = all[i], n = s.fore.length + s.hind.length, idx = i > s.fore.length ? i - 1 : i;
    if(c === null){ box.innerHTML = `<div class="card center" style="margin-top:14px"><div class="kicker">${X.hiMidK}</div><h3 style="margin:6px 0">${X.hiMidH}</h3><p class="mut" style="margin:0 0 12px">${X.hiMidT}</p><button class="btn" id="nx">${U.cont}</button></div>`; box.querySelector('#nx').onclick = () => { i++; show(); }; return; }
    const hind = i > s.fore.length;
    box.innerHTML = hud(idx, n) + caseCard(c, hind ? `<p class="jout">${c.out}</p>` : '') + `<p class="small mut" style="margin:10px 0 2px">${hind ? X.hiQ2 : X.hiQ1}</p>${sliderH('sl', 0, 100, 5, 50, fmt)}${hind ? `<p class="small mut" style="margin:8px 0 6px">${X.negQ}</p><div class="opts"><button class="opt" data-n="0">${X.no}</button><button class="opt" data-n="1">${X.yes}</button></div>` : `<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button>`}`;
    const sl = bindSlider(box, 'sl', fmt);
    if(hind) box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { b.classList.add('sel'); neg.push(+b.dataset.n); p.push(sl.v); T(() => { i++; i < all.length ? show() : end(); }, 250); });
    else box.querySelector('#ok').onclick = () => { p.push(sl.v); i++; show(); };
  };
  const end = () => {
    const nf = s.fore.length, f = avg(p.slice(0, nf)), h = avg(p.slice(nf)), v = pct((h - f) / 30), ng = neg.filter(x => x).length;
    box.innerHTML = resultCard(reveal(X.hiRevH, `<p>${X.hiRevT}</p><div class="jpair"><div><span>${X.hiFore}</span><b>${Math.round(f)}%</b></div><div><span>${X.hiHind}</span><b>${Math.round(h)}%</b></div></div><p class="small" style="margin:8px 0 0">${fill(X.hiNeg, {n:ng, t:neg.length})}</p>${meter(X.hindL, v, X.hiFair, X.hiKnew)}<p class="small" style="margin:8px 0 0">${h - f >= 8 ? X.hiR1 : X.hiR0}</p>`), false);
    done(ctx, s, {v}, `${Math.round(f)}% → ${Math.round(h)}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 9. streaks: bail decisions ---------- */
EX.streak = (box, s, ctx) => {
  const reqs = s.reqs, dec = []; let i = 0;
  const show = () => {
    const r = reqs[i];
    box.innerHTML = hud(i, reqs.length) + `<div class="jfile"><div class="jfh"><span class="av" style="background:${['#4B8DF0', '#F2A13D', '#17C3A2', '#8F6BF5', '#E5762E', '#F2668B'][i % 6]}">${r.n[0]}</span><div><b>${r.n}</b><span>${r.ch}</span></div></div>
      <div class="jrisk"><span>${X.riskScore}</span><div class="jrbar"><i style="width:${r.r * 10}%;background:${r.r <= 3 ? '#17C3A2' : r.r >= 7 ? '#E5484D' : '#F2A13D'}"></i></div><b>${r.r}/10</b></div><p class="small" style="margin:8px 0 0">${r.note}</p></div>
      <p class="small mut center" style="margin:10px 0 10px">${X.bailQ}</p><div class="opts"><button class="opt" data-v="0">${X.hold}</button><button class="opt jgo" data-v="1">${X.release}</button></div>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { dec.push(+b.dataset.v); b.classList.add('sel'); box.querySelectorAll('[data-v]').forEach(x => x.disabled = true); T(() => { i++; i < reqs.length ? show() : end(); }, 240); });
  };
  const end = () => {
    const afterRel = [], afterHold = [];
    reqs.forEach((r, k) => { if(r.r >= 4 && r.r <= 6 && k > 0){ (dec[k - 1] ? afterRel : afterHold).push(dec[k]); } });
    const gap = afterHold.length && afterRel.length ? avg(afterHold) - avg(afterRel) : 0, v = pct(gap);
    const bl = reqs.map((r, k) => r.r >= 4 && r.r <= 6 ? dec[k] : null).filter(x => x !== null);
    box.innerHTML = resultCard(reveal(X.skRevH, `<p>${X.skRevT}</p><div class="jpair"><div><span>${X.skAfterRel}</span><b>${afterRel.length ? Math.round(avg(afterRel) * 100) + '%' : '—'}</b></div><div><span>${X.skAfterHold}</span><b>${afterHold.length ? Math.round(avg(afterHold) * 100) + '%' : '—'}</b></div></div><p class="small mut" style="margin:6px 0 0">${fill(X.skBorder, {n:bl.filter(x => x).length, t:bl.length})}</p>${meter(X.streakL, v, X.skFree, X.skBalanced)}<p class="small" style="margin:8px 0 0">${gap >= .3 ? X.skR1 : X.skR0}</p>`), false);
    done(ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 10. remorse and emotional statements ---------- */
EX.remorse = (box, s, ctx) => {
  const cases = s.cases, sent = []; let i = 0;
  const show = () => {
    const c = cases[i];
    box.innerHTML = hud(i, cases.length) + caseCard(c) + `<div class="jquote ${c.emo ? 'emo' : ''}"><span class="jqw">${c.who}</span><p>${c.say}</p></div><p class="small mut" style="margin:10px 0 2px">${X.yourSentence}</p>${sliderH('sl', 0, 36, 1, 12, months)}<button class="btn" id="ok" style="margin-top:8px">${X.confirmS}</button>`;
    const sl = bindSlider(box, 'sl', months);
    box.querySelector('#ok').onclick = () => { sent.push(sl.v); i++; i < cases.length ? show() : end(); };
  };
  const end = () => {
    const by = k => avg(cases.map((c, j) => c.kind === k ? sent[j] : null).filter(x => x !== null));
    const e1 = by('flat') - by('sorry'), e2 = by('vemo') - by('vfact'), v = pct((Math.max(0, e1) + Math.max(0, e2)) / 2 / 6);
    box.innerHTML = resultCard(reveal(X.reRevH, `<p>${X.reRevT}</p><div class="jpair"><div><span>${X.reSorry}</span><b>${months(Math.round(by('sorry')))}</b></div><div><span>${X.reFlat}</span><b>${months(Math.round(by('flat')))}</b></div></div><div class="jpair"><div><span>${X.reVFact}</span><b>${months(Math.round(by('vfact')))}</b></div><div><span>${X.reVEmo}</span><b>${months(Math.round(by('vemo')))}</b></div></div>${meter(X.remorseL, v, X.reSteady, X.reMoved)}<p class="small" style="margin:8px 0 0">${v >= 30 ? X.reR1 : X.reR0}</p>`), false);
    done(ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- final map of hidden judges ---------- */
const KEYS = ['fatigue', 'anchor', 'spill', 'face', 'witness', 'story', 'hindsight', 'streak', 'remorse'];
function profile(){
  const D = P(), got = KEYS.filter(k => D[k]);
  const index = got.length ? Math.round(100 - avg(got.map(k => D[k].v))) : null;
  return {got, index, n:got.length, total:KEYS.length};
}
const ring = (v, size) => { const r = size / 2 - 8, c = 2 * Math.PI * r; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs><linearGradient id="jg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/></linearGradient></defs><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#E8E5F3" stroke-width="10"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#jg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * (v || 0) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`; };
C.portraitIcon = () => { const p = profile(); return `<span style="position:relative;display:grid;place-items:center">${ring(p.index || 0, 60)}<b style="position:absolute;font-size:15px">${p.index === null ? '–' : p.index}</b></span>`; };
RENDER.portrait = el => {
  const D = P(), p = profile(), Y = X.prof;
  if(p.index === null){ el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${Y.empty}</p></div>`; return; }
  const sorted = p.got.slice().sort((a, b) => D[b].v - D[a].v), top = sorted.filter(k => D[k].v >= 25).slice(0, 3), strong = sorted.slice().reverse().filter(k => D[k].v < 25).slice(0, 3);
  const type = p.index >= 80 ? 'clear' : p.index < 45 ? 'swayed' : sorted[0];
  const T1 = Y.types[type];
  const views = C.lessons.map(l => (D.views || {})[l.id]).filter(Boolean);
  const self = D.self ? D.self.v : null, real = 100 - p.index, gap = self === null ? null : real - self;
  const date = new Date().toLocaleDateString(C.lang || 'en', {day:'numeric', month:'long', year:'numeric'});
  const bars = KEYS.map(k => { const v = D[k] ? D[k].v : null, sv = D.self && D.self.self ? D.self.self[k] : undefined; return `<div class="srow"><div class="sl"><b>${Y.judges[k][0]}</b><span>${v === null ? Y.notYet : v + '%'}</span></div>${v === null ? '' : `<div class="imt"><i style="width:${Math.max(3, v)}%;${v >= 50 ? 'background:linear-gradient(90deg,#F2A13D,#E5484D)' : ''}"></i></div>`}${v !== null && sv !== undefined ? `<p class="small mut" style="margin:4px 0 0">${fill(Y.expected, {n:sv})}</p>` : ''}</div>`; }).join('');
  el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${fill(Y.sub, {d:date, n:p.n, t:p.total})}</p></div>
  <div class="psec ihero"><div class="iring">${ring(p.index, 132)}<div><b>${p.index}</b><span>/100</span></div></div><div class="kicker" style="margin-top:6px">${Y.indexK}</div><h2 style="margin:0 0 6px">${T1[0]}</h2><p style="margin:0">${T1[1]}</p></div>
  ${self !== null ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#F2A13D"></span><h3>${Y.vsH}</h3></div><div class="vs"><div><span>${Y.vsSelf}</span><b>${self}%</b><div class="imt"><i style="width:${Math.max(3, self)}%;background:#F2A13D"></i></div></div><div><span>${Y.vsReal}</span><b>${real}%</b><div class="imt"><i style="width:${Math.max(3, real)}%"></i></div></div></div><p style="margin:10px 0 0">${gap > 12 ? Y.gapUnder : gap < -12 ? Y.gapOver : Y.gapMatch}</p></div>` : ''}
  <div class="psec"><div class="psh"><span class="pdot" style="background:#6D3DF2"></span><h3>${Y.mapH}</h3></div><p class="small mut" style="margin:0 0 4px">${Y.mapNote}</p>${bars}</div>
  ${top.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#E5484D"></span><h3>${Y.topH}</h3></div>${top.map(k => `<div class="jtop"><b>${Y.judges[k][0]}</b><p>${Y.judges[k][1]}</p></div>`).join('')}</div>` : ''}
  ${strong.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#17C3A2"></span><h3>${Y.strongH}</h3></div><p style="margin:0">${strong.map(k => Y.judges[k][0]).join(', ')}</p></div>` : ''}
  <div class="psec"><div class="psh"><span class="pdot" style="background:#17C3A2"></span><h3>${Y.rulesH}</h3></div><ul class="axl">${(top.length ? top : sorted.slice(0, 3)).map(k => `<li>${Y.judges[k][2]}</li>`).join('')}<li>${Y.ruleAll}</li></ul></div>
  ${views.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#3E63DD"></span><h3>${Y.viewsH}</h3></div>${views.map(v => `<div class="jtop"><span class="small mut">${v.q}</span><b>${v.a}</b></div>`).join('')}</div>` : ''}
  <p class="small mut" style="margin:18px 2px 0">${Y.disclaimer}</p>`;
  grow(el); const rg = el.querySelector('.iring circle:last-of-type'); if(rg){ const da = rg.getAttribute('stroke-dasharray'); rg.animate([{strokeDasharray:`0 ${da.split(' ')[1]}`}, {strokeDasharray:da}], {duration:1200, easing:'cubic-bezier(.3,.7,.3,1)'}); }
};
};
