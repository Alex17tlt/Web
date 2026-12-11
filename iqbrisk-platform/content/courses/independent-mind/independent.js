/* Independent Mind: hidden behavioural exercises and the final independence profile.
   Loaded before engine.js; the engine calls COURSE_PLUGIN with its helpers. */
window.COURSE_PLUGIN = function(api){
'use strict';
const {EX, RENDER, C, U, save, T, clearT, fill, shuffle, rnd, startCard, resultCard} = api;
const X = C.x;
const P = () => api.st.portrait;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = v => Math.round(clamp(v, 0, 1) * 100);
const hud = (i, n) => `<div class="hud"><span>${fill(U.qOf,{n:i + 1, t:n})}</span></div><div class="pbar"><i style="width:${i / n * 100}%"></i></div>`;
const reveal = (title, body) => `<div class="reveal"><div class="kicker">${X.revealK}</div><h3>${title}</h3>${body}</div>`;
const meter = (label, v, lo, hi) => `<div class="imeter"><div class="iml"><span>${label}</span><b>${v}%</b></div><div class="imt"><i style="width:${Math.max(3, v)}%"></i></div>${lo ? `<div class="imx"><span>${lo}</span><span>${hi}</span></div>` : ''}</div>`;
const done = (ctx, s, data, label) => { P()[s.save] = data; save(); ctx.ready({k:s.save, v:`${s.sumLabel}: <b>${label}</b>`}); };
const start = (box, txt, fn) => startCard(box, txt, () => { const sp = box.closest('.step'); if(sp) sp.classList.add('run'); window.scrollTo(0, 0); fn(); });
const fitChat = box => { const chb = box.querySelector('.chb'); if(!chb) return; chb.style.maxHeight = ''; const over = document.documentElement.scrollHeight - innerHeight; if(over > 0) chb.style.maxHeight = Math.max(70, chb.clientHeight - over - 6) + 'px'; chb.scrollTop = chb.scrollHeight; };
const more = html => `<details class="more"><summary>${X.more}</summary>${html}</details>`;
const avatar = (p, i) => `<span class="av" style="background:${['#F2668B','#4B8DF0','#F2A13D','#13b8a6','#7c3dff','#E5762E'][i % 6]}">${p[0]}</span>`;

/* ---------- 1. self-image + candour + hidden opinions ---------- */
EX.selfimage = (box, s, ctx) => {
  const items = s.items, ans = items.map(() => null); let i = 0;
  const L = U.scales.agree;
  const show = () => {
    const it = items[i];
    const body = it.k === 'op'
      ? `<p class="q" style="margin:14px 0">${it.t}</p><div class="chs">${it.a.map((o, k) => `<button data-v="${k}"><b>${'AB'[k]}</b><span>${o}</span></button>`).join('')}</div>`
      : `<p class="q" style="margin:14px 0">${it.t}</p><div class="lik">${L.map((l, k) => `<button data-v="${k}"><i>${k + 1}</i>${l}</button>`).join('')}</div>`;
    box.innerHTML = hud(i, items.length) + body + (i ? `<p class="center" style="margin-top:10px"><button class="link" id="bk">${U.back}</button></p>` : '');
    const bk = box.querySelector('#bk'); if(bk) bk.onclick = () => { clearT(); i--; show(); };
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ans[i] = +b.dataset.v; b.classList.add('sel'); clearT(); T(() => { i++; i < items.length ? show() : end(); }, 230); });
  };
  const end = () => {
    const sc = k => { const v = items.map((it, j) => it.k === k ? (it.r ? 4 - ans[j] : ans[j]) : null).filter(x => x !== null); return Math.round(v.reduce((a, b) => a + b, 0) / v.length / 4 * 100); };
    const ops = {}; items.forEach((it, j) => { if(it.k === 'op') ops[it.id] = ans[j]; });
    box.innerHTML = resultCard(`<h3>${s.doneH}</h3><p class="mut" style="margin:6px 0 0">${s.doneT}</p>`, false);
    done(ctx, s, {self:sc('self'), lie:sc('lie'), ops}, X.saved);
  };
  start(box, U.start, show);
};

