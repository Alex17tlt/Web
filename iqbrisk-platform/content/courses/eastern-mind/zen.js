/* The Eastern Mind: hands-on exercises, animated Eastern sketches and the final "map of the Eastern mind".
   Loaded before engine.js; the engine calls COURSE_PLUGIN with its helpers. */
window.COURSE_PLUGIN = function(api){
'use strict';
const {EX, RENDER, C, U, save, T, clearT, fill, shuffle, rnd, startCard, resultCard} = api;
const X = C.x;
const P = () => api.st.portrait;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = v => Math.round(clamp(v, 0, 1) * 100);
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const hud = (i, n, extra) => `<div class="hud"><span>${fill(U.qOf, {n:i + 1, t:n})}</span>${extra || ''}</div><div class="pbar"><i style="width:${i / n * 100}%"></i></div>`;
const reveal = (title, body) => `<div class="reveal"><div class="kicker">${X.revealK}</div><h3>${title}</h3>${body}</div>`;
const meter = (label, v, lo, hi) => `<div class="imeter"><div class="iml"><span>${label}</span><b>${v}%</b></div><div class="imt"><i style="width:${Math.max(3, v)}%"></i></div>${lo ? `<div class="imx"><span>${lo}</span><span>${hi}</span></div>` : ''}</div>`;
const pair = (a, av, b, bv) => `<div class="jpair"><div><span>${a}</span><b>${av}</b></div><div><span>${b}</span><b>${bv}</b></div></div>`;
const grow = box => { if(reduced()) return; box.querySelectorAll('.imt i').forEach((b, k) => b.animate([{transform:'scaleX(0)'}, {transform:'none'}], {duration:900, delay:200 + k * 110, easing:'cubic-bezier(.3,.7,.3,1)', fill:'backwards'}));
  box.querySelectorAll('.jpair>div, .mstats>div').forEach((b, k) => b.animate([{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none'}], {duration:420, delay:80 + k * 90, easing:'ease-out', fill:'backwards'})); };
const done = (box, ctx, s, data, label) => { P()[s.save] = data; save(); grow(box); ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${label}</b>`}); };
const start = (box, txt, fn) => startCard(box, txt, () => { const sp = box.closest('.step'); if(sp) sp.classList.add('run'); window.scrollTo(0, 0); fn(); });
const live = (el, fn) => { const t0 = performance.now(); const tick = t => { if(!el.isConnected) return; if(fn((t - t0) / 1000) !== false) requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const shake = el => { if(!reduced()) el.animate([{transform:'translateX(0)'}, {transform:'translateX(-8px)'}, {transform:'translateX(8px)'}, {transform:'translateX(0)'}], {duration:280}); };
const O = (x, y) => `transform-box:view-box;transform-origin:${x}px ${y}px`;
const FONT = 'font-family="Manrope,system-ui,sans-serif" font-weight="800"';
/* pausable timer: does not count time while the app is hidden */
let hidden = false; document.addEventListener('visibilitychange', () => { hidden = document.hidden; });
const wait = (ms, alive) => new Promise(res => { let left = ms, last = performance.now(); const tick = t => { if(alive && !alive()) return; if(!hidden) left -= t - last; last = t; left <= 0 ? res() : requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
/* pointer -> SVG user units; getScreenCTM handles letterboxing when the svg box and viewBox ratios differ */
const pts = svg => (e) => { const m = svg.getScreenCTM(); if(!m) return {x:0, y:0}; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const r = p.matrixTransform(m.inverse()); return {x:r.x, y:r.y}; };

/* ---------- opinion questions (no right answer) ---------- */
RENDER.opinion = (el, s, ctx) => {
  const foot = document.getElementById('foot'); if(foot) foot.classList.add('off');
  const prev = (P().views || {})[ctx.lesson.id];
  el.innerHTML = `<div class="kicker">${X.opK}</div><p class="q">${s.q}</p><div class="opts jop">${s.opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div id="opr"></div>`;
  const pick = i => {
    el.querySelectorAll('.jop .opt').forEach((x, j) => { x.classList.toggle('sel', j === i); x.classList.toggle('dim', j !== i); });
    el.querySelector('#opr').innerHTML = `<div class="why jopr"><b>${X.opResp}</b><p>${s.resp[i]}</p></div>`;
    const v = P().views = P().views || {}; v[ctx.lesson.id] = {i, q:s.short, a:s.opts[i]}; save(); ctx.ready();
  };
  el.querySelectorAll('.jop .opt').forEach(b => b.onclick = () => pick(+b.dataset.i));
  if(prev && prev.i !== undefined && prev.q === s.short) pick(prev.i);
};

/* =====================================================================
   Eastern sketches: animated SVG illustrations for text steps
   ===================================================================== */
const INK = '#17142B', V = '#6D3DF2', M = '#17C3A2', RED = '#D9463C', GOLD = '#E0A526', PAPER = '#FBF7EF';
const VB = inner => `<svg viewBox="0 0 340 170" class="jart" aria-hidden="true"><defs><linearGradient id="zsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF2E4"/><stop offset="1" stop-color="#F6E9F2"/></linearGradient><linearGradient id="zwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE9E1"/><stop offset="1" stop-color="#7FCFC3"/></linearGradient><linearGradient id="zg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${V}"/><stop offset="1" stop-color="${M}"/></linearGradient><radialGradient id="zsun"><stop offset="0" stop-color="#F2685B"/><stop offset="1" stop-color="${RED}"/></radialGradient></defs>${inner}</svg>`;
const koiShape = (c, spot) => `<path d="M0 0 C10 -10 30 -10 42 -2 C46 0 46 2 42 4 C30 12 10 10 0 2 Z" fill="${c}"/><path d="M0 1 L-14 -9 Q-10 1 -14 11 Z" fill="${c}" opacity=".85"/><circle cx="20" cy="-2" r="4" fill="${spot}"/><circle cx="31" cy="2" r="3" fill="${spot}"/><circle cx="38" cy="-1" r="1.6" fill="${INK}"/>`;
const blossom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="4.2" ry="6.5" fill="#F7B6C8" transform="rotate(${a})"/>`).join('')}<circle r="2.6" fill="#E57A9B"/></g>`;
const JART = {
  enso: {svg: () => VB(`<rect width="340" height="170" fill="${PAPER}"/><path class="br" d="M170 30 C220 28 250 62 246 96 C242 132 206 150 168 146 C126 142 98 112 100 78 C102 50 128 34 158 32" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-dasharray="440" stroke-dashoffset="440"/><circle cx="270" cy="40" r="9" fill="${RED}" opacity=".9"/><text x="282" y="138" ${FONT} font-size="11" fill="#9A8E7A" letter-spacing="2">ENSŌ</text>`),
    run: el => { if(reduced()){ el.querySelector('.br').style.strokeDashoffset = 0; return; } el.querySelector('.br').animate([{strokeDashoffset:440}, {strokeDashoffset:0, offset:.45}, {strokeDashoffset:0, offset:.85}, {strokeDashoffset:-440}], {duration:5200, iterations:Infinity, easing:'ease-in-out'}); }},
  koi: {svg: () => VB(`<rect width="340" height="170" rx="0" fill="url(#zwater)"/>${[[60, 50], [250, 120], [150, 140]].map(([x, y], k) => `<g class="pad" style="${O(x, y)}"><ellipse cx="${x}" cy="${y}" rx="26" ry="12" fill="#3FA56B"/><path d="M${x} ${y} L${x + 24} ${y - 5}" stroke="#2F8455" stroke-width="2"/>${k === 1 ? blossom(x - 6, y - 4, .9) : ''}</g>`).join('')}
    <g class="k1">${koiShape('#F27A3D', '#fff')}</g><g class="k2">${koiShape('#FFFFFF', RED)}</g>${[0, 1, 2].map(k => `<circle class="rip" cx="${120 + k * 60}" cy="${70 + k * 20}" r="6" fill="none" stroke="#fff" stroke-width="1.5" style="${O(120 + k * 60, 70 + k * 20)}"/>`).join('')}`),
    run: el => { const k1 = el.querySelector('.k1'), k2 = el.querySelector('.k2'); el.querySelectorAll('.rip').forEach((r, k) => r.animate([{transform:'scale(.3)', opacity:.9}, {transform:'scale(3)', opacity:0}], {duration:2600, delay:k * 800, iterations:Infinity}));
      el.querySelectorAll('.pad').forEach((p, k) => p.animate([{transform:'rotate(-3deg)'}, {transform:'rotate(3deg)'}], {duration:3000 + k * 400, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}));
      live(el, t => { const a = t * .5, b = t * .42 + 2.2; const p = (ang, rx, ry, cx, cy) => [cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry, Math.atan2(Math.cos(ang) * ry, -Math.sin(ang) * rx) * 180 / Math.PI];
        const [x1, y1, r1] = p(a, 110, 45, 170, 85), [x2, y2, r2] = p(b, 80, 30, 170, 90); k1.setAttribute('transform', `translate(${x1} ${y1}) rotate(${r1}) scale(.9)`); k2.setAttribute('transform', `translate(${x2} ${y2}) rotate(${r2}) scale(.75)`); }); }},
  fuji: {svg: () => VB(`<rect width="340" height="170" fill="url(#zsky)"/><circle class="sun" cx="236" cy="60" r="26" fill="url(#zsun)"/><path d="M40 150 L150 52 Q170 40 190 52 L300 150 Z" fill="#7A86B8"/><path d="M128 72 L150 52 Q170 40 190 52 L212 72 Q200 78 190 70 Q180 80 170 72 Q158 82 148 72 Q138 80 128 72Z" fill="#fff"/>
    <g class="mist" opacity=".85"><rect x="-60" y="112" width="200" height="12" rx="6" fill="#fff"/><rect x="180" y="124" width="220" height="10" rx="5" fill="#fff"/></g><rect y="150" width="340" height="20" fill="#C9D4E8"/>${[[40, 60], [80, 48], [60, 74]].map(([x, y]) => `<path class="bird" d="M${x - 7} ${y} q7 -6 7 0 q0 -6 7 0" stroke="${INK}" stroke-width="2" fill="none" style="${O(x, y)}"/>`).join('')}`),
    run: el => { el.querySelector('.mist').animate([{transform:'translateX(-20px)'}, {transform:'translateX(30px)'}], {duration:7000, iterations:Infinity, direction:'alternate', easing:'ease-in-out'});
      el.querySelector('.sun').animate([{transform:'translateY(6px)'}, {transform:'translateY(-4px)'}], {duration:5000, iterations:Infinity, direction:'alternate', easing:'ease-in-out'});
      el.querySelectorAll('.bird').forEach((b, k) => b.animate([{transform:'translate(0,0) scaleY(1)'}, {transform:'translate(30px,-6px) scaleY(.5)'}, {transform:'translate(60px,0) scaleY(1)'}], {duration:6000 + k * 600, iterations:Infinity, direction:'alternate', easing:'ease-in-out'})); }},
  bamboo: {svg: () => VB(`<rect width="340" height="170" fill="#EEF6EA"/>${[[70, 0], [120, 1], [200, 2], [260, 3]].map(([x, k]) => `<g class="stalk" style="${O(x, 170)}"><rect x="${x - 6}" y="${10 + k * 8}" width="12" height="${160 - k * 8}" rx="6" fill="${['#5FAE62', '#4C9A57', '#6DBA6A', '#4F9E5A'][k]}"/>${[40, 80, 120].map(y => `<rect x="${x - 7}" y="${y + k * 4}" width="14" height="3" fill="#3B7D45"/>`).join('')}<path d="M${x} ${44 + k * 4} q22 -10 34 -2 q-18 8 -34 2z M${x} ${84 + k * 4} q-22 -10 -34 -2 q18 8 34 2z" fill="#6FB86E"/></g>`).join('')}
    <g class="pnd"><circle cx="300" cy="140" r="18" fill="#fff"/><circle cx="290" cy="128" r="6" fill="${INK}"/><circle cx="310" cy="128" r="6" fill="${INK}"/><circle cx="293" cy="139" r="4.5" fill="${INK}"/><circle cx="307" cy="139" r="4.5" fill="${INK}"/><circle cx="300" cy="146" r="2.5" fill="${INK}"/></g>`),
    run: el => el.querySelectorAll('.stalk').forEach((s, k) => s.animate([{transform:'rotate(-2deg)'}, {transform:'rotate(2.5deg)'}], {duration:2600 + k * 500, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}))},
  blossom: {svg: () => VB(`<rect width="340" height="170" fill="#FFF4F6"/><path d="M0 40 C60 50 100 30 140 60 C170 80 200 70 230 50 M140 60 C150 90 130 110 140 140 M230 50 C260 40 300 60 340 40" stroke="#5A4036" stroke-width="7" fill="none" stroke-linecap="round"/>${[[40, 42], [90, 40], [130, 55], [160, 74], [200, 62], [235, 48], [280, 52], [320, 44], [145, 100], [138, 128]].map(([x, y], k) => blossom(x, y, .9 + (k % 3) * .15)).join('')}
    ${[...Array(9)].map((_, k) => `<g class="pet" style="transform-box:fill-box;transform-origin:center"><ellipse cx="${30 + k * 36}" cy="0" rx="3.5" ry="5.5" fill="#F7B6C8"/></g>`).join('')}`),
    run: el => el.querySelectorAll('.pet').forEach((p, k) => p.animate([{transform:'translate(0,40px) rotate(0)', opacity:0}, {opacity:1, offset:.15}, {transform:`translate(${(k % 2 ? 1 : -1) * 30}px,180px) rotate(${k % 2 ? 300 : -300}deg)`, opacity:0}], {duration:5200 + k * 330, delay:k * 520, iterations:Infinity, easing:'ease-in'}))},
  garden: {svg: () => VB(`<rect width="340" height="170" fill="#EFE7D8"/>${[...Array(9)].map((_, k) => `<path class="rake" d="M0 ${18 + k * 17} C80 ${12 + k * 17} 160 ${24 + k * 17} 340 ${18 + k * 17}" stroke="#D6C8AE" stroke-width="2.5" fill="none" stroke-dasharray="340" stroke-dashoffset="340"/>`).join('')}
    ${[[110, 90, 30, 18], [230, 70, 22, 14], [270, 120, 14, 9]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 16}" ry="${ry + 11}" fill="none" stroke="#CDBD9F" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${rx + 8}" ry="${ry + 5}" fill="none" stroke="#CDBD9F" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8A8378"/><ellipse cx="${x - rx * .3}" cy="${y - ry * .35}" rx="${rx * .45}" ry="${ry * .3}" fill="#A59E92"/>`).join('')}`),
    run: el => el.querySelectorAll('.rake').forEach((r, k) => r.animate([{strokeDashoffset:340}, {strokeDashoffset:0, offset:.4}, {strokeDashoffset:0}], {duration:6000, delay:k * 140, iterations:Infinity, easing:'ease-in-out'}))},
  tea: {svg: () => VB(`<rect width="340" height="170" fill="${PAPER}"/><ellipse cx="170" cy="146" rx="80" ry="8" fill="#000" opacity=".06"/><path d="M112 92 h116 q-6 52 -58 52 q-52 0 -58 -52z" fill="#3E4A3F"/><ellipse cx="170" cy="92" rx="58" ry="10" fill="#7FB35A"/><ellipse cx="160" cy="90" rx="22" ry="3.5" fill="#A7CF7E"/>
    ${[0, 1, 2].map(k => `<path class="steam" d="M${150 + k * 20} 78 c-8 -10 8 -18 0 -28 c-8 -10 8 -18 0 -28" stroke="#BDB3A3" stroke-width="3" fill="none" stroke-linecap="round" opacity="0"/>`).join('')}<g transform="translate(262 120)"><rect x="-4" y="-40" width="8" height="40" rx="3" fill="#C9A66B"/><path d="M-10 -40 h20 l-3 -10 h-14z" fill="#B48A4B"/></g>`),
    run: el => el.querySelectorAll('.steam').forEach((s, k) => s.animate([{transform:'translateY(6px)', opacity:0}, {opacity:.85, offset:.4}, {transform:'translateY(-18px)', opacity:0}], {duration:3200, delay:k * 900, iterations:Infinity, easing:'ease-out'}))},
  lantern: {svg: () => VB(`<rect width="340" height="170" fill="#221C3A"/>${[...Array(18)].map((_, k) => `<circle class="star" cx="${(k * 53) % 340}" cy="${(k * 31) % 90 + 6}" r="1.4" fill="#fff"/>`).join('')}<circle cx="290" cy="34" r="16" fill="#F7E7B4"/>
    ${[[90, 92, 1], [170, 70, 1.25], [250, 100, .9]].map(([x, y, s], k) => `<g class="lan" style="${O(x, y - 40 * s)}"><line x1="${x}" y1="0" x2="${x}" y2="${y - 30 * s}" stroke="#7A6A55" stroke-width="2"/><ellipse class="glow" cx="${x}" cy="${y}" rx="${44 * s}" ry="${44 * s}" fill="#F2A13D" opacity=".18"/><rect x="${x - 22 * s}" y="${y - 30 * s}" width="${44 * s}" height="${60 * s}" rx="${20 * s}" fill="${RED}"/><path d="M${x - 22 * s} ${y - 10 * s} h${44 * s} M${x - 22 * s} ${y + 10 * s} h${44 * s}" stroke="#A8302A" stroke-width="2"/><rect x="${x - 12 * s}" y="${y - 34 * s}" width="${24 * s}" height="6" rx="2" fill="${INK}"/><rect x="${x - 12 * s}" y="${y + 28 * s}" width="${24 * s}" height="6" rx="2" fill="${INK}"/></g>`).join('')}`),
    run: el => { el.querySelectorAll('.lan').forEach((l, k) => l.animate([{transform:'rotate(-4deg)'}, {transform:'rotate(4deg)'}], {duration:2600 + k * 400, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}));
      el.querySelectorAll('.glow').forEach((g, k) => g.animate([{opacity:.1}, {opacity:.3}], {duration:1400 + k * 300, iterations:Infinity, direction:'alternate'}));
      el.querySelectorAll('.star').forEach((s, k) => s.animate([{opacity:.2}, {opacity:1}], {duration:900 + (k % 5) * 400, iterations:Infinity, direction:'alternate'})); }},
  torii: {svg: () => VB(`<rect width="340" height="170" fill="url(#zsky)"/><rect y="124" width="340" height="46" fill="url(#zwater)"/><g class="refl" opacity=".35" style="${O(170, 124)}"><rect x="110" y="124" width="12" height="40" fill="${RED}"/><rect x="218" y="124" width="12" height="40" fill="${RED}"/></g>
    <rect x="110" y="44" width="12" height="80" fill="${RED}"/><rect x="218" y="44" width="12" height="80" fill="${RED}"/><path d="M86 34 Q170 22 254 34 L250 44 Q170 34 90 44Z" fill="${INK}"/><rect x="98" y="56" width="144" height="9" fill="${RED}"/><rect x="164" y="44" width="12" height="14" fill="${RED}"/>
    <circle class="sun2" cx="170" cy="96" r="18" fill="url(#zsun)" opacity=".9"/><g class="wv">${[0, 1, 2].map(k => `<path d="M${-40 + k * 140} ${138 + (k % 2) * 12} q20 -6 40 0 t40 0 t40 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`).join('')}</g>`),
    run: el => { el.querySelector('.wv').animate([{transform:'translateX(0)'}, {transform:'translateX(40px)'}], {duration:4000, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}); el.querySelector('.refl').animate([{transform:'scaleX(1)'}, {transform:'scaleX(1.05) skewX(4deg)'}], {duration:1600, iterations:Infinity, direction:'alternate'}); el.querySelector('.sun2').animate([{transform:'translateY(14px)', opacity:.5}, {transform:'translateY(-6px)', opacity:1}], {duration:5000, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}); }},
  bonsai: {svg: () => VB(`<rect width="340" height="170" fill="#F3F5EC"/><path d="M130 150 h80 l-8 16 h-64z" fill="#6E5A4A"/><path d="M170 150 C168 120 150 112 158 92 C164 78 186 78 180 60" stroke="#6B4A33" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M160 98 C140 92 124 96 116 86" stroke="#6B4A33" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${[[112, 78, 26], [184, 52, 32], [214, 82, 22], [150, 66, 20]].map(([x, y, r]) => `<g class="cl" style="${O(x, y)}"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="#4F9A5A"/><ellipse cx="${x - r * .3}" cy="${y - r * .2}" rx="${r * .55}" ry="${r * .32}" fill="#6CBF6F"/></g>`).join('')}<g class="sc"><path d="M248 40 l14 14 M262 40 l-14 14" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="246" cy="58" r="4" fill="none" stroke="${INK}" stroke-width="2.5"/><circle cx="264" cy="58" r="4" fill="none" stroke="${INK}" stroke-width="2.5"/></g>`),
    run: el => { el.querySelectorAll('.cl').forEach((c, k) => c.animate([{transform:'scale(.92)'}, {transform:'scale(1.04)'}], {duration:2400 + k * 300, iterations:Infinity, direction:'alternate', easing:'ease-in-out'})); el.querySelector('.sc').animate([{transform:'translate(0,0)'}, {transform:'translate(-12px,8px)'}], {duration:1400, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}); }},
  bowl: {svg: () => VB(`<rect width="340" height="170" fill="${PAPER}"/><ellipse cx="170" cy="150" rx="86" ry="8" fill="#000" opacity=".06"/><path d="M90 70 h160 q-8 76 -80 76 q-72 0 -80 -76z" fill="#2F3A4A"/><ellipse cx="170" cy="70" rx="80" ry="14" fill="#465469"/>
    <path class="gold" d="M118 74 L132 96 L124 118 L146 138 M196 72 L190 98 L214 116 L204 134 M132 96 L168 104 L190 98" stroke="${GOLD}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="260" stroke-dashoffset="260"/>${[0, 1, 2, 3].map(k => `<circle class="glint" cx="${[132, 168, 214, 146][k]}" cy="${[96, 104, 116, 138][k]}" r="3" fill="#FFF3C4" opacity="0"/>`).join('')}`),
    run: el => { el.querySelector('.gold').animate([{strokeDashoffset:260}, {strokeDashoffset:0, offset:.5}, {strokeDashoffset:0}], {duration:5000, iterations:Infinity, easing:'ease-in-out'}); el.querySelectorAll('.glint').forEach((g, k) => g.animate([{opacity:0}, {opacity:0, offset:.5}, {opacity:1, offset:.6 + k * .05}, {opacity:0, offset:.9}], {duration:5000, iterations:Infinity})); }},
  mandala: {svg: () => VB(`<rect width="340" height="170" fill="#FFF8EC"/><g class="md" style="${O(170, 85)}">${[66, 50, 34, 18].map((r, i) => `<g>${[...Array(12)].map((_, k) => `<path d="M170 85 L${170 + Math.cos(k * Math.PI / 6) * r} ${85 + Math.sin(k * Math.PI / 6) * r} A${r} ${r} 0 0 1 ${170 + Math.cos((k + 1) * Math.PI / 6) * r} ${85 + Math.sin((k + 1) * Math.PI / 6) * r}Z" fill="${[RED, GOLD, M, V][(i + k) % 4]}" opacity="${.35 + i * .15}"/>`).join('')}</g>`).join('')}</g>
    ${[...Array(14)].map((_, k) => `<circle class="sand" cx="${170 + Math.cos(k) * 40}" cy="${85 + Math.sin(k * 1.3) * 40}" r="2.2" fill="${[RED, GOLD, M, V][k % 4]}"/>`).join('')}`),
    run: el => { el.querySelector('.md').animate([{transform:'rotate(0)'}, {transform:'rotate(360deg)'}], {duration:40000, iterations:Infinity}); el.querySelectorAll('.sand').forEach((s, k) => s.animate([{transform:'translate(0,0)', opacity:0}, {opacity:1, offset:.2}, {transform:`translate(${120 + k * 6}px,${-30 + k * 4}px)`, opacity:0}], {duration:3000, delay:k * 210, iterations:Infinity, easing:'ease-in'})); }},
  archer: {svg: () => VB(`<rect width="340" height="170" fill="#F5F0E6"/><rect y="138" width="340" height="32" fill="#E4D8C2"/><g transform="translate(286 92)"><circle r="34" fill="#fff" stroke="${INK}" stroke-width="3"/><circle r="22" fill="none" stroke="${INK}" stroke-width="8"/><circle r="8" fill="${INK}"/></g>
    <g transform="translate(62 90)"><path d="M0 -62 C26 -30 26 30 0 72" stroke="#7A4E2D" stroke-width="5" fill="none" stroke-linecap="round"/><path class="str" d="M0 -62 L0 72" stroke="${INK}" stroke-width="1.5"/><g class="arw"><path d="M0 2 H54" stroke="${INK}" stroke-width="2.5"/><path d="M54 2 l-8 -4 v8z" fill="${INK}"/><path d="M0 2 l-6 -5 M0 2 l-6 5" stroke="${RED}" stroke-width="2.5"/></g></g>`),
    run: el => { const a = el.querySelector('.arw'); if(reduced()) return; a.animate([{transform:'translateX(0)', opacity:1}, {transform:'translateX(0)', offset:.4}, {transform:'translateX(196px)', opacity:1, offset:.55}, {transform:'translateX(196px)', opacity:1, offset:.85}, {transform:'translateX(196px)', opacity:0}], {duration:3600, iterations:Infinity, easing:'ease-in'}); }},
  water: {svg: () => VB(`<rect width="340" height="170" fill="#EAF6F6"/><path d="M0 130 C60 120 100 140 160 128 C220 116 260 138 340 126 V170 H0Z" fill="#8FD3CB"/><g class="rock"><path d="M150 132 C150 108 190 104 196 128 C200 140 150 144 150 132Z" fill="#8A8378"/></g>
    ${[0, 1, 2, 3].map(k => `<path class="flow" d="M0 ${116 + k * 8} C80 ${110 + k * 8} 120 ${100 + k * 6} 170 ${104 + k * 6} C220 ${100 + k * 6} 260 ${112 + k * 8} 340 ${116 + k * 8}" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="20 14" opacity=".8"/>`).join('')}<text x="40" y="48" ${FONT} font-size="12" fill="#5B8F8A" letter-spacing="1">${X.artWater}</text>`),
    run: el => el.querySelectorAll('.flow').forEach((f, k) => f.animate([{strokeDashoffset:68}, {strokeDashoffset:0}], {duration:1600 + k * 300, iterations:Infinity}))}
};
const textR = RENDER.text;
RENDER.text = (el, s, ctx) => { textR(el, s.zart ? Object.assign({}, s, {art:null}) : s, ctx); if(s.zart){ const A = JART[s.zart]; el.insertAdjacentHTML('afterbegin', `<div class="art zart">${A.svg()}</div>`); if(!reduced()) A.run(el.querySelector('.art')); } };

/* =====================================================================
   1. Two ways of seeing: aquarium + framed line
   ===================================================================== */
const aquariumSVG = () => `<svg viewBox="0 0 340 220" class="zaq" aria-hidden="true"><defs><linearGradient id="aqw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FDCD2"/><stop offset="1" stop-color="#3E9C93"/></linearGradient></defs>
  <rect width="340" height="220" fill="url(#aqw)"/><path d="M0 196 C80 186 140 200 210 192 C270 186 310 196 340 190 V220 H0Z" fill="#D9C39A"/>
  <g class="pl" style="${O(70, 196)}"><path d="M70 196 C60 170 80 150 66 126 C56 108 74 92 68 76" stroke="#2F8455" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M70 170 q-18 -8 -22 -20 M68 134 q16 -6 20 -18" stroke="#3FA56B" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  <g class="pl" style="${O(282, 196)}"><path d="M282 196 C292 172 274 156 286 132 C296 112 280 100 288 84" stroke="#2F8455" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M284 160 q18 -6 22 -18" stroke="#3FA56B" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  <ellipse cx="150" cy="194" rx="30" ry="14" fill="#6E7A82"/><ellipse cx="236" cy="196" rx="20" ry="10" fill="#7E8A92"/>
  <g id="snail"><path d="M0 0 q0 -12 12 -12 q12 0 12 10 q0 8 -9 8 q-8 0 -8 -6 q0 -5 5 -5" fill="#E3B26A" stroke="#9A6E2E" stroke-width="2"/><path d="M-10 2 h34" stroke="#C99A5A" stroke-width="5" stroke-linecap="round"/><path d="M-8 -2 l-4 -8 M-6 -2 l-1 -9" stroke="#C99A5A" stroke-width="2"/></g>
  <g id="frog"><ellipse cx="0" cy="0" rx="12" ry="8" fill="#5FAE62"/><circle cx="-6" cy="-7" r="4" fill="#5FAE62"/><circle cx="6" cy="-7" r="4" fill="#5FAE62"/><circle cx="-6" cy="-7" r="1.6" fill="${INK}"/><circle cx="6" cy="-7" r="1.6" fill="${INK}"/></g>
  ${[0, 1, 2].map(k => `<g class="sm" id="s${k}"><path d="M0 0 C5 -5 15 -5 20 0 C15 5 5 5 0 0Z M0 0 l-7 -5 v10z" fill="#4C7BF4"/><circle cx="15" cy="-1" r="1.2" fill="${INK}"/></g>`).join('')}
  <g id="big"><path d="M0 0 C14 -18 50 -20 70 -4 C76 0 76 4 70 8 C50 24 14 22 0 6 Z" fill="#F27A3D"/><path d="M0 3 L-22 -14 Q-16 3 -22 20 Z" fill="#E5682C"/><path d="M30 -14 q10 -10 20 -2" stroke="#E5682C" stroke-width="5" fill="none"/><circle cx="58" cy="0" r="3.2" fill="${INK}"/></g>
  ${[...Array(7)].map((_, k) => `<circle class="bub" cx="${40 + k * 44}" cy="210" r="${2 + k % 3}" fill="none" stroke="#fff" stroke-width="1.5"/>`).join('')}</svg>`;
EX.aquarium = (box, s, ctx) => {
  const R = {first:null, bg:[], fg:[], abs:null, rel:null};
  const watch = () => {
    box.innerHTML = `<p class="kicker center" style="margin:4px 0 8px">${X.aqWatch}</p><div class="zscene">${aquariumSVG()}</div><div class="zbar"><i id="tb"></i></div>`;
    const svg = box.querySelector('svg'), big = svg.querySelector('#big'), sn = svg.querySelector('#snail'), fr = svg.querySelector('#frog'), sm = [0, 1, 2].map(k => svg.querySelector('#s' + k)), id = Date.now(); box.dataset.run = id;
    svg.querySelectorAll('.pl').forEach((p, k) => p.animate([{transform:'rotate(-4deg)'}, {transform:'rotate(4deg)'}], {duration:1800 + k * 400, iterations:Infinity, direction:'alternate', easing:'ease-in-out'}));
    svg.querySelectorAll('.bub').forEach((b, k) => b.animate([{transform:'translateY(0)', opacity:0}, {opacity:1, offset:.1}, {transform:'translateY(-220px)', opacity:0}], {duration:3200 + k * 300, delay:k * 400, iterations:Infinity}));
    const D = 9000; box.querySelector('#tb').animate([{transform:'scaleX(1)'}, {transform:'scaleX(0)'}], {duration:D, fill:'forwards', easing:'linear'});
    live(svg, t => { const p = Math.min(1, t * 1000 / D);
      const bx = p < .7 ? 30 + p / .7 * 210 : 240 - (p - .7) / .3 * 120, flip = p >= .7; big.setAttribute('transform', `translate(${bx} ${92 + Math.sin(t * 2) * 8}) ${flip ? 'scale(-1 1)' : ''}`);
      sm.forEach((f, k) => f.setAttribute('transform', `translate(${(260 - ((t * 32 + k * 90) % 320))} ${46 + k * 22 + Math.sin(t * 3 + k) * 4}) scale(-1 1)`));
      sn.setAttribute('transform', `translate(${136 + t * 1.6} 180)`); fr.setAttribute('transform', `translate(236 ${183 - Math.abs(Math.sin(t * 1.4)) * 4})`);
      if(p >= 1){ wait(300).then(first); return false; } });
  };
  const first = () => {
    box.innerHTML = `<p class="q" style="margin:8px 0 12px">${X.aqFirst}</p><div class="opts c1">${X.aqFirstOpts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { R.first = +b.dataset.i; b.classList.add('sel'); T(() => quiz(0), 260); });
  };
  const Q = s.questions;
  const quiz = n => {
    if(n >= Q.length) return frame(0);
    const q = Q[n];
    box.innerHTML = hud(n, Q.length + 2) + `<p class="q" style="margin:12px 0 12px">${q.q}</p><div class="opts ${q.opts.length > 2 ? 'c1' : ''}">${q.opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const ok = +b.dataset.i === q.a ? 1 : 0; R[q.kind].push(ok); b.classList.add('sel'); box.querySelectorAll('[data-i]').forEach(x => x.disabled = true); T(() => quiz(n + 1), 260); });
  };
  /* framed-line task: first frame 100, line 40; second frame different size */
  const frame = n => {
    const isAbs = n === 0, F1 = 100, L1 = 40, F2 = isAbs ? 150 : 64;
    box.innerHTML = hud(Q.length + n, Q.length + 2) + `<p class="q" style="margin:10px 0 4px">${isAbs ? X.flAbsQ : X.flRelQ}</p><p class="small mut" style="margin:0 0 6px">${isAbs ? X.flAbsH : X.flRelH}</p>
      <div class="zframes"><svg viewBox="0 0 340 186" id="fr"><g transform="translate(20 10)"><rect width="${F1}" height="${F1}" fill="#fff" stroke="${INK}" stroke-width="3"/><line x1="${F1 / 2}" y1="0" x2="${F1 / 2}" y2="${L1}" stroke="${V}" stroke-width="5"/><text x="${F1 / 2}" y="${F1 + 22}" text-anchor="middle" ${FONT} font-size="12" fill="#6E6A85">${X.flA}</text></g>
      <g transform="translate(${isAbs ? 160 : 200} ${10 + (150 - F2) / 2})"><rect width="${F2}" height="${F2}" fill="#fff" stroke="${INK}" stroke-width="3"/><line id="ln" x1="${F2 / 2}" y1="0" x2="${F2 / 2}" y2="10" stroke="${M}" stroke-width="5"/><text x="${F2 / 2}" y="${F2 + 22}" text-anchor="middle" ${FONT} font-size="12" fill="#6E6A85">${X.flB}</text></g></svg></div>
      <input type="range" class="crange jr" id="sl" min="2" max="${F2}" step="1" value="10"><button class="btn" id="ok" style="margin-top:10px">${X.confirm}</button>`;
    const sl = box.querySelector('#sl'), ln = box.querySelector('#ln'); const paint = () => { ln.setAttribute('y2', sl.value); sl.style.setProperty('--v', (sl.value - 2) / (F2 - 2) * 100 + '%'); }; sl.oninput = paint; paint();
    box.querySelector('#ok').onclick = () => { const v = +sl.value, want = isAbs ? L1 : L1 / F1 * F2, err = Math.abs(v - want) / want; if(isAbs) R.abs = clamp(1 - err, 0, 1); else R.rel = clamp(1 - err, 0, 1); n === 0 ? frame(1) : end(); };
  };
  const end = () => {
    const bg = avg(R.bg), fg = avg(R.fg), firstH = R.first === 0 ? 0 : R.first === 1 ? .7 : 1;
    const v = pct(firstH * .3 + clamp((bg - fg + 1) / 2, 0, 1) * .4 + clamp((R.rel - R.abs + 1) / 2, 0, 1) * .3);
    box.innerHTML = resultCard(reveal(X.aqRevH, `<p>${X.aqRevT}</p>${pair(X.aqFg, Math.round(fg * 100) + '%', X.aqBg, Math.round(bg * 100) + '%')}${pair(X.flAbsR, Math.round(R.abs * 100) + '%', X.flRelR, Math.round(R.rel * 100) + '%')}${meter(X.seeingL, v, X.analytic, X.holistic)}<p class="small" style="margin:8px 0 0">${v >= 60 ? X.aqR2 : v <= 40 ? X.aqR0 : X.aqR1}</p>`), false);
    done(box, ctx, s, {v}, v >= 60 ? X.holistic : v <= 40 ? X.analytic : X.balanced);
  };
  start(box, s.startBtn, watch);
};

/* =====================================================================
   2. Beginner's mind: Luchins water jars
   ===================================================================== */
EX.jars = (box, s, ctx) => {
  const probs = s.problems, res = []; let n = 0;
  const show = () => {
    const [A, B, Cc, goal] = probs[n], cap = {A, B, C:Cc}, terms = []; let wrong = 0; const t0 = performance.now();
    const mx = Math.max(A, B, Cc);
    box.innerHTML = hud(n, probs.length) + `<p class="q" style="margin:10px 0 2px">${fill(X.jarQ, {g:goal})}</p><p class="small mut" style="margin:0 0 6px">${n === 0 ? X.jarHint0 : X.jarHint}</p>
      <div class="zjars">${['A', 'B', 'C'].map(k => `<div class="zjar"><svg viewBox="0 0 60 120"><path d="M10 14 h40 v94 q0 8 -8 8 h-24 q-8 0 -8 -8z" fill="#fff" stroke="#9B88D9" stroke-width="3"/><rect x="12" y="${116 - cap[k] / mx * 100}" width="36" height="${cap[k] / mx * 100 - 2}" rx="4" fill="#BFE5FC"/></svg><b>${k}</b><span>${cap[k]} ${X.unit}</span></div>`).join('')}<div class="zjar goal"><svg viewBox="0 0 60 120"><path d="M10 14 h40 v94 q0 8 -8 8 h-24 q-8 0 -8 -8z" fill="#F1ECFF" stroke="${V}" stroke-width="3" stroke-dasharray="5 4"/><rect id="lvl" x="12" y="114" width="36" height="0" rx="4" fill="url(#zjg)"/><defs><linearGradient id="zjg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${M}"/><stop offset="1" stop-color="${V}"/></linearGradient></defs></svg><b>${X.goal}</b><span>${goal} ${X.unit}</span></div></div>
      <div class="zexpr" id="ex"><span class="mut">${X.jarEmpty}</span></div>
      <div class="zchips">${['A', 'B', 'C'].map(k => `<button class="zc" data-t="+${k}">+${k}</button><button class="zc m" data-t="-${k}">−${k}</button>`).join('')}</div>
      <div class="rbtns"><button class="btn ghost" id="clr">${X.clear}</button><button class="btn" id="chk">${X.check}</button></div><div class="center"><button class="link" id="skip" style="visibility:hidden">${X.skip}</button></div>`;
    const ex = box.querySelector('#ex'), lvl = box.querySelector('#lvl');
    const total = () => terms.reduce((s2, t) => s2 + (t[0] === '+' ? 1 : -1) * cap[t[1]], 0);
    const paint = () => { const tt = total(); ex.innerHTML = terms.length ? `<span>${terms.map((t, i) => (i ? (t[0] === '+' ? ' + ' : ' − ') : (t[0] === '-' ? '−' : '')) + t[1]).join('')}</span><b>= ${tt}</b>` : `<span class="mut">${X.jarEmpty}</span>`;
      const h = clamp(tt / mx * 100, 0, 100); lvl.style.transition = 'all .35s'; lvl.setAttribute('y', 114 - h); lvl.setAttribute('height', h); };
    box.querySelectorAll('.zc').forEach(b => b.onclick = () => { if(terms.length >= 8) return; terms.push(b.dataset.t); paint(); });
    box.querySelector('#clr').onclick = () => { terms.length = 0; paint(); };
    box.querySelector('#chk').onclick = () => { if(!terms.length) return; if(total() === goal){ res.push({ok:true, len:terms.length, ms:performance.now() - t0}); ok(); } else { wrong++; shake(ex); ex.classList.add('bad'); T(() => ex.classList.remove('bad'), 600); if(wrong >= 3) box.querySelector('#skip').style.visibility = 'visible'; } };
    box.querySelector('#skip').onclick = () => { res.push({ok:false, len:0}); n++; n < probs.length ? show() : end(); };
    const ok = () => { ex.classList.add('good'); box.querySelectorAll('button').forEach(b => b.disabled = true); T(() => { n++; n < probs.length ? show() : end(); }, 700); };
  };
  const end = () => {
    const crit = s.critical.map(i => res[i]), ext = res[s.extinction];
    const short = crit.filter(r => r.ok && r.len <= 2).length;
    const v = pct((short + (ext.ok ? 1 : 0)) / (crit.length + 1));
    box.innerHTML = resultCard(reveal(X.jarRevH, `<p>${X.jarRevT}</p>${pair(X.jarCrit, `${short}/${crit.length}`, X.jarExt, ext.ok ? X.solved : X.notSolved)}${meter(X.shoshinL, v, X.habit, X.fresh)}<p class="small" style="margin:8px 0 0">${v >= 67 ? X.jarR1 : X.jarR0}</p>`), false);
    done(box, ctx, s, {v}, `${short}/${crit.length}`);
  };
  start(box, s.startBtn, show);
};

/* =====================================================================
   3. Koan puzzles: tea cups and the stone triangle
   ===================================================================== */
EX.koan = (box, s, ctx) => {
  const R = {cups:0, stones:0};
  /* --- tea cups: make them alternate, touching only one cup --- */
  const cups = () => {
    let st = [1, 1, 1, 0, 0, 0], sel = null; const touched = new Set(); const t0 = performance.now();
    box.innerHTML = hud(0, 2) + `<p class="q" style="margin:10px 0 2px">${X.cupQ}</p><p class="small mut" style="margin:0 0 6px">${X.cupH}</p>
      <div class="zcups"><svg viewBox="0 0 340 150" id="cs"></svg></div><div class="zgoal"><span>${X.goal}</span>${[1, 0, 1, 0, 1, 0].map(f => `<i class="${f ? 'f' : ''}"></i>`).join('')}</div>
      <p class="small center" id="msg" style="min-height:20px;margin:8px 0">${X.cupTouched0}</p><div class="rbtns"><button class="btn ghost" id="rs">${X.reset}</button><button class="btn" id="gu" disabled>${X.next}</button></div>`;
    const svg = box.querySelector('#cs'), msg = box.querySelector('#msg'), gu = box.querySelector('#gu');
    const cupSVG = (i, f, on) => { const x = 30 + i * 56; return `<g class="cup${on ? ' on' : ''}" data-i="${i}" style="cursor:pointer"><rect x="${x - 26}" y="10" width="52" height="130" fill="transparent"/><ellipse cx="${x}" cy="128" rx="24" ry="5" fill="#000" opacity=".06"/><path d="M${x - 22} 70 h44 q-3 50 -22 54 q-19 -4 -22 -54z" fill="${on ? '#F1ECFF' : '#fff'}" stroke="${on ? V : '#C9BFEA'}" stroke-width="3"/>${f ? `<path d="M${x - 19} 78 h38 q-3 38 -19 42 q-16 -4 -19 -42z" fill="#7FB35A"/>` : ''}${f ? [0, 1].map(k => `<path class="stm" d="M${x - 6 + k * 12} 62 c-5 -6 5 -12 0 -18" stroke="#BDB3A3" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join('') : ''}<text x="${x}" y="146" text-anchor="middle" ${FONT} font-size="11" fill="#9A93B0">${i + 1}</text></g>`; };
    const draw = () => { svg.innerHTML = st.map((f, i) => cupSVG(i, f, sel === i)).join(''); if(!reduced()) svg.querySelectorAll('.stm').forEach((p, k) => p.animate([{transform:'translateY(4px)', opacity:0}, {opacity:.8, offset:.5}, {transform:'translateY(-8px)', opacity:0}], {duration:2400, delay:k * 300, iterations:Infinity})); bind(); };
    const goal = () => st.join('') === '101010' || st.join('') === '010101';
    const bind = () => svg.querySelectorAll('.cup').forEach(g => g.onclick = () => { const i = +g.dataset.i; if(gu.disabled === false) return;
      if(sel === null){ sel = i; draw(); return; } if(sel === i){ sel = null; draw(); return; }
      const a = sel; sel = null;
      if(st[a] && !st[i]){ st[a] = 0; st[i] = 1; touched.add(a); msg.textContent = fill(X.cupPoured, {a:a + 1, b:i + 1}); }
      else { [st[a], st[i]] = [st[i], st[a]]; touched.add(a); touched.add(i); msg.textContent = fill(X.cupSwapped, {a:a + 1, b:i + 1}); }
      draw(); msg.textContent += ' ' + fill(X.cupTouchedN, {n:touched.size});
      if(goal()){ const ins = touched.size === 1; R.cups = ins ? 1 : .4; R.cupsMs = performance.now() - t0; msg.innerHTML = `<b class="${ins ? 'okc' : ''}">${ins ? X.cupWin : fill(X.cupPart, {n:touched.size})}</b>`; gu.disabled = false; } });
    box.querySelector('#rs').onclick = () => { if(!gu.disabled) return; st = [1, 1, 1, 0, 0, 0]; sel = null; touched.clear(); msg.textContent = X.cupTouched0; draw(); };
    gu.onclick = stones; draw();
    T(() => { if(gu.disabled && box.isConnected && box.querySelector('#cs')){ msg.innerHTML = X.cupHint; } }, 50000);
  };
  /* --- stones: flip the triangle by moving three stones --- */
  const stones = () => {
    const d = 44, h = 38, X0 = 170, Y0 = 26; let moves = 0, drag = null; const t0 = performance.now();
    let occ = new Set(['0,0', '1,-1', '1,1', '2,-2', '2,0', '2,2', '3,-3', '3,-1', '3,1', '3,3']);
    const xy = (r, k) => [X0 + k * d / 2, Y0 + r * h];
    const lattice = []; for(let r = -1; r <= 4; r++) for(let k = -6; k <= 6; k++) if((r + k) % 2 === 0){ const [x, y] = xy(r, k); if(x > 14 && x < 326 && y > 4 && y < 190) lattice.push([r, k]); }
    const DOWN = [[0, -3], [0, -1], [0, 1], [0, 3], [1, -2], [1, 0], [1, 2], [2, -1], [2, 1], [3, 0]];
    const solved = () => { const o = [...occ].map(s2 => s2.split(',').map(Number)); const mr = Math.min(...o.map(p => p[0])), mk = Math.min(...o.filter(p => p[0] === mr).map(p => p[1])); const shape = new Set(o.map(([r, k]) => `${r - mr},${k - mk}`)); return DOWN.every(([r, k]) => shape.has(`${r},${k + 3}`)) && shape.size === 10; };
    box.innerHTML = hud(1, 2) + `<p class="q" style="margin:10px 0 2px">${X.stQ}</p><p class="small mut" style="margin:0 0 6px">${X.stH}</p><div class="zstones"><svg viewBox="0 0 340 206" id="st"></svg></div>
      <p class="small center" id="msg" style="min-height:20px;margin:8px 0">${fill(X.stMoves, {n:0})}</p><div class="rbtns"><button class="btn ghost" id="rs">${X.reset}</button><button class="btn" id="gu" disabled>${X.next}</button></div>`;
    const svg = box.querySelector('#st'), msg = box.querySelector('#msg'), gu = box.querySelector('#gu'), P2 = pts(svg);
    const draw = () => { svg.innerHTML = `<rect width="340" height="206" rx="16" fill="#EFE7D8"/>${[0, 1, 2, 3, 4, 5].map(k => `<path d="M0 ${20 + k * 34} C110 ${14 + k * 34} 230 ${26 + k * 34} 340 ${20 + k * 34}" stroke="#E2D6BF" stroke-width="2" fill="none"/>`).join('')}` + lattice.map(([r, k]) => { const [x, y] = xy(r, k); return `<circle cx="${x}" cy="${y}" r="3" fill="#D6C8AE"/>`; }).join('') + [...occ].map(s2 => { const [r, k] = s2.split(',').map(Number), [x, y] = xy(r, k); return `<g class="stn" data-p="${s2}"><ellipse cx="${x}" cy="${y + 3}" rx="16" ry="6" fill="#000" opacity=".1"/><circle cx="${x}" cy="${y}" r="16" fill="#7D776E"/><ellipse cx="${x - 5}" cy="${y - 5}" rx="7" ry="4.5" fill="#9C968C"/></g>`; }).join(''); };
    draw();
    let picked = null, downP = null;
    const free = p => { let best = null, bd = 900; lattice.forEach(([r, k]) => { const [x, y] = xy(r, k), dd = (x - p.x) ** 2 + (y - p.y) ** 2; if(dd < bd && !occ.has(`${r},${k}`)){ bd = dd; best = `${r},${k}`; } }); return best; };
    const after = () => { msg.textContent = fill(X.stMoves, {n:moves});
      if(solved()){ const ins = moves <= 3; R.stones = ins ? 1 : .4; msg.innerHTML = `<b class="${ins ? 'okc' : ''}">${ins ? X.stWin : fill(X.stPart, {n:moves})}</b>`; gu.disabled = false; }
      else if(moves === 3) msg.textContent += ' · ' + X.stThree; };
    svg.onpointerdown = e => { e.preventDefault(); if(!gu.disabled) return; const p = P2(e); downP = p;
      if(picked){ const near = [...occ].some(s2 => { const [r, k] = s2.split(',').map(Number), [x, y] = xy(r, k); return (x - p.x) ** 2 + (y - p.y) ** 2 < 576; }); if(!near){ const to = free(p); if(to){ occ.delete(picked); occ.add(to); moves++; } picked = null; draw(); after(); return; } picked = null; }
      let best = null, bd = 576; occ.forEach(s2 => { const [r, k] = s2.split(',').map(Number), [x, y] = xy(r, k), dd = (x - p.x) ** 2 + (y - p.y) ** 2; if(dd < bd){ bd = dd; best = s2; } }); if(!best) return; drag = best; svg.setPointerCapture(e.pointerId); const g = svg.querySelector(`[data-p="${best}"]`); g.classList.add('up'); };
    svg.onpointermove = e => { if(!drag) return; const p = P2(e), [r, k] = drag.split(',').map(Number), [x, y] = xy(r, k), g = svg.querySelector(`[data-p="${drag}"]`); g.setAttribute('transform', `translate(${p.x - x} ${p.y - y})`); };
    svg.onpointerup = e => { if(!drag) return; const p = P2(e), moved = downP && Math.hypot(p.x - downP.x, p.y - downP.y) > 8;
      if(!moved){ picked = drag; drag = null; draw(); const g = svg.querySelector(`[data-p="${picked}"]`); if(g) g.classList.add('up', 'pick'); return; }
      const best = free(p); if(best){ occ.delete(drag); occ.add(best); moves++; } drag = null; draw(); after(); };
    box.querySelector('#rs').onclick = () => { if(!gu.disabled) return; picked = null; occ = new Set(['0,0', '1,-1', '1,1', '2,-2', '2,0', '2,2', '3,-3', '3,-1', '3,1', '3,3']); moves = 0; draw(); msg.textContent = fill(X.stMoves, {n:0}); };
    gu.textContent = X.finish; gu.onclick = end;
    T(() => { if(gu.disabled && box.isConnected && box.querySelector('#st')) msg.innerHTML = X.stHint; }, 60000);
  };
  const end = () => {
    const v = pct((R.cups + R.stones) / 2);
    box.innerHTML = resultCard(reveal(X.koRevH, `<p>${X.koRevT}</p>${pair(X.koCups, R.cups === 1 ? X.koIns : R.cups ? X.koLong : X.notSolved, X.koStones, R.stones === 1 ? X.koIns : R.stones ? X.koLong : X.notSolved)}${meter(X.insightL, v, X.stuck, X.open)}<p class="small" style="margin:8px 0 0">${v >= 70 ? X.koR1 : X.koR0}</p>`), false);
    done(box, ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, cups);
};

/* =====================================================================
   4. Zazen: breathing with the ensō, mind-wandering probes
   ===================================================================== */
EX.breath = (box, s, ctx) => {
  const ROUNDS = s.rounds || 3, SEC = s.sec || 20, probes = []; let taps = 0, r = 0;
  const round = () => {
    let alive = true;
    box.innerHTML = hud(r, ROUNDS) + `<p class="small mut center" style="margin:6px 0 0">${X.brIntro}</p><div class="zbreath"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="104" fill="none" stroke="#EFE9FF" stroke-width="2"/><g id="en" style="transform-box:view-box;transform-origin:120px 120px"><path d="M120 40 C170 40 200 74 200 118 C200 164 166 200 120 200 C74 200 40 166 40 120 C40 84 62 56 96 44" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round" opacity=".9"/></g><circle id="dot" cx="120" cy="120" r="6" fill="${RED}"/></svg><p id="cue">${X.brIn}</p></div>
      <div class="zbar"><i id="tb"></i></div><button class="btn ghost" id="wd" style="margin-top:12px">${X.brWander}</button><p class="small mut center" id="wc" style="margin:6px 0 0">${fill(X.brTaps, {n:taps})}</p>`;
    const en = box.querySelector('#en'), cue = box.querySelector('#cue');
    box.querySelector('#tb').animate([{transform:'scaleX(1)'}, {transform:'scaleX(0)'}], {duration:SEC * 1000, fill:'forwards', easing:'linear'});
    box.querySelector('#wd').onclick = e => { taps++; box.querySelector('#wc').textContent = fill(X.brTaps, {n:taps}); if(!reduced()) e.currentTarget.animate([{transform:'scale(.96)'}, {transform:'none'}], {duration:200}); };
    live(en, t => { if(!alive) return false; const c = t % 10, sc = c < 4 ? .7 + ease(c / 4) * .35 : 1.05 - ease((c - 4) / 6) * .35; en.style.transform = `scale(${sc}) rotate(${t * 6}deg)`; const txt = c < 4 ? X.brIn : X.brOut; if(cue.textContent !== txt) cue.textContent = txt; });
    wait(SEC * 1000, () => box.isConnected).then(() => { alive = false; probe(); });
  };
  const probe = () => {
    box.innerHTML = `<div class="zbell"><svg viewBox="0 0 120 90"><path d="M30 70 Q30 30 60 26 Q90 30 90 70z" fill="${GOLD}"/><rect x="24" y="68" width="72" height="8" rx="4" fill="#B98A1C"/><circle class="ring" cx="60" cy="50" r="30" fill="none" stroke="${GOLD}" stroke-width="2" style="transform-box:fill-box;transform-origin:center"/></svg></div><p class="q center" style="margin:6px 0 12px">${X.brProbe}</p><div class="opts c1">${X.brProbeOpts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`;
    if(!reduced()) box.querySelector('.ring').animate([{transform:'scale(1)', opacity:1}, {transform:'scale(2.4)', opacity:0}], {duration:1400, iterations:2});
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { probes.push([1, .5, 0][+b.dataset.i]); b.classList.add('sel'); T(() => { r++; r < ROUNDS ? round() : end(); }, 260); });
  };
  const end = () => {
    const pres = avg(probes), v = pct(pres * .8 + Math.min(taps, 4) / 4 * .2);
    box.innerHTML = resultCard(reveal(X.brRevH, `<p>${X.brRevT}</p>${pair(X.brOnBreath, `${probes.filter(p => p === 1).length}/${probes.length}`, X.brNoticed, taps)}${meter(X.presenceL, v, X.wandering, X.present)}<p class="small" style="margin:8px 0 0">${v >= 65 ? X.brR1 : X.brR0}</p>`), false);
    done(box, ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, round);
};

/* =====================================================================
   5. Mushin: kyudo archery, thinking vs letting go
   ===================================================================== */
EX.archer = (box, s, ctx) => {
  const N = s.arrows || 4, score = {think:[], flow:[]}; let mode = 'think', k = 0;
  const intro = () => {
    box.innerHTML = `<div class="card center" style="margin-top:12px"><div class="kicker">${mode === 'think' ? X.arR1K : X.arR2K}</div><h3 style="margin:6px 0">${mode === 'think' ? X.arR1H : X.arR2H}</h3><p class="mut" style="margin:0 0 12px">${mode === 'think' ? X.arR1T : X.arR2T}</p><button class="btn" id="go">${X.arGo}</button></div>`;
    box.querySelector('#go').onclick = shot;
  };
  const shot = () => {
    let alive = true, off = 0; const sp = 1.6 + Math.random() * .8, ph = Math.random() * 6;
    box.innerHTML = hud(k, N, `<span class="zsc">${X.arScore}: <b>${score[mode].reduce((x, y) => x + y, 0)}</b></span>`) + `<div class="zrange"><svg viewBox="0 0 340 200" id="rg"><rect width="340" height="200" fill="#F5F0E6"/><rect y="168" width="340" height="32" fill="#E4D8C2"/>
      <g transform="translate(290 96)">${[44, 34, 24, 14, 6].map((r, i) => `<circle r="${r}" fill="${i % 2 ? '#fff' : INK}"/>`).join('')}<circle r="3" fill="${RED}"/></g>
      <g id="bw" transform="translate(56 96)"><path d="M0 -70 C26 -34 26 34 0 80" stroke="#7A4E2D" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M0 -70 L-10 5 L0 80" stroke="${INK}" stroke-width="1.5" fill="none"/><g id="ar"><path d="M-10 5 H60" stroke="${INK}" stroke-width="3"/><path d="M60 5 l-9 -4.5 v9z" fill="${INK}"/></g></g>
      <line id="aim" x1="80" y1="96" x2="290" y2="96" stroke="${mode === 'think' ? V : M}" stroke-width="1.5" stroke-dasharray="4 6" opacity="${mode === 'think' ? .9 : .25}"/>${mode === 'think' ? `<text id="num" x="170" y="24" text-anchor="middle" ${FONT} font-size="16" fill="${V}">0.0</text>` : ''}</svg></div>
      <button class="btn" id="rel" style="margin-top:12px">${X.arRelease}</button>`;
    const aim = box.querySelector('#aim'), bw = box.querySelector('#bw'), num = box.querySelector('#num');
    live(aim, t => { if(!alive) return false; off = Math.sin(t * sp + ph) * 40 + Math.sin(t * sp * 2.3 + ph) * 10; aim.setAttribute('y2', 96 + off); bw.setAttribute('transform', `translate(56 96) rotate(${off / 6})`); if(num) num.textContent = (off / 4).toFixed(1); });
    box.querySelector('#rel').onclick = async e => { if(!alive) return; alive = false; e.currentTarget.disabled = true;
      const miss = Math.abs(off), pts2 = miss < 6 ? 10 : miss < 14 ? 8 : miss < 24 ? 6 : miss < 34 ? 4 : miss < 44 ? 2 : 0; score[mode].push(pts2);
      const ar = box.querySelector('#ar'), sv = box.querySelector('#rg');
      if(!reduced()) await ar.animate([{transform:'translateX(0)'}, {transform:'translateX(-14px)', offset:.15}, {transform:`translateX(${230 - 0}px) translateY(${off * .1}px)`}], {duration:420, easing:'cubic-bezier(.5,0,.6,1)', fill:'forwards'}).finished;
      sv.insertAdjacentHTML('beforeend', `<g transform="translate(290 ${96 + off})"><circle r="4" fill="${RED}"/></g><text x="290" y="${off > 0 ? 170 : 34}" text-anchor="middle" ${FONT} font-size="18" fill="${pts2 >= 8 ? '#0E8C74' : pts2 ? V : RED}">${pts2 ? '+' + pts2 : X.arMiss}</text>`);
      await wait(700); k++; if(k < N) shot(); else if(mode === 'think'){ mode = 'flow'; k = 0; intro(); } else end(); };
  };
  const end = () => {
    const a = score.think.reduce((x, y) => x + y, 0), b = score.flow.reduce((x, y) => x + y, 0), v = pct(b / (N * 10) * .7 + (b >= a ? .3 : 0));
    box.innerHTML = resultCard(reveal(X.arRevH, `<p>${X.arRevT}</p>${pair(X.arThink, `${a}/${N * 10}`, X.arFlow, `${b}/${N * 10}`)}${meter(X.mushinL, v, X.control, X.flowW)}<p class="small" style="margin:8px 0 0">${b > a ? X.arR2 : b < a ? X.arR0 : X.arR1}</p>`), false);
    done(box, ctx, s, {v, think:a, flow:b}, `${a} → ${b}`);
  };
  start(box, s.startBtn, intro);
};

/* =====================================================================
   6. Wu wei: loosen the silk knot gently
   ===================================================================== */
EX.knot = (box, s, ctx) => {
  let prog = 0, ten = 0, spikes = 0, lastX = null, lastT = 0, done2 = false, spiking = false; const t0 = performance.now();
  const go = () => {
    box.innerHTML = `<p class="q" style="margin:8px 0 2px">${X.knQ}</p><p class="small mut" style="margin:0 0 8px">${X.knH}</p>
      <div class="zknot"><svg viewBox="0 0 340 170" id="kn"><rect width="340" height="170" rx="16" fill="${PAPER}"/><rect x="14" y="68" width="70" height="34" rx="10" fill="#7FA35A"/><rect x="256" y="68" width="70" height="34" rx="10" fill="#7FA35A"/><path d="M28 68 v34 M44 68 v34 M296 68 v34 M312 68 v34" stroke="#5E8442" stroke-width="2"/>
      <path id="th1" d="M84 85 C120 60 150 110 170 85" stroke="${RED}" stroke-width="5" fill="none" stroke-linecap="round"/><path id="th2" d="M170 85 C190 60 220 110 256 85" stroke="${RED}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g id="k" style="${O(170, 85)}"><circle cx="170" cy="85" r="18" fill="${RED}"/><path d="M158 80 q12 -12 24 0 M158 90 q12 12 24 0" stroke="#A8302A" stroke-width="3" fill="none"/></g><circle id="gl" cx="170" cy="85" r="30" fill="${RED}" opacity="0"/></svg></div>
      <div class="zmeters"><div><span>${X.knLoose}</span><div class="imt"><i id="pg" style="width:0%"></i></div></div><div><span>${X.knTension}</span><div class="imt ten"><i id="tn" style="width:0%"></i></div></div></div>
      <div class="ztrack" id="tr"><div class="zhandle" id="hd"><span>⇆</span></div></div><p class="small mut center" id="msg" style="margin:8px 0 0">${X.knStart}</p>`;
    const tr = box.querySelector('#tr'), hd = box.querySelector('#hd'), k = box.querySelector('#k'), gl = box.querySelector('#gl'), pg = box.querySelector('#pg'), tn = box.querySelector('#tn'), msg = box.querySelector('#msg'), th1 = box.querySelector('#th1'), th2 = box.querySelector('#th2');
    let dragging = false; const W = () => tr.getBoundingClientRect();
    const setH = f => { hd.style.left = `calc(${f * 100}% - ${f * 52}px)`; };
    tr.onpointerdown = e => { e.preventDefault(); if(done2) return; dragging = true; tr.setPointerCapture(e.pointerId); lastX = e.clientX; lastT = performance.now(); };
    tr.onpointermove = e => { if(!dragging || done2) return; const now = performance.now(), dx = Math.abs(e.clientX - lastX), dt = Math.max(16, now - lastT), sp2 = dx / dt * 1000 / W().width; lastX = e.clientX; lastT = now;
      const f = clamp((e.clientX - W().left - 26) / (W().width - 52), 0, 1); setH(f);
      if(sp2 > .9){ ten = Math.min(1, ten + .09); prog = Math.max(0, prog - .012); if(!spiking && ten > .7){ spikes++; spiking = true; msg.textContent = X.knTooFast; } }
      else { prog = Math.min(1, prog + dx / W().width * .38); ten = Math.max(0, ten - .02); if(ten < .4) spiking = false; if(msg.textContent === X.knTooFast && ten < .3) msg.textContent = X.knGood; }
      paint(); if(prog >= 1) finish(); };
    tr.onpointerup = () => { dragging = false; };
    const paint = () => { pg.style.width = prog * 100 + '%'; tn.style.width = ten * 100 + '%'; k.style.transform = `scale(${1 - prog * .75})`; gl.setAttribute('opacity', ten * .35); const c = 85 - 25 * (1 - prog) - 18 * ten; th1.setAttribute('d', `M84 85 C120 ${c} 150 ${170 - c} 170 85`); th2.setAttribute('d', `M170 85 C190 ${c} 220 ${170 - c} 256 85`); };
    live(tr, () => { if(done2) return false; if(!dragging && ten > 0){ ten = Math.max(0, ten - .01); paint(); } });
    const finish = () => { done2 = true; msg.innerHTML = `<b class="okc">${X.knDone}</b>`; if(!reduced()) box.querySelector('#kn').animate([{transform:'scale(1)'}, {transform:'scale(1.03)'}, {transform:'none'}], {duration:500}); T(end, 900); };
  };
  const end = () => {
    const sec = Math.round((performance.now() - t0) / 1000), v = pct(1 - spikes / 5);
    box.innerHTML = resultCard(reveal(X.knRevH, `<p>${X.knRevT}</p>${pair(X.knSpikes, spikes, X.knTime, `${sec} ${X.sec}`)}${meter(X.wuweiL, v, X.force, X.ease)}<p class="small" style="margin:8px 0 0">${spikes <= 1 ? X.knR1 : X.knR0}</p>`), false);
    done(box, ctx, s, {v, spikes}, `${spikes}`);
  };
  start(box, s.startBtn, go);
};

/* =====================================================================
   7. Kaizen: compound growth estimates + first step
   ===================================================================== */
EX.kaizen = (box, s, ctx) => {
  const R = {};
  const est = n => {
    const up = n === 0;
    box.innerHTML = hud(n, 3) + `<p class="q" style="margin:10px 0 10px">${up ? X.kzUpQ : X.kzDownQ}</p>
      <div class="jsl"><div class="jsv" id="ev"></div><input type="range" class="crange jr" id="sl" ${up ? 'min="1" max="50" step="1" value="5"' : 'min="0" max="100" step="1" value="50"'}><div class="imx"><span>${up ? '1×' : '0%'}</span><span>${up ? '50×' : '100%'}</span></div></div><p class="small mut" style="margin:6px 0 12px">${up ? X.kzUpH : X.kzDownH}</p><button class="btn" id="ok">${X.confirm}</button><div id="cv"></div>`;
    const sl = box.querySelector('#sl'), ev = box.querySelector('#ev'), fmt = v => up ? v + '×' : v + '%';
    const paint = () => { ev.textContent = fmt(+sl.value); sl.style.setProperty('--v', (sl.value - sl.min) / (sl.max - sl.min) * 100 + '%'); }; sl.oninput = paint; paint();
    box.querySelector('#ok').onclick = () => { const v = +sl.value; if(up) R.up = v; else R.down = v; box.querySelector('#ok').disabled = true; curve(up, v); };
  };
  const curve = (up, guess) => {
    const cv = box.querySelector('#cv'), real = up ? Math.pow(1.01, 365) : Math.pow(.99, 365) * 100;
    cv.innerHTML = `<div class="zcurve"><svg viewBox="0 0 320 150"><path d="M30 130 H300 M30 130 V10" stroke="#DCD3FB" stroke-width="2"/><path id="cp" d="" stroke="${up ? M : RED}" stroke-width="4" fill="none" stroke-linecap="round"/><text id="cn" x="296" y="${up ? 22 : 124}" text-anchor="end" ${FONT} font-size="18" fill="${up ? '#0E8C74' : RED}"></text><text x="30" y="146" ${FONT} font-size="10" fill="#9A93B0">${X.kzDay1}</text><text x="300" y="146" text-anchor="end" ${FONT} font-size="10" fill="#9A93B0">${X.kzDay365}</text></svg></div><p class="small" style="margin:6px 0 10px">${fill(up ? X.kzUpRes : X.kzDownRes, {g:guess})}</p><button class="btn" id="nx">${X.next}</button>`;
    const cp = cv.querySelector('#cp'), cn = cv.querySelector('#cn'), t0 = performance.now(), D = reduced() ? 1 : 1800;
    const max = up ? 38 : 100;
    live(cp, () => { const p = Math.min(1, (performance.now() - t0) / D), n = Math.round(p * 365); let d = ''; for(let i = 0; i <= n; i += 5){ const v = up ? Math.pow(1.01, i) : Math.pow(.99, i) * 100; d += (i ? 'L' : 'M') + (30 + i / 365 * 270).toFixed(1) + ' ' + (130 - v / max * 116).toFixed(1); } cp.setAttribute('d', d); const v = up ? Math.pow(1.01, n) : Math.pow(.99, n) * 100; cn.textContent = up ? v.toFixed(1) + '×' : v.toFixed(1) + '%'; return p < 1; });
    cv.querySelector('#nx').onclick = () => up ? est(1) : step();
  };
  const step = () => {
    box.innerHTML = hud(2, 3) + `<p class="q" style="margin:10px 0 4px">${X.kzStepQ}</p><p class="small mut" style="margin:0 0 10px">${X.kzStepH}</p><div class="zareas">${X.kzAreas.map((a, i) => `<button class="zarea" data-a="${i}"><b>${a[0]}</b></button>`).join('')}</div><div id="steps"></div>`;
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { box.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('sel', x === b)); const a = X.kzAreas[+b.dataset.a];
      const order = shuffle([0, 1, 2]); box.querySelector('#steps').innerHTML = `<p class="small mut" style="margin:12px 0 8px">${X.kzPick}</p><div class="opts c1">${order.map(i => `<button class="opt" data-s="${i}">${a[1][i]}</button>`).join('')}</div>`;
      box.querySelectorAll('[data-s]').forEach(c => c.onclick = () => { const i = +c.dataset.s; R.size = i; R.plan = a[1][i]; R.area = a[0]; c.classList.add('sel'); box.querySelectorAll('[data-s],[data-a]').forEach(x => x.disabled = true); T(end, 300); }); });
  };
  const end = () => {
    const acc = clamp(1 - Math.abs(R.up - 37.8) / 37.8, 0, 1) * .5 + clamp(1 - Math.abs(R.down - 2.6) / 50, 0, 1) * .5, small = [1, .45, 0][R.size];
    const v = pct(small * .7 + acc * .3);
    box.innerHTML = resultCard(reveal(X.kzRevH, `<p>${X.kzRevT}</p>${pair(X.kzYourUp, R.up + '×', X.kzRealUp, '37.8×')}<div class="zplan"><span>${X.kzPlanK}</span><b>${R.area}: ${R.plan}</b></div>${meter(X.kaizenL, v, X.leaps, X.steps)}<p class="small" style="margin:8px 0 0">${R.size === 0 ? X.kzR1 : X.kzR0}</p>`), false);
    done(box, ctx, s, {v, plan:`${R.area}: ${R.plan}`}, R.plan);
  };
  start(box, s.startBtn, () => est(0));
};

/* =====================================================================
   8. Gaman: now or later + steeping tea
   ===================================================================== */
EX.gaman = (box, s, ctx) => {
  const C2 = s.choices, later = []; let n = 0, waitFrac = 0;
  const choice = () => {
    const c = C2[n], side = rnd(2);
    const cards = [`<button class="dcard zg" data-l="0"><span class="bk">${X.gmNow}</span><b>${c[0]}</b></button>`, `<button class="dcard zg" data-l="1"><span class="bk">${X.gmLater}</span><b>${c[1]}</b><span>${c[2]}</span></button>`];
    box.innerHTML = hud(n, C2.length + 1) + `<p class="q" style="margin:10px 0 12px">${X.gmQ}</p><div class="dop">${(side ? [cards[1], cards[0]] : cards).join(`<em class="or">${X.or}</em>`)}</div>`;
    if(!reduced()) box.querySelectorAll('.dcard').forEach((d, k) => d.animate([{transform:`translateX(${k ? 24 : -24}px)`, opacity:0}, {transform:'none', opacity:1}], {duration:340, delay:k * 80, fill:'backwards'}));
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { later.push(+b.dataset.l); b.classList.add('sel'); box.querySelectorAll('[data-l]').forEach(x => { x.disabled = true; if(x !== b) x.classList.add('off'); }); T(() => { n++; n < C2.length ? choice() : tea(); }, 380); });
  };
  const tea = () => {
    const D = (s.teaSec || 20) * 1000; let alive = true, got = false; const t0 = performance.now();
    box.innerHTML = hud(C2.length, C2.length + 1) + `<p class="q" style="margin:10px 0 2px">${X.gmTeaQ}</p><p class="small mut" style="margin:0 0 6px">${X.gmTeaH}</p>
      <div class="ztea"><svg viewBox="0 0 300 170"><ellipse cx="150" cy="150" rx="80" ry="8" fill="#000" opacity=".06"/><path d="M90 82 h120 q-6 60 -60 62 q-54 -2 -60 -62z" fill="#3E4A3F"/><ellipse id="mt" cx="150" cy="82" rx="58" ry="10" fill="#C9DDB0"/>${[0, 1, 2].map(k => `<path class="stm" d="M${130 + k * 20} 66 c-8 -10 8 -18 0 -28 c-8 -10 8 -18 0 -28" stroke="#BDB3A3" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}</svg><div class="zpts"><b id="pt">10</b><span>${X.gmPts}</span></div></div>
      <div class="zbar"><i id="tb" style="transform:scaleX(0)"></i></div><button class="btn" id="dr" style="margin-top:12px">${X.gmDrink}</button>`;
    if(!reduced()) box.querySelectorAll('.stm').forEach((p, k) => p.animate([{transform:'translateY(6px)', opacity:0}, {opacity:.85, offset:.4}, {transform:'translateY(-14px)', opacity:0}], {duration:2600, delay:k * 700, iterations:Infinity}));
    const pt = box.querySelector('#pt'), mt = box.querySelector('#mt'), tb = box.querySelector('#tb');
    live(pt, () => { if(!alive) return false; const f = Math.min(1, (performance.now() - t0) / D); pt.textContent = Math.round(10 + f * 20); tb.style.transform = `scaleX(${f})`; const g = Math.round(201 - f * 74), r = Math.round(201 - f * 74); mt.setAttribute('fill', `rgb(${r - 40},${g + 20},${90 - f * 30})`); if(f >= 1){ alive = false; finish(1); } });
    const finish = f => { if(got) return; got = true; alive = false; waitFrac = f; const b = box.querySelector('#dr'); b.disabled = true; b.textContent = f >= 1 ? X.gmPerfect : fill(X.gmEarly, {p:pt.textContent}); T(end, 900); };
    box.querySelector('#dr').onclick = () => finish(Math.min(1, (performance.now() - t0) / D));
  };
  const end = () => {
    const L = avg(later), v = pct(L * .6 + waitFrac * .4);
    box.innerHTML = resultCard(reveal(X.gmRevH, `<p>${X.gmRevT}</p>${pair(X.gmLaterN, `${later.filter(x => x).length}/${later.length}`, X.gmWaited, Math.round(waitFrac * 100) + '%')}${meter(X.gamanL, v, X.now, X.patient)}<p class="small" style="margin:8px 0 0">${v >= 60 ? X.gmR1 : X.gmR0}</p>`), false);
    done(box, ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, choice);
};

/* =====================================================================
   9. Wabi-sabi: kintsugi repair + imperfection choices
   ===================================================================== */
EX.kintsugi = (box, s, ctx) => {
  const picks = [];
  /* chawan tea bowl broken along four cracks into five shards. Shards are the same bowl
     drawing clipped by complementary regions, so they tile perfectly; gold follows every crack. */
  const BOWL = 'M0 0 A90 9 0 0 1 180 0 C180 52 150 84 110 88 L110 98 H70 L70 88 C30 84 0 52 0 0Z';
  const CRACKS = ['M68 -20 L62 18 L78 40 L70 62 L78 110', 'M-20 36 L20 30 L40 44 L62 18', 'M78 40 L100 30 L118 50 L142 38 L200 46', 'M100 30 L112 8 L108 -20'];
  const REG = [
    [[-30, -30], [68, -30], [68, -20], [62, 18], [40, 44], [20, 30], [-20, 36], [-30, 36]],
    [[-30, 36], [-20, 36], [20, 30], [40, 44], [62, 18], [78, 40], [70, 62], [78, 110], [-30, 110]],
    [[68, -30], [108, -30], [108, -20], [112, 8], [100, 30], [78, 40], [62, 18], [68, -20]],
    [[108, -30], [210, -30], [210, 46], [200, 46], [142, 38], [118, 50], [100, 30], [112, 8], [108, -20]],
    [[78, 40], [100, 30], [118, 50], [142, 38], [200, 46], [210, 46], [210, 110], [78, 110], [70, 62]]];
  const CEN = [[28, 18], [34, 64], [84, 12], [150, 16], [132, 72]]; /* rough centres, bowl units */
  const S = 1.1, TX = 71, TY = 92, vb = (x, y) => [TX + x * S, TY + y * S];
  const START = [[-56, -40, -16], [-54, 40, 12], [0, -64, 9], [60, -42, 14], [54, 40, -11]];
  const NS = REG.length;
  const art = `<g id="kart"><path d="${BOWL}" fill="url(#kbody)"/><path d="M0 0 C2 14 6 26 12 36 C16 30 20 30 24 40 C28 34 34 32 38 42 C44 36 50 34 56 44 C62 38 70 36 76 46 C84 38 92 38 98 46 C106 36 114 38 120 44 C128 34 136 34 142 42 C150 32 158 32 164 38 C170 28 176 16 180 0 A90 9 0 0 0 0 0Z" fill="url(#krim)" opacity=".95"/><ellipse cx="90" cy="0" rx="86" ry="7" fill="#101622"/><ellipse cx="90" cy="1.6" rx="70" ry="4" fill="#1C2A3C"/><path d="M0 0 A90 9 0 0 1 180 0" fill="none" stroke="#C9D3DE" stroke-width="1.6" opacity=".7"/><path d="M16 22 C20 44 34 64 52 74" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".12"/><rect x="70" y="88" width="40" height="10" rx="2" fill="url(#kfoot)"/><path d="M70 88 H110" stroke="#8B6A47" stroke-width="1.5"/></g>`;
  const repair = () => {
    const pos = START.map(p => [p[0], p[1]]), rot = START.map(p => p[2]);
    const tf = k => { const [cx, cy] = vb(...CEN[k]); return `translate(${pos[k][0]} ${pos[k][1]}) rotate(${rot[k]} ${cx} ${cy})`; };
    box.innerHTML = `<p class="q" style="margin:8px 0 2px">${X.kiQ}</p><p class="small mut" style="margin:0 0 8px">${X.kiH}</p><div class="zki"><svg viewBox="0 0 340 250" id="kb"><defs>
      <linearGradient id="kbody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#31405A"/><stop offset=".55" stop-color="#1D2738"/><stop offset="1" stop-color="#121926"/></linearGradient>
      <linearGradient id="krim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FA6BF"/><stop offset=".6" stop-color="#5B7290"/><stop offset="1" stop-color="#3A4D68"/></linearGradient>
      <linearGradient id="kfoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2B28A"/><stop offset="1" stop-color="#B08D63"/></linearGradient>
      <linearGradient id="kgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B98A1C"/><stop offset=".45" stop-color="#F7DC86"/><stop offset=".7" stop-color="#E8B84A"/><stop offset="1" stop-color="#A97A12"/></linearGradient>
      <clipPath id="kclip"><path d="${BOWL}"/></clipPath>${REG.map((r, k) => `<clipPath id="kr${k}"><polygon points="${r.join(' ')}"/></clipPath>`).join('')}${art}</defs>
      <rect width="340" height="250" rx="18" fill="${PAPER}"/><ellipse cx="170" cy="${TY + 104 * S}" rx="${92 * S}" ry="8" fill="#000" opacity=".07"/>
      <g transform="translate(${TX} ${TY}) scale(${S})"><path d="${BOWL}" fill="none" stroke="#D8CDB8" stroke-width="1.6" stroke-dasharray="5 5"/><g id="kwhole" opacity="0"><use href="#kart"/></g></g>
      <g id="kshards">${REG.map((r, k) => `<g class="sh" data-k="${k}" transform="${tf(k)}"><g transform="translate(${TX} ${TY}) scale(${S})"><g clip-path="url(#kr${k})"><use href="#kart"/></g><polygon class="edge" points="${r.join(' ')}" fill="none" stroke="#8796AB" stroke-width="1.4" stroke-linejoin="round" clip-path="url(#kclip)"/></g></g>`).join('')}</g>
      <g transform="translate(${TX} ${TY}) scale(${S})" clip-path="url(#kclip)" id="kgd" opacity="0">${CRACKS.map(d => `<path class="gs" d="${d}" pathLength="1" stroke="url(#kgold)" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('')}${CRACKS.map(d => `<path class="gl" d="${d}" pathLength="1" stroke="#FFF6D6" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-dasharray=".08 .92" stroke-dashoffset="1" opacity="0"/>`).join('')}</g><g id="kspark"></g></svg></div><p class="small center mut" id="msg" style="margin:8px 0 0">${fill(X.kiLeft, {n:NS})}</p>`;
    const svg = box.querySelector('#kb'), P2 = pts(svg), msg = box.querySelector('#msg'), layer = box.querySelector('#kshards'); let drag = null, o = null, placed = 0;
    svg.querySelectorAll('.sh').forEach(g => { g.style.cursor = 'grab'; });
    svg.onpointerdown = e => { e.preventDefault(); const g = e.target.closest('.sh'); if(!g || g.dataset.ok) return; drag = g; const p = P2(e), k = +g.dataset.k; o = {x:p.x - pos[k][0], y:p.y - pos[k][1]}; svg.setPointerCapture(e.pointerId); layer.appendChild(g); g.style.filter = 'drop-shadow(0 6px 6px rgba(23,20,43,.25))'; g.style.cursor = 'grabbing'; };
    svg.onpointermove = e => { if(!drag) return; const p = P2(e), k = +drag.dataset.k; pos[k] = [p.x - o.x, p.y - o.y]; rot[k] *= .97; drag.setAttribute('transform', tf(k)); };
    svg.onpointerup = () => { if(!drag) return; const g = drag, k = +g.dataset.k; drag = null; g.style.filter = ''; g.style.cursor = 'grab';
      if(Math.hypot(pos[k][0], pos[k][1]) < 28){ const from = [...pos[k]], r0 = rot[k]; g.dataset.ok = 1; g.style.cursor = 'default'; g.querySelector('.edge').setAttribute('stroke', '#55647A'); layer.insertBefore(g, layer.firstChild); placed++; msg.textContent = fill(X.kiLeft, {n:NS - placed});
        const t0 = performance.now(); live(g, () => { const f = Math.min(1, (performance.now() - t0) / 220), e2 = 1 - Math.pow(1 - f, 3); pos[k] = [from[0] * (1 - e2), from[1] * (1 - e2)]; rot[k] = r0 * (1 - e2); g.setAttribute('transform', tf(k)); return f < 1; });
        if(placed === NS) T(gold, 260); } };
  };
  const gold = () => {
    const msg = box.querySelector('#msg'), whole = box.querySelector('#kwhole'), gd = box.querySelector('#kgd');
    whole.setAttribute('opacity', 1); gd.setAttribute('opacity', 1);
    box.querySelectorAll('.sh .edge').forEach(e => e.remove());
    const gs = [...box.querySelectorAll('.gs')], gl = [...box.querySelectorAll('.gl')];
    if(reduced()) gs.forEach(p => p.setAttribute('stroke-dashoffset', 0));
    else {
      gs.forEach((p, k) => p.animate([{strokeDashoffset:1}, {strokeDashoffset:0}], {duration:1100, delay:k * 260, fill:'forwards', easing:'ease-in-out'}));
      gl.forEach((p, k) => { p.setAttribute('opacity', .9); p.animate([{strokeDashoffset:1}, {strokeDashoffset:-0.1}], {duration:1500, delay:1500 + k * 300, iterations:Infinity, easing:'ease-in-out'}); });
      const sp = box.querySelector('#kspark'); const [ax, ay] = vb(62, 18), [bx, by] = vb(100, 30), [cx2, cy2] = vb(78, 40);
      sp.innerHTML = [[ax, ay], [bx, by], [cx2, cy2]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path class="star" d="M0 -7 L1.6 -1.6 L7 0 L1.6 1.6 L0 7 L-1.6 1.6 L-7 0 L-1.6 -1.6Z" fill="#FFE9A6" style="transform-box:fill-box;transform-origin:center"/></g>`).join('');
      sp.querySelectorAll('.star').forEach((s2, k) => s2.animate([{transform:'scale(0) rotate(0deg)', opacity:0}, {transform:'scale(1.2) rotate(45deg)', opacity:1, offset:.5}, {transform:'scale(0) rotate(90deg)', opacity:0}], {duration:900, delay:1300 + k * 220, fill:'both'}));
    }
    msg.innerHTML = `<b class="okc">${X.kiDone}</b>`;
    T(() => { msg.insertAdjacentHTML('afterend', `<button class="btn" id="nx" style="margin-top:12px">${X.next}</button>`); box.querySelector('#nx').onclick = () => pick(0); }, reduced() ? 100 : 2300);
  };
  const Q = s.pairs;
  const pick = n => {
    if(n >= Q.length) return end();
    const q = Q[n], order = shuffle([0, 1]);
    box.innerHTML = hud(n, Q.length) + `<p class="q" style="margin:10px 0 12px">${q.q}</p><div class="opts c1">${order.map(i => `<button class="opt" data-i="${i}">${q.opts[i]}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { picks.push(+b.dataset.i === q.imperfect ? 1 : 0); b.classList.add('sel'); box.querySelectorAll('[data-i]').forEach(x => x.disabled = true); T(() => pick(n + 1), 280); });
  };
  const end = () => {
    const v = pct(avg(picks));
    box.innerHTML = resultCard(reveal(X.kiRevH, `<p>${X.kiRevT}</p>${pair(X.kiChose, `${picks.filter(x => x).length}/${picks.length}`, X.kiRepaired, '✓')}${meter(X.wabiL, v, X.perfect, X.accept)}<p class="small" style="margin:8px 0 0">${v >= 60 ? X.kiR1 : X.kiR0}</p>`), false);
    done(box, ctx, s, {v}, `${v}%`);
  };
  start(box, s.startBtn, repair);
};

/* =====================================================================
   10. Impermanence: sand mandala + adaptation estimate
   ===================================================================== */
EX.mandala = (box, s, ctx) => {
  const R = {};
  const make = () => {
    let color = 0, painted = 0; const COLS = [RED, GOLD, M, V, '#4C7BF4'];
    const segs = []; [[80, 60], [60, 40], [40, 22]].forEach(([ro, ri], ring) => { const n = ring === 2 ? 6 : 12; for(let k = 0; k < n; k++){ const a0 = k / n * Math.PI * 2 - Math.PI / 2, a1 = (k + 1) / n * Math.PI * 2 - Math.PI / 2; const P0 = (r, a) => `${(120 + Math.cos(a) * r).toFixed(1)} ${(110 + Math.sin(a) * r).toFixed(1)}`; segs.push(`M${P0(ri, a0)} L${P0(ro, a0)} A${ro} ${ro} 0 0 1 ${P0(ro, a1)} L${P0(ri, a1)} A${ri} ${ri} 0 0 0 ${P0(ri, a0)}Z`); } });
    box.innerHTML = `<p class="q" style="margin:8px 0 2px">${X.mdQ}</p><p class="small mut" style="margin:0 0 6px">${X.mdH}</p><div class="zmd"><svg viewBox="0 0 240 220" id="md"><rect width="240" height="220" rx="18" fill="#FFF8EC"/><circle cx="120" cy="110" r="90" fill="none" stroke="#EADBC0" stroke-width="2"/>${segs.map((d, i) => `<path class="sg" data-i="${i}" d="${d}" fill="#F4ECDD" stroke="#E2D3B8" stroke-width="1.2"/>`).join('')}<circle cx="120" cy="110" r="22" fill="#F4ECDD" stroke="#E2D3B8" class="sg" data-i="c"/><g id="sand"></g></svg></div>
      <div class="zpal">${COLS.map((c, i) => `<button data-c="${i}" class="${i ? '' : 'sel'}" style="background:${c}"></button>`).join('')}</div><button class="btn" id="fin" disabled style="margin-top:10px">${fill(X.mdMore, {n:10})}</button>`;
    box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = +b.dataset.c; box.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === b)); });
    const fin = box.querySelector('#fin');
    box.querySelectorAll('.sg').forEach(p => p.onclick = () => { if(p.dataset.f == null){ painted++; } p.dataset.f = 1; p.setAttribute('fill', COLS[color]); if(!reduced()) p.animate([{opacity:.4}, {opacity:1}], {duration:300});
      if(painted >= 10){ fin.disabled = false; fin.textContent = X.mdFinish; } else fin.textContent = fill(X.mdMore, {n:10 - painted}); });
    fin.onclick = () => choose(painted);
  };
  const choose = painted => {
    R.painted = painted; fin2();
    function fin2(){ const svg = box.querySelector('#md'); box.querySelector('.zpal').remove(); box.querySelector('#fin').remove(); box.querySelector('.q').textContent = X.mdChoiceQ; box.querySelector('.small.mut').textContent = X.mdChoiceH;
      box.querySelector('.zmd').insertAdjacentHTML('afterend', `<div class="rbtns"><button class="btn ghost" id="keep">${X.mdKeep}</button><button class="btn" id="sweep">${X.mdSweep}</button></div>`);
      box.querySelector('#keep').onclick = () => { R.sweep = 0; box.querySelector('.rbtns').remove(); kept(svg); };
      box.querySelector('#sweep').onclick = () => { R.sweep = 1; box.querySelector('.rbtns').remove(); sweep(svg); }; }
  };
  const sweep = svg => {
    const g = svg.querySelector('#sand'); const paths = [...svg.querySelectorAll('.sg[data-f]')];
    g.innerHTML = [...Array(70)].map((_, k) => `<circle cx="${120 + Math.cos(k * 2.4) * (k % 80)}" cy="${110 + Math.sin(k * 2.4) * (k % 80)}" r="${1.5 + k % 3}" fill="${paths.length ? paths[k % paths.length].getAttribute('fill') : GOLD}"/>`).join('');
    if(!reduced()){ paths.forEach((p, k) => p.animate([{opacity:1}, {opacity:0}], {duration:900, delay:k * 40, fill:'forwards'})); g.querySelectorAll('circle').forEach((c, k) => c.animate([{transform:'translate(0,0)', opacity:1}, {transform:`translate(${140 + (k % 7) * 10}px,${60 + (k % 5) * 12}px)`, opacity:0}], {duration:1600, delay:200 + k * 18, fill:'forwards', easing:'ease-in'})); }
    else paths.forEach(p => p.setAttribute('opacity', 0));
    box.querySelector('.q').textContent = X.mdSwept; box.querySelector('.small.mut').textContent = X.mdSweptH;
    T(adapt, reduced() ? 200 : 2400);
  };
  const kept = svg => { box.querySelector('.q').textContent = X.mdKept; box.querySelector('.small.mut').textContent = X.mdKeptH; T(adapt, 1600); };
  const adapt = () => {
    box.innerHTML = `<p class="q" style="margin:10px 0 10px">${X.mdAdaptQ}</p><div class="jsl"><div class="jsv" id="ev"></div><input type="range" class="crange jr" id="sl" min="0" max="10" step="1" value="5"><div class="imx"><span>${X.mdA0}</span><span>${X.mdA10}</span></div></div><button class="btn" id="ok" style="margin-top:12px">${X.confirm}</button>`;
    const sl = box.querySelector('#sl'), ev = box.querySelector('#ev'); const paint = () => { ev.textContent = `+${sl.value}`; sl.style.setProperty('--v', sl.value * 10 + '%'); }; sl.oninput = paint; paint();
    box.querySelector('#ok').onclick = () => { R.adapt = +sl.value; end(); };
  };
  const end = () => {
    const v = pct(R.sweep * .6 + (1 - R.adapt / 10) * .4);
    box.innerHTML = resultCard(reveal(X.mdRevH, `<p>${X.mdRevT}</p>${pair(X.mdYouDid, R.sweep ? X.mdSweptS : X.mdKeptS, X.mdYouExp, `+${R.adapt}/10`)}${meter(X.letgoL, v, X.hold, X.release)}<p class="small" style="margin:8px 0 0">${v >= 60 ? X.mdR1 : X.mdR0}</p>`), false);
    done(box, ctx, s, {v}, R.sweep ? X.mdSweptS : X.mdKeptS);
  };
  start(box, s.startBtn, make);
};

/* =====================================================================
   Final map of the Eastern mind
   ===================================================================== */
const KEYS = ['seeing', 'shoshin', 'insight', 'presence', 'mushin', 'wuwei', 'kaizen', 'gaman', 'wabi', 'letgo'];
const profile = () => { const D = P(), got = KEYS.filter(k => D[k]); return {got, index:got.length ? Math.round(avg(got.map(k => D[k].v))) : null}; };
const ensoRing = (v, size) => { const r = size / 2 - 9, c = 2 * Math.PI * r; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#EFE7D8" stroke-width="10"/><circle class="er" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * (v || 0) / 100} ${c}" transform="rotate(-100 ${size / 2} ${size / 2})"/></svg>`; };
C.portraitIcon = () => { const p = profile(); return `<span style="position:relative;display:grid;place-items:center">${ensoRing(p.index || 0, 60)}<b style="position:absolute;font-size:15px">${p.index === null ? '–' : p.index}</b></span>`; };
RENDER.portrait = el => {
  const D = P(), p = profile(), Y = X.prof;
  if(p.index === null){ el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${Y.empty}</p></div>`; return; }
  const sorted = p.got.slice().sort((a, b) => D[b].v - D[a].v), top = sorted[0], low = sorted[sorted.length - 1];
  const T1 = Y.types[top];
  const views = C.lessons.map(l => (D.views || {})[l.id]).filter(Boolean);
  const date = new Date().toLocaleDateString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', {day:'numeric', month:'long', year:'numeric'}).replace(/\s?\u0433\.$/, '');
  const N = KEYS.length, cx = 150, cy = 150, R0 = 112;
  const ptsF = f => KEYS.map((k, i) => { const a = -Math.PI / 2 + i / N * Math.PI * 2, v = D[k] ? D[k].v / 100 : 0; const r = R0 * (f ? v : 1); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const lotus = `<svg viewBox="0 0 300 300" class="zlotus"><defs><radialGradient id="lg2"><stop offset="0" stop-color="#F7B6C8"/><stop offset="1" stop-color="${V}"/></radialGradient></defs>${[1, .66, .33].map(f => `<polygon points="${KEYS.map((_, i) => { const a = -Math.PI / 2 + i / N * Math.PI * 2; return `${cx + Math.cos(a) * R0 * f},${cy + Math.sin(a) * R0 * f}`; }).join(' ')}" fill="none" stroke="#EFE7D8" stroke-width="1.5"/>`).join('')}
    <polygon class="lp" points="${ptsF(true).map(q => q.join(',')).join(' ')}" fill="url(#lg2)" fill-opacity=".35" stroke="${V}" stroke-width="2.5" stroke-linejoin="round" style="transform-box:view-box;transform-origin:150px 150px"/>${ptsF(true).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${V}" stroke-width="2.5"/>`).join('')}
    ${KEYS.map((k, i) => { const a = -Math.PI / 2 + i / N * Math.PI * 2, x = cx + Math.cos(a) * (R0 + 22), y = cy + Math.sin(a) * (R0 + 22); return `<text x="${x}" y="${y + 4}" text-anchor="middle" ${FONT} font-size="10.5" fill="#6E6A85">${Y.short[k]}</text>`; }).join('')}</svg>`;
  el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${fill(Y.sub, {d:date, n:p.got.length, t:N})}</p></div>
  <div class="psec ihero zhero"><div class="iring">${ensoRing(p.index, 132)}<div><b>${p.index}</b><span>/100</span></div></div><div class="kicker" style="margin-top:6px">${Y.indexK}</div><h2 style="margin:0 0 4px">${T1[0]}</h2><p class="tline" style="margin:0 0 6px;font-weight:800;color:${V}">${T1[1]}</p><p style="margin:0">${T1[2]}</p></div>
  <div class="psec"><div class="psh"><span class="pdot" style="background:${V}"></span><h3>${Y.mapH}</h3></div>${lotus}<p class="small mut" style="margin:0">${Y.mapNote}</p></div>
  <div class="psec"><div class="psh"><span class="pdot" style="background:${M}"></span><h3>${Y.barsH}</h3></div>${KEYS.map(k => `<div class="srow"><div class="sl"><b>${Y.names[k]}</b><span>${D[k] ? D[k].v + '%' : Y.notYet}</span></div>${D[k] ? `<div class="imt"><i style="width:${Math.max(3, D[k].v)}%"></i></div>` : ''}</div>`).join('')}</div>
  <div class="psec"><div class="psh"><span class="pdot" style="background:${GOLD}"></span><h3>${Y.growH}</h3></div><p style="margin:0"><b>${Y.names[low]}</b>: ${Y.grow[low]}</p></div>
  ${D.kaizen && D.kaizen.plan ? `<div class="psec"><div class="psh"><span class="pdot" style="background:${RED}"></span><h3>${Y.planH}</h3></div><p style="margin:0;font-weight:700">${D.kaizen.plan}</p></div>` : ''}
  ${views.length ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#3E63DD"></span><h3>${Y.viewsH}</h3></div>${views.map(v => `<div class="jtop"><span class="small mut">${v.q}</span><b>${v.a}</b></div>`).join('')}</div>` : ''}
  <p class="small mut" style="margin:18px 2px 0">${Y.disclaimer}</p>`;
  grow(el);
  if(!reduced()){ el.querySelector('.lp').animate([{transform:'scale(0)', opacity:0}, {transform:'scale(1)', opacity:1}], {duration:1100, easing:'cubic-bezier(.3,1.2,.5,1)'}); const er = el.querySelector('.iring .er'); if(er){ const da = er.getAttribute('stroke-dasharray'); er.animate([{strokeDasharray:`0 ${da.split(' ')[1]}`}, {strokeDasharray:da}], {duration:1400, easing:'cubic-bezier(.3,.7,.3,1)'}); } }
};
};