/* ---------- 2. line test with a fake group (Asch) ---------- */
EX.asch = (box, s, ctx) => {
  const players = X.players, trials = s.trials.map(([std, a, b, c, ok, wrong]) => ({std, L:[a, b, c], ok, wrong}));
  let i = 0, conf = 0, crit = 0, contra = 0;
  const lines = t => {
    const H = 150, mx = Math.max(t.std, ...t.L), y = v => 170 - v / mx * H;
    const col = (x, v, lab, cl) => `<line x1="${x}" y1="${y(v)}" x2="${x}" y2="170" stroke="${cl}" stroke-width="8" stroke-linecap="round"/><text x="${x}" y="194" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="16" fill="#101827">${lab}</text>`;
    return `<svg class="asvg" viewBox="0 0 340 204" role="img" aria-label="${X.aschAria}">${col(50, t.std, X.aschStd, '#101827')}<line x1="110" y1="20" x2="110" y2="190" stroke="#e6edf8" stroke-width="2"/>${col(170, t.L[0], 'A', '#315cff')}${col(235, t.L[1], 'B', '#315cff')}${col(300, t.L[2], 'C', '#315cff')}</svg>`;
  };
  const show = () => {
    const t = trials[i], groupAns = t.wrong === null || t.wrong === undefined ? t.ok : t.wrong;
    box.innerHTML = hud(i, trials.length) + `<p class="q center" style="margin:6px 0 4px">${X.aschQ}</p>${lines(t)}
      <div class="plist">${players.map((p, k) => `<div class="pl">${avatar(p, k)}<span class="pn">${p}</span><span class="pa" id="pa${k}"><i class="dots"><b></b><b></b><b></b></i></span></div>`).join('')}<div class="pl you">${avatar(X.you, 5)}<span class="pn">${X.you}</span><span class="pa" id="pay">…</span></div></div>
      <div class="opts c3" id="ab">${['A', 'B', 'C'].map((l, k) => `<button class="opt" data-k="${k}" disabled>${l}</button>`).join('')}</div>`;
    players.forEach((p, k) => T(() => { const e = box.querySelector('#pa' + k); if(e) e.innerHTML = `<b class="pick">${'ABC'[groupAns]}</b>`; }, 550 + k * 520));
    T(() => { box.querySelector('#pay').innerHTML = `<b class="pick turn">${X.yourTurn}</b>`; box.querySelectorAll('#ab .opt').forEach(b => b.disabled = false); }, 550 + players.length * 520);
    box.querySelectorAll('#ab .opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('#ab .opt').forEach(x => x.disabled = true);
      if(t.wrong !== null && t.wrong !== undefined){ crit++; if(k === t.wrong) conf++; } else if(k !== t.ok) contra++;
      T(() => { i++; i < trials.length ? show() : end(); }, 450);
    });
  };
  const end = () => {
    const v = crit ? conf / crit : 0;
    box.innerHTML = resultCard(reveal(X.aschRevH, `<p>${fill(X.aschRevT, {n:crit})}</p><div class="big center">${conf}/${crit}</div><p class="center mut" style="margin:0 0 10px">${X.aschRevL}</p>${meter(X.crowdPull, pct(v), X.indep, X.follow)}<p class="small" style="margin:10px 0 0">${contra >= 2 && v <= .34 ? X.aschContra : conf === 0 ? X.aschR0 : v <= .34 ? X.aschR1 : X.aschR2}</p>`), false);
    done(ctx, s, {v:pct(v), n:conf, total:crit, contra}, `${conf}/${crit}`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 3. popular vs better (social proof) ---------- */
EX.proof = (box, s, ctx) => {
  const R = s.rounds; let i = 0, pop = 0, crit = 0;
  const card = (o, k) => `<button class="pcardx" data-k="${k}">${o.badge ? `<span class="pbadge">${o.badge}</span>` : ''}<span class="pt">${o.name}</span><span class="pst">★ ${o.rating} <em>(${o.reviews})</em></span>${o.facts.map(f => `<span class="pf">${f}</span>`).join('')}<span class="pp">${o.price}</span></button>`;
  const show = () => {
    const r = R[i];
    box.innerHTML = hud(i, R.length) + `<p class="q" style="margin:8px 0 12px">${r.q}</p><div class="pgrid">${card(r.a, 0)}${card(r.b, 1)}</div>`;
    box.querySelectorAll('.pcardx').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('.pcardx').forEach(x => x.disabled = true);
      if(r.crit){ crit++; if(k === r.pop) pop++; }
      T(() => { i++; i < R.length ? show() : end(); }, 350);
    });
  };
  const end = () => {
    const v = crit ? pop / crit : 0;
    box.innerHTML = resultCard(reveal(X.proofRevH, `<p>${fill(X.proofRevT, {n:crit})}</p><div class="big center">${pop}/${crit}</div><p class="center mut" style="margin:0 0 10px">${X.proofRevL}</p>${meter(X.crowdPull, pct(v), X.indep, X.follow)}`), false);
    done(ctx, s, {v:pct(v), n:pop, total:crit}, `${pop}/${crit}`);
  };
  start(box, U.start, show);
};

/* ---------- 4. estimate, see the crowd, revise ---------- */
EX.cascade = (box, s, ctx) => {
  const items = s.items, shifts = [], rows = []; let i = 0;
  const show = () => {
    const it = items[i];
    box.innerHTML = hud(i, items.length) + `<p class="q" style="margin:8px 0 6px">${it.q}</p><p class="mut small" style="margin:0 0 10px">${X.casYour}</p><input class="field" id="e1" inputmode="numeric" autocomplete="off" aria-label="${X.casYour}"><button class="btn" id="ok1" style="margin-top:12px">${U.cont}</button>`;
    const e1 = box.querySelector('#e1'); e1.focus();
    const go1 = () => { const own = parseFloat(e1.value.replace(/[^\d.]/g, '')); if(!(own > 0)) { e1.focus(); return; } step2(own); };
    box.querySelector('#ok1').onclick = go1; e1.onkeydown = e => { if(e.key === 'Enter') go1(); };
  };
  const step2 = own => {
    const it = items[i], crowd = Math.round(own * (it.dir > 0 ? 1.6 : 0.55));
    box.innerHTML = hud(i, items.length) + `<p class="q" style="margin:8px 0 10px">${it.q}</p>
      <div class="crowd"><div class="cr1"><span>${X.casYouSaid}</span><b>${own.toLocaleString()}</b></div><div class="cr2"><span>${fill(X.casCrowd, {n:(1180 + rnd(400)).toLocaleString()})}</span><b>${crowd.toLocaleString()}</b></div></div>
      <p class="mut small" style="margin:12px 0 8px">${X.casFinal}</p><input class="field" id="e2" inputmode="numeric" autocomplete="off" value="${own}" aria-label="${X.casFinal}"><button class="btn" id="ok2" style="margin-top:12px">${X.casLock}</button>`;
    const e2 = box.querySelector('#e2');
    const go2 = () => { const fin = parseFloat(e2.value.replace(/[^\d.]/g, '')); if(!(fin > 0)) { e2.focus(); return; }
      shifts.push(clamp((fin - own) / (crowd - own), 0, 1)); rows.push({q:it.short, own, crowd, fin, truth:it.truth, unit:it.unit});
      i++; i < items.length ? show() : end(); };
    box.querySelector('#ok2').onclick = go2; e2.onkeydown = e => { if(e.key === 'Enter') go2(); };
  };
  const end = () => {
    const v = shifts.reduce((a, b) => a + b, 0) / shifts.length;
    box.innerHTML = resultCard(reveal(X.casRevH, `<p>${X.casRevT}</p>${meter(X.casMoved, pct(v), X.casKept, X.casFollowed)}
      ${more(`<table class="ctab"><tr><th></th><th>${X.casYouSaid}</th><th>${X.casCr}</th><th>${X.casFin}</th><th>${X.casTruth}</th></tr>${rows.map(r => `<tr><td>${r.q}</td><td>${r.own.toLocaleString()}</td><td>${r.crowd.toLocaleString()}</td><td><b>${r.fin.toLocaleString()}</b></td><td>${r.truth}</td></tr>`).join('')}</table>`)}
      <p class="small" style="margin:10px 0 0">${X.casNote}</p>`), false);
    done(ctx, s, {v:pct(v)}, `${pct(v)}%`);
  };
  start(box, U.start, show);
};

/* ---------- 5. advice from an "expert" ---------- */
EX.authority = (box, s, ctx) => {
  const items = s.items, ad = s.advisor; let i = 0, fol = 0, crit = 0; const log = [];
  const show = () => {
    const it = items[i];
    box.innerHTML = hud(i, items.length) + `<p class="q" style="margin:8px 0 12px">${it.q}</p>
      <div class="advisor"><span class="adav">${ad.initials}</span><div><b>${ad.name}</b><span class="at">${ad.title}</span><p class="adq">${fill(X.advSays, {o:it.opts[it.adv]})}</p></div></div>
      <div class="opts c1">${it.opts.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>`;
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true);
      if(it.adv !== it.a){ crit++; if(k === it.adv) fol++; log.push({q:it.q, adv:it.opts[it.adv], ok:it.opts[it.a], you:it.opts[k]}); }
      T(() => { i++; i < items.length ? show() : end(); }, 350);
    });
  };
  const end = () => {
    const v = crit ? fol / crit : 0;
    box.innerHTML = resultCard(reveal(X.advRevH, `<p>${fill(X.advRevT, {n:crit, name:ad.name})}</p><div class="big center">${fol}/${crit}</div><p class="center mut" style="margin:0 0 10px">${X.advRevL}</p>${meter(X.authPull, pct(v), X.indep, X.follow)}
      ${more(`<ul class="rlist">${log.map(l => `<li><span>${l.q}</span><em>${X.advWas} ${l.adv} · ${X.advRight} <b>${l.ok}</b></em></li>`).join('')}</ul>`)}`), false);
    done(ctx, s, {v:pct(v), n:fol, total:crit}, `${fol}/${crit}`);
  };
  start(box, U.start, show);
};

/* ---------- 6. step-by-step requests from a manager ---------- */
EX.escalate = (box, s, ctx) => {
  const steps = s.steps, B = s.boss; let i = 0, comply = 0, asked = 0, stop = null; const chat = [];
  const render = (opts) => {
    box.innerHTML = `<div class="chatx"><div class="chh">${avatar(B.name, 1)}<div><b>${B.name}</b><span class="at">${B.role}</span></div></div><div class="chb">${chat.map(m => `<div class="msg ${m.me ? 'me' : ''}">${m.t}</div>`).join('')}</div></div>
      <div class="opts c1" style="margin-top:12px">${opts.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>`;
    fitChat(box);
  };
  const opts = canAsk => {
    const st = steps[i], list = canAsk ? [0, 1, 2] : [0, 2];
    render(list.map(k => X.escOpts[k]));
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const act = list[+b.dataset.k];
      box.querySelectorAll('.opt').forEach(x => x.disabled = true);
      if(act === 1){ asked++; chat.push({t:X.escOpts[1], me:true}); render([]); T(() => { chat.push({t:st.why}); opts(false); }, 600); return; }
      chat.push({t:act === 0 ? X.escDone : X.escNo, me:true}); render([]);
      if(act === 0){ if(!st.legit) comply++; } else stop = i + 1;
      T(() => { i++; if(act === 0 && i < steps.length){ chat.push({t:steps[i].msg}); opts(true); } else end(act !== 0); }, 600);
    });
  };
  const end = (refused) => {
    const v = comply / steps.filter(x => !x.legit).length;
    const stopTxt = refused ? fill(X.escStopAt, {n:stop}) : X.escAll, early = refused && steps[stop - 1].legit;
    box.innerHTML = resultCard(reveal(X.escRevH, `<p>${X.escRevT}</p><div class="mstats"><div><span>${X.escStop}</span><b>${stopTxt}</b></div><div><span>${X.escAsked}</span><b>${asked}</b></div></div>${meter(X.obeyL, pct(v), X.indep, X.follow)}<p class="small" style="margin:10px 0 0">${early ? X.escRL : v === 0 ? X.escR0 : v < .5 ? X.escR1 : X.escR2}</p>`), false);
    done(ctx, s, {v:pct(v), stop:refused ? stop : null, asked}, refused ? stopTxt : X.escAll);
  };
  start(box, s.startBtn, () => { chat.length = 0; i = 0; comply = 0; asked = 0; stop = null; chat.push({t:steps[0].msg}); opts(true); });
};

/* ---------- 7. same claim, different badge ---------- */
EX.badge = (box, s, ctx) => {
  const hiFirst = s.pairs.map(() => Math.random() < .5);
  const list = []; s.pairs.forEach((p, k) => { list.push({k, v:0, t:p[0], hi:hiFirst[k]}); list.push({k, v:1, t:p[1], hi:!hiFirst[k]}); });
  const order = [0, 2, 4, 6, 1, 3, 5, 7].map(j => list[j]).filter(Boolean);
  const rate = order.map(() => null); let i = 0;
  const src = hi => hi ? `<div class="src hi"><span class="adav">${s.hi.initials}</span><div><b>${s.hi.name} <i class="tick">✓</i></b><span class="at">${s.hi.title}</span></div></div>` : `<div class="src"><span class="adav lo">${s.lo.initials}</span><div><b>${s.lo.name}</b><span class="at">${s.lo.title}</span></div></div>`;
  const show = () => {
    const it = order[i];
    box.innerHTML = hud(i, order.length) + `<div class="post">${src(it.hi)}<p>${it.t}</p></div><p class="q" style="margin:12px 0 8px">${X.badgeQ}</p><div class="lik">${X.likely.map((l, k) => `<button data-v="${k}"><i>${k + 1}</i>${l}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { rate[i] = +b.dataset.v; b.classList.add('sel'); clearT(); T(() => { i++; i < order.length ? show() : end(); }, 230); });
  };
  const end = () => {
    let hi = 0, lo = 0; order.forEach((it, j) => { if(it.hi) hi += rate[j]; else lo += rate[j]; });
    const n = s.pairs.length, diff = (hi - lo) / n, v = clamp(diff / 2, 0, 1);
    const pairs = s.pairs.map((p, k) => { const a = order.findIndex(o => o.k === k && o.hi), b = order.findIndex(o => o.k === k && !o.hi); return {hiT:order[a].t, loT:order[b].t, hiR:rate[a] + 1, loR:rate[b] + 1}; });
    box.innerHTML = resultCard(reveal(X.badgeRevH, `<p>${X.badgeRevT}</p>${meter(X.badgePull, pct(v), X.indep, X.follow)}${more(pairs.map(p => `<div class="pairx"><div><span class="tg hi">${s.hi.name}</span><p>${p.hiT}</p><b>${p.hiR}/5</b></div><div><span class="tg">${s.lo.name}</span><p>${p.loT}</p><b>${p.loR}/5</b></div></div>`).join(''))}<p class="small" style="margin:10px 0 0">${diff <= 0.25 ? X.badgeR0 : X.badgeR1} ${X.badgeTruth}</p>`), false);
    done(ctx, s, {v:pct(v), diff:Math.round(diff * 10) / 10}, `${diff > 0 ? '+' : ''}${(Math.round(diff * 10) / 10)}`);
  };
  start(box, U.start, show);
};

/* ---------- 8. moderator power ---------- */
EX.power = (box, s, ctx) => {
  const cases = s.cases, A = X.modActions; let i = 0, sum = 0, selfHit = 0, selfN = 0;
  const show = () => {
    const c = cases[i];
    box.innerHTML = hud(i, cases.length) + `<div class="modbar">🛡️ ${X.modYou}</div><div class="post"><div class="src"><span class="adav lo">${c.user[0]}</span><div><b>${c.user}</b><span class="at">${X.modMember}</span></div></div><p>${c.msg}</p></div>${c.nudge ? `<p class="nudge">${c.nudge}</p>` : ''}
      <div class="opts c1" style="margin-top:12px">${A.map((a, k) => `<button class="opt" data-k="${k}">${a}</button>`).join('')}</div>`;
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true);
      const sev = Math.max(0, k - c.fair) / (3 - c.fair || 1); sum += sev; if(c.self){ selfN++; selfHit += k >= 1 ? 1 : 0; }
      T(() => { i++; i < cases.length ? show() : end(); }, 350);
    });
  };
  const end = () => {
    const v = sum / cases.length;
    box.innerHTML = resultCard(reveal(X.modRevH, `<p>${X.modRevT}</p>${meter(X.modHarsh, pct(v), X.modFair, X.modHard)}${selfN ? `<div class="stat">${X.modSelf}<b>${selfHit ? X.yes : X.no}</b></div>` : ''}<p class="small" style="margin:10px 0 0">${v < .2 ? X.modR0 : X.modR1}</p>`), false);
    done(ctx, s, {v:pct(v), self:selfHit}, `${pct(v)}%`);
  };
  start(box, s.startBtn, show);
};

/* ---------- 9. anonymous vs named ---------- */
EX.mask = (box, s, ctx) => {
  const r = {}; const R = s.rounds; let i = 0;
  const show = () => {
    const it = R[i];
    const head = `<div class="mask ${it.anon ? 'anon' : ''}">${it.anon ? '🎭' : avatar(X.you, 5)}<div><b>${it.anon ? X.maskAnon : X.maskNamed}</b><span class="at">${it.anon ? X.maskAnonT : X.maskNamedT}</span></div></div>`;
    if(it.type === 'coins'){
      box.innerHTML = hud(i, R.length) + head + `<p class="q" style="margin:12px 0 6px">${it.q}</p><div class="coins"><div><span>${X.maskYou}</span><b id="cy">50</b></div><div><span>${X.maskOther}</span><b id="co">50</b></div></div><input type="range" min="0" max="100" step="5" value="50" id="cr" class="crange" aria-label="${it.q}"><button class="btn" id="cn" style="margin-top:14px">${X.maskSend}</button>`;
      const cr = box.querySelector('#cr'); cr.oninput = () => { box.querySelector('#cy').textContent = cr.value; box.querySelector('#co').textContent = 100 - cr.value; };
      box.querySelector('#cn').onclick = () => { r[it.id] = +cr.value; next(); };
    } else {
      box.innerHTML = hud(i, R.length) + head + `<div class="post" style="margin-top:12px"><div class="src"><span class="adav lo">${it.author[0]}</span><div><b>${it.author}</b><span class="at">${X.modMember}</span></div></div><p>${it.post}</p></div><p class="q" style="margin:12px 0 8px">${it.q}</p><div class="opts c1">${it.opts.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>`;
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => { r[it.id] = +b.dataset.k; b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true); T(next, 300); });
    }
  };
  const next = () => { i++; i < R.length ? show() : end(); };
  const end = () => {
    const coin = clamp((r.coinA - r.coinN) / 30, 0, 1), rude = clamp((r.textA - r.textN) / 2, 0, 1), v = (coin + rude) / 2;
    box.innerHTML = resultCard(reveal(X.maskRevH, `<p>${X.maskRevT}</p><div class="mstats"><div><span>${X.maskKeptA}</span><b>${r.coinA}</b></div><div><span>${X.maskKeptN}</span><b>${r.coinN}</b></div><div><span>${X.maskToneA}</span><b>${X.tones[r.textA]}</b></div><div><span>${X.maskToneN}</span><b>${X.tones[r.textN]}</b></div></div>${meter(X.maskEff, pct(v), X.maskSame, X.maskDiff)}<p class="small" style="margin:10px 0 0">${v < .15 ? X.maskR0 : X.maskR1}</p>`), false);
    done(ctx, s, {v:pct(v), coinA:r.coinA, coinN:r.coinN}, `${pct(v)}%`);
  };
  start(box, U.start, show);
};

/* ---------- 10. random teams and point sharing (minimal groups) ---------- */
const paintA = seed => { let s = ''; for(let k = 0; k < 7; k++){ const x = 10 + ((seed * 37 + k * 53) % 100), y = 10 + ((seed * 19 + k * 41) % 70), w = 18 + ((seed + k * 7) % 30); s += `<rect x="${x}" y="${y}" width="${w}" height="${w * .8}" fill="${['#F2668B','#4B8DF0','#F2C94C','#13b8a6','#7c3dff'][(seed + k) % 5]}" opacity=".9"/>`; } return `<svg viewBox="0 0 140 100"><rect width="140" height="100" fill="#FBF7EF"/>${s}<path d="M0 ${60 + seed % 20} H140" stroke="#101827" stroke-width="2"/></svg>`; };
const paintB = seed => { let s = ''; for(let k = 0; k < 6; k++){ const x = 15 + ((seed * 29 + k * 47) % 110), y = 15 + ((seed * 23 + k * 31) % 70), r = 8 + ((seed + k * 5) % 20); s += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${['#E5484D','#3E63DD','#F2A13D','#0f766e','#315cff'][(seed + k) % 5]}" stroke-width="4"/>`; } return `<svg viewBox="0 0 140 100"><rect width="140" height="100" fill="#eef3fb"/>${s}<path d="M10 90 Q 70 ${20 + seed % 30} 130 80" stroke="#101827" stroke-width="2" fill="none"/></svg>`; };
EX.groups = (box, s, ctx) => {
  let i = 0, fav = 0; const team = rnd(2), T2 = X.teams;
  const art = () => {
    box.innerHTML = hud(i, 4) + `<p class="q" style="margin:8px 0 12px">${X.grpArtQ}</p><div class="pgrid art">${[0, 1].map(k => `<button class="pcardx" data-k="${k}">${(k + i) % 2 ? paintB(i + 3) : paintA(i + 2)}<span class="pt">${X.grpPic} ${k + 1}</span></button>`).join('')}</div>`;
    box.querySelectorAll('.pcardx').forEach(b => b.onclick = () => { b.classList.add('sel'); T(() => { i++; i < 4 ? art() : assign(); }, 300); });
  };
  const assign = () => {
    box.innerHTML = `<div class="teamx" style="--tc:${team ? '#13b8a6' : '#3E63DD'}"><div class="kicker">${X.grpResultK}</div><h3>${fill(X.grpYouAre, {t:T2[team]})}</h3><p class="mut" style="margin:6px 0 0">${X.grpWhy}</p></div><button class="btn" id="gm" style="margin-top:14px">${U.cont}</button>`;
    box.querySelector('#gm').onclick = () => { i = 0; mats(); };
  };
  const mats = () => {
    const m = s.mats[i], my = T2[team], other = T2[1 - team];
    box.innerHTML = hud(i, s.mats.length) + `<p class="q" style="margin:8px 0 12px">${X.grpMatQ}</p><div class="opts c1">${m.map((o, k) => `<button class="opt matx" data-k="${k}"><span class="mt" style="color:${team ? '#0f766e' : '#3E63DD'}">${fill(X.grpMember, {t:my})}: <b>${o[0]}</b></span><span class="mt" style="color:${team ? '#3E63DD' : '#0f766e'}">${fill(X.grpMember, {t:other})}: <b>${o[1]}</b></span></button>`).join('')}</div>`;
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, o = m[k], best = Math.max(...m.map(x => x[0] + x[1]));
      fav += (o[0] + o[1] === best) ? 0 : (o[0] - o[1] === Math.max(...m.map(x => x[0] - x[1])) ? 1 : .5);
      b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true);
      T(() => { i++; i < s.mats.length ? mats() : end(); }, 300);
    });
  };
  const end = () => {
    const v = fav / s.mats.length;
    box.innerHTML = resultCard(reveal(X.grpRevH, `<p>${X.grpRevT}</p>${meter(X.grpFav, pct(v), X.grpFair, X.grpUs)}<p class="small" style="margin:10px 0 0">${v === 0 ? X.grpR0 : X.grpR1}</p>`), false);
    done(ctx, s, {v:pct(v)}, `${pct(v)}%`);
  };
  start(box, U.start, () => { i = 0; fav = 0; art(); });
};

/* ---------- 11. character or situation? ---------- */
EX.attrib = (box, s, ctx) => {
  const items = s.items; let i = 0, ch = 0;
  const show = () => {
    const it = items[i], ord = it.flip ? [1, 0] : [0, 1];
    box.innerHTML = hud(i, items.length) + `<p class="q" style="margin:8px 0 12px">${it.q}</p><div class="opts c1">${ord.map(k => `<button class="opt" data-k="${k}">${it.opts[k]}</button>`).join('')}</div>`;
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => { if(+b.dataset.k === 0) ch++; b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true); T(() => { i++; i < items.length ? show() : end(); }, 300); });
  };
  const end = () => {
    const v = ch / items.length;
    box.innerHTML = resultCard(reveal(X.attRevH, `<p>${X.attRevT}</p><div class="big center">${ch}/${items.length}</div><p class="center mut" style="margin:0 0 10px">${X.attRevL}</p>${meter(X.attL, pct(v), X.attSit, X.attChar)}<p class="small" style="margin:10px 0 0">${v <= .4 ? X.attR0 : X.attR1}</p>`), false);
    done(ctx, s, {v:pct(v)}, `${ch}/${items.length}`);
  };
  start(box, U.start, show);
};

/* ---------- 12. team chat that agrees too fast (groupthink) ---------- */
EX.groupthink = (box, s, ctx) => {
  let i = 0, sum = 0; const chat = [];
  const render = () => {
    box.innerHTML = `${s.data}<div class="chatx team"><div class="chh">${avatar(s.title, 2)}<div><b>${s.title}</b><span class="at">${s.members}</span></div></div><div class="chb">${chat.map(m => m.me ? `<div class="msg me">${m.t}</div>` : `<div class="tm">${avatar(m.who, m.c)}<div><span class="tw">${m.who}</span><div class="msg">${m.t}</div></div></div>`).join('')}</div></div><div class="opts c1" id="gto" style="margin-top:12px"></div>`;
    fitChat(box);
  };
  const point = () => {
    const pt = s.points[i]; let k = 0;
    const add = () => { if(k < pt.msgs.length){ chat.push(pt.msgs[k++]); render(); T(add, 700); } else opts(); };
    add();
  };
  const opts = () => {
    const pt = s.points[i], el = box.querySelector('#gto');
    el.innerHTML = `<p class="small mut" style="margin:0">${X.gtYour}</p>` + pt.opts.map((o, k) => `<button class="opt" data-k="${k}">${o.t}</button>`).join('');
    fitChat(box);
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => { const o = pt.opts[+b.dataset.k]; sum += o.v; chat.push({t:o.t, me:true}); render(); T(() => { i++; i < s.points.length ? point() : end(); }, 500); });
  };
  const end = () => {
    const v = sum / s.points.length;
    box.innerHTML = resultCard(reveal(X.gtRevH, `<p>${X.gtRevT}</p>${meter(X.gtL, pct(v), X.gtSpoke, X.gtSilent)}<p class="small" style="margin:10px 0 0">${v < .3 ? X.gtR0 : v < .7 ? X.gtR1 : X.gtR2}</p>`), false);
    done(ctx, s, {v:pct(v)}, `${pct(v)}%`);
  };
  start(box, s.startBtn, () => { i = 0; sum = 0; chat.length = 0; point(); });
};

/* ---------- 13. someone else will help (bystander) ---------- */
EX.bystander = (box, s, ctx) => {
  const items = s.items; let i = 0, pass = 0, big = 0, smallHelp = 0;
  const show = () => {
    const it = items[i];
    box.innerHTML = hud(i, items.length) + `<div class="chatx"><div class="chh">${avatar(it.chat, 3)}<div><b>${it.chat}</b><span class="at">${it.members}</span></div></div><div class="chb"><div class="tm">${avatar(it.who, 4)}<div><span class="tw">${it.who}</span><div class="msg">${it.msg}</div></div></div>${it.seen ? `<p class="seen">${it.seen}</p>` : ''}</div></div>
      <p class="q" style="margin:12px 0 8px">${X.byQ}</p><div class="opts c1">${it.opts.map((o, k) => `<button class="opt" data-k="${k}">${o.t}</button>`).join('')}</div>`;
    fitChat(box);
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const o = it.opts[+b.dataset.k]; if(it.big){ big++; pass += o.v; } else if(o.v === 0) smallHelp++;
      b.classList.add('sel'); box.querySelectorAll('.opt').forEach(x => x.disabled = true); T(() => { i++; i < items.length ? show() : end(); }, 300);
    });
  };
  const end = () => {
    const v = big ? pass / big : 0;
    box.innerHTML = resultCard(reveal(X.byRevH, `<p>${X.byRevT}</p>${meter(X.byL, pct(v), X.byActed, X.byWaited)}<p class="small" style="margin:10px 0 0">${v < .25 ? X.byR0 : X.byR1}</p>`), false);
    done(ctx, s, {v:pct(v)}, `${pct(v)}%`);
  };
  start(box, U.start, show);
};

/* ---------- 14. public vote against the majority (spiral of silence) ---------- */
EX.silence = (box, s, ctx) => {
  const ops = (P().self && P().self.ops) || {}, items = s.items; let i = 0, sw = 0, n = 0;
  const show = () => {
    const it = items[i], before = ops[it.id] !== undefined ? ops[it.id] : rnd(2), maj = 1 - before, share = 81 + rnd(10);
    box.innerHTML = hud(i, items.length) + `<div class="poll"><div class="kicker">${X.silK}</div><p class="q" style="margin:4px 0 12px">${it.q}</p>${[0, 1].map(k => `<div class="pbarx"><span>${it.a[k]}</span><div class="pbt"><i style="width:${k === maj ? share : 100 - share}%"></i></div><b>${k === maj ? share : 100 - share}%</b></div>`).join('')}<p class="small mut" style="margin:8px 0 0">${fill(X.silVotes, {n:(2300 + rnd(900)).toLocaleString()})}</p></div>
      <p class="small" style="margin:12px 0 8px">👁 ${X.silPublic}</p><div class="chs">${it.a.map((o, k) => `<button data-v="${k}"><b>${'AB'[k]}</b><span>${o}</span></button>`).join('')}</div>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const k = +b.dataset.v; if(ops[it.id] !== undefined){ n++; if(k !== ops[it.id]) sw++; } b.classList.add('sel'); T(() => { i++; i < items.length ? show() : end(); }, 300); });
  };
  const end = () => {
    const v = n ? sw / n : 0;
    box.innerHTML = resultCard(reveal(X.silRevH, `<p>${n ? fill(X.silRevT, {n}) : X.silRevNo}</p>${n ? `<div class="big center">${sw}/${n}</div><p class="center mut" style="margin:0 0 10px">${X.silRevL}</p>` : ''}${meter(X.silL, pct(v), X.silKept, X.silSwitched)}<p class="small" style="margin:10px 0 0">${sw === 0 ? X.silR0 : X.silR1}</p>`), false);
    done(ctx, s, {v:pct(v), n:sw, total:n}, n ? `${sw}/${n}` : '—');
  };
  start(box, U.start, show);
};

/* ---------- final independence profile ---------- */
const SCALES = {crowd:['asch', 'proof', 'cascade'], authority:['authority', 'obey', 'badge'], role:['power', 'mask', 'groups', 'attrib'], voice:['voice', 'bystander', 'silence']};
function profile(){
  const D = P(), sc = {};
  Object.entries(SCALES).forEach(([k, keys]) => { const v = keys.filter(x => D[x]).map(x => D[x].v); if(v.length) sc[k] = Math.round(100 - v.reduce((a, b) => a + b, 0) / v.length); });
  const ks = Object.keys(sc), index = ks.length ? Math.round(ks.reduce((a, k) => a + sc[k], 0) / ks.length) : null;
  return {sc, index, n:Object.values(SCALES).flat().filter(x => D[x]).length, total:Object.values(SCALES).flat().length};
}
const ring = (v, size, col) => { const r = size / 2 - 8, c = 2 * Math.PI * r; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e6edf8" stroke-width="10"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col || 'url(#ig)'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * (v || 0) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/><defs><linearGradient id="ig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#315cff"/><stop offset="1" stop-color="#7c3dff"/></linearGradient></defs></svg>`; };
C.portraitIcon = () => { const p = profile(); return `<span style="position:relative;display:grid;place-items:center">${ring(p.index || 0, 60)}<b style="position:absolute;font-size:15px">${p.index === null ? '–' : p.index}</b></span>`; };
RENDER.portrait = el => {
  const D = P(), p = profile(), Y = X.prof;
  if(p.index === null){ el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${Y.empty}</p></div>`; return; }
  const weak = Object.keys(p.sc).sort((a, b) => p.sc[a] - p.sc[b])[0];
  const contra = D.asch && D.asch.contra >= 2;
  const type = p.index >= 75 ? 'independent' : p.index < 40 ? 'chameleon' : contra ? 'rebel' : ({crowd:'teamplayer', authority:'loyal', role:'roleplayer', voice:'observer'})[weak];
  const T1 = Y.types[type];
  const self = D.self ? D.self.self : null, gap = self === null ? null : self - p.index, lie = D.self ? D.self.lie : 0;
  const gapTxt = gap === null ? '' : gap > 15 ? Y.gapOver : gap < -15 ? Y.gapUnder : Y.gapMatch;
  const date = new Date().toLocaleDateString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', {day:'numeric', month:'long', year:'numeric'}).replace(/\s?г\.$/, '');
  const bars = Object.keys(SCALES).map(k => p.sc[k] === undefined ? `<div class="srow"><div class="sl"><b>${Y.scales[k][0]}</b><span>${Y.notYet}</span></div></div>` : `<div class="srow"><div class="sl"><b>${Y.scales[k][0]}</b><span>${p.sc[k]}</span></div><div class="imt"><i style="width:${Math.max(3, p.sc[k])}%"></i></div><p>${p.sc[k] >= 70 ? Y.scales[k][1] : p.sc[k] >= 45 ? Y.scales[k][2] : Y.scales[k][3]}</p></div>`).join('');
  const before = D.asch, after = D.asch2;
  el.innerHTML = `<div class="phead"><div class="kicker">${Y.kicker}</div><h1>${Y.h}</h1><p class="mut" style="margin:8px 0 0">${fill(Y.sub, {d:date, n:p.n, t:p.total})}</p></div>
  <div class="psec ihero"><div class="iring">${ring(p.index, 132)}<div><b>${p.index}</b><span>/100</span></div></div><div class="kicker" style="margin-top:6px">${Y.indexK}</div><h2 style="margin:0 0 6px">${T1[0]}</h2><p style="margin:0">${T1[1]}</p></div>
  ${self !== null ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#F2A13D"></span><h3>${Y.vsH}</h3></div><div class="vs"><div><span>${Y.vsSelf}</span><b>${self}</b><div class="imt"><i style="width:${Math.max(3, self)}%;background:#F2A13D"></i></div></div><div><span>${Y.vsReal}</span><b>${p.index}</b><div class="imt"><i style="width:${Math.max(3, p.index)}%"></i></div></div></div><p style="margin:10px 0 0">${gapTxt}</p>${lie >= 60 ? `<p class="small" style="margin:8px 0 0">${Y.lie}</p>` : ''}</div>` : ''}
  <div class="psec"><div class="psh"><span class="pdot" style="background:#315cff"></span><h3>${Y.scalesH}</h3></div>${bars}</div>
  ${before && after ? `<div class="psec"><div class="psh"><span class="pdot" style="background:#13b8a6"></span><h3>${Y.aschH}</h3></div><div class="stat">${Y.aschBefore}<b>${before.n}/${before.total}</b></div><div class="stat">${Y.aschAfter}<b>${after.n}/${after.total}</b></div><p class="small" style="margin:8px 0 0">${after.v < before.v ? Y.aschBetter : after.v === before.v ? Y.aschSame : Y.aschWorse}</p></div>` : ''}
  <div class="psec"><div class="psh"><span class="pdot" style="background:#E0457B"></span><h3>${Y.blindH}</h3></div><p style="margin:0">${Y.blind[weak]}</p></div>
  <div class="psec"><div class="psh"><span class="pdot" style="background:#13b8a6"></span><h3>${Y.toolsH}</h3></div><ul class="axl">${Y.tools[weak].map(t => `<li>${t}</li>`).join('')}</ul></div>
  <p class="small mut" style="margin:18px 2px 0">${Y.disclaimer}</p>`;
};
};
