/* Contrechamp — Le Réseau : chaque parcours est une ligne de métro posée sur l'axe du temps, chaque film une station */
const LCOL = ['#e4002b', '#ffcd00', '#2f7bf5', '#00a651', '#f68a1e', '#a066e0', '#00b2a9', '#ff4fa3', '#8dc63f', '#c98b5a', '#ff6f61', '#5c6bf0', '#c0ca33', '#26c6da', '#d05ce3', '#ff9b3d', '#7d8cff', '#f25c8a', '#4fc36b', '#ffe066', '#3fa9f5', '#b06ad9', '#1fb89a', '#ff7a45', '#9ccc65'];
let CUSTOM = [];
async function loadCustom() { if (S.db) { try { const q = await S.db.collection('parcours').get(); CUSTOM = q.docs.map(d => structuredClone(d.data())).filter(p => p?.id && p.f?.length); return CUSTOM; } catch { } } CUSTOM = ls.get('parcours', []); return CUSTOM; }
function allLines() { return [...S.content.parcours.map((p, i) => ({ ...p, num: String(i + 1), c: LCOL[i % LCOL.length] })), ...CUSTOM.map((p, i) => ({ ...p, num: 'C' + (i + 1), c: LCOL[(i * 7 + 3) % LCOL.length] }))]; }
function stationsOf(p) { return p.f.map(x => { const [t, y] = x.split('@'); const f = findFilm(t, +y) || addFilm({ t, y: +y, g: ['dr'], src: 'stub' }); return f; }); }
function lineOf(id) { return allLines().find(l => l.id === id); }
function linesWith(fid_) { return allLines().filter(l => stationsOf(l).some(f => f.id === fid_)); }
function lineCards(n) {
  const L = n ? allLines().slice(0, n) : allLines();
  return L.map(l => { const st = stationsOf(l); const seen = st.filter(f => isSeen(f.id)).length; const fan = [st[0], st[Math.floor(st.length / 2)], st[st.length - 1]]; return `<a class="lcard glass" href="#ligne-${esc(l.id)}"><span class="num" style="background:${l.c}">${esc(l.num)}</span><h3>${esc(l.t)}</h3><p>${esc(l.n)} · ${plural(st.length, 'station')}</p><div class="prog"><div class="t"><i style="width:${Math.round(seen / st.length * 100)}%;background:${l.c}"></i></div><span>${seen}/${st.length}</span></div><div class="fan">${fan.map(f => `<div>${posterHTML(f)}</div>`).join('')}</div></a>`; }).join('');
}

async function viewReseau() {
  await loadCustom();
  const L = allLines();
  setView(`<div class="wrap pt"><div class="sech"><div><div class="lab">${L.length} lignes · ${new Set(L.flatMap(l => l.f)).size} stations · de 1920 à aujourd'hui</div><h1 style="font-size:clamp(60px,10vw,130px)">Le Réseau</h1><p class="serif" style="font-size:clamp(20px,2.2vw,28px);color:var(--mut);max-width:40ch">Chaque parcours est une ligne. Chaque film, une station. Les correspondances relient les chemins de la culture ciné.</p></div></div>
   <div class="map glass" id="map"><div class="leg glass">Glissez pour vous déplacer · molette ou pincement pour zoomer · touchez une station</div><div class="ctl"><button class="glass" id="mz1" aria-label="Zoomer">+</button><button class="glass" id="mz0" aria-label="Dézoomer">−</button><button class="glass" id="mzr" aria-label="Recentrer">⤢</button></div></div>
   <section class="sec"><div class="sech"><div><div class="lab">Montez à bord</div><h2>Les lignes</h2></div></div><div class="lines">${lineCards()}</div></section>
   <section class="sec ai-only"><div class="glass panel"><div class="lab">Ligne sur mesure</div><h2 style="font-size:34px;margin:8px 0 6px">Ouvrez votre propre ligne</h2><p class="mut" style="margin:0 0 14px">Un thème, une lacune, une obsession : le Critique trace une ligne de 8 à 12 stations, partagée avec vos amis.</p><form id="pcF" style="display:flex;gap:10px;flex-wrap:wrap"><input type="text" id="pcI" placeholder="Ex. le cinéma de Hong Kong des années 90, les films de procès…" style="flex:1;min-width:220px"><button class="btn">Tracer la ligne</button></form><div id="pcO"></div></div></section></div>
   <div class="tip glass" id="tip"></div>`, { col: '#3a3aa0' });
  drawMap($('#map'), L);
  const f = $('#pcF'); if (f) f.onsubmit = async e => {
    e.preventDefault(); const v = $('#pcI').value.trim(); if (!v) return; const o = $('#pcO'); o.innerHTML = '<p><span class="spin"></span> Le Critique trace la ligne…</p>';
    try {
      const r = await askJSON(`${CRITIC}\n\nCompose un parcours cinéphile sur le thème : « ${v} ». 8 à 12 œuvres réelles, dans l'ordre idéal de découverte (du plus accessible au plus exigeant), en incluant des œuvres peu connues.${S.me ? '\nTiens compte de ce profil (évite ce qui est déjà vu) :\n' + profileDigest(S.me, 25) : ''}\nRéponds en JSON : {"t": titre du parcours, "i": introduction de 2-3 phrases, "n": "Débutant"|"Amateur"|"Connaisseur"|"Averti", "films": [{"t": titre international, "y": année}]}`);
      const id = 'c' + Date.now().toString(36);
      const p = { id, t: String(r.t || v).slice(0, 120), i: String(r.i || ''), n: String(r.n || 'Amateur'), f: (r.films || []).filter(x => x && x.t).slice(0, 14).map(x => String(x.t).replace(/@/g, ' ') + '@' + (parseInt(x.y) || 0)), by: S.uid || '' };
      if (S.db) { try { await S.db.doc('parcours/' + id).set(p); } catch { } } else { const LL = ls.get('parcours', []); LL.push(p); ls.set('parcours', LL); }
      CUSTOM.push(p); location.hash = 'ligne-' + id;
    } catch (er) { o.innerHTML = `<p class="mut">${esc(aiMsg(er))}</p>`; }
  };
}

function drawMap(box, L) {
  const Y0 = 1915, Y1 = 2028, DX = 30, PADL = 40, TOP = 80, ROW = 58;
  /* ordre des voies : les lignes qui partagent des stations sont voisines */
  const sts = L.map(stationsOf); const sh = (a, b) => sts[a].filter(f => sts[b].includes(f)).length;
  const order = [0]; const left = new Set(L.map((_, i) => i).slice(1));
  while (left.size) { const last = order[order.length - 1]; let best = null, bs = -1; for (const j of left) { const v = sh(last, j) * 10 - Math.abs(j - last) * .01; if (v > bs) { bs = v; best = j; } } order.push(best); left.delete(best); }
  const row = new Map(order.map((li, r) => [li, r]));
  const X = y => PADL + 260 + (Math.max(Y0, y) - Y0) * DX;
  const W = X(Y1) + 80, H = TOP + L.length * ROW + 40;
  const pos = new Map();
  const stationEls = [];
  let tracks = '', labels = '', dots = '', pills = '';
  L.forEach((l, li) => {
    const y = TOP + row.get(li) * ROW + 20; const S_ = sts[li]; const used = new Map();
    const pts = S_.map(f => { let x = X(f.y || 1915); const k = Math.round(x); const n = used.get(k) || 0; used.set(k, n + 1); x += n * 18; return { f, x, y }; });
    const xs = pts.map(p => p.x); const mn = Math.min(...xs), mx = Math.max(...xs);
    tracks += `<line x1="${mn}" y1="${y}" x2="${mx}" y2="${y}" stroke="${l.c}" stroke-width="9" stroke-linecap="round" data-line="${esc(l.id)}" style="cursor:pointer"/>`;
    labels += `<g data-line="${esc(l.id)}" style="cursor:pointer"><circle cx="${mn - 34}" cy="${y}" r="17" fill="${l.c}"/><text x="${mn - 34}" y="${y + 6}" text-anchor="middle" font-family="Anton,Impact" font-size="17" fill="#0a0a0c">${esc(l.num)}</text><text x="${mn - 60}" y="${y + 5}" text-anchor="end" font-family="Inter" font-weight="700" font-size="13" fill="rgb(244 241 234/.85)">${esc(l.t.length > 34 ? l.t.slice(0, 33) + '…' : l.t)}</text></g>`;
    pts.forEach(p => { const arr = pos.get(p.f.id) || []; arr.push({ ...p, l }); pos.set(p.f.id, arr); });
  });
  for (const [id, arr] of pos) {
    const f = arr[0].f; const seen = isSeen(id);
    if (arr.length > 1) { const ys = arr.map(a => a.y); const x = arr[0].x; pills += `<rect x="${x - 9}" y="${Math.min(...ys) - 11}" width="18" height="${Math.max(...ys) - Math.min(...ys) + 22}" rx="9" fill="rgb(244 241 234/.9)" stroke="#0a0a0c" stroke-width="2.5"/>`; arr.forEach(a => a.x = x); }
    arr.forEach(a => { dots += `<g class="st" data-f="${esc(id)}" style="cursor:pointer"><circle cx="${a.x}" cy="${a.y}" r="16" fill="transparent"/><circle cx="${a.x}" cy="${a.y}" r="${arr.length > 1 ? 7 : 8}" fill="${seen ? '#f2c14e' : '#f4f1ea'}" stroke="${arr.length > 1 ? '#0a0a0c' : a.l.c}" stroke-width="${arr.length > 1 ? 3 : 4}"/></g>`; });
  }
  let grid = ''; for (let y = 1920; y <= 2020; y += 10) { const x = X(y); grid += `<line x1="${x}" y1="${TOP - 30}" x2="${x}" y2="${H}" stroke="rgb(255 255 255/.06)"/><text x="${x + 6}" y="${TOP - 36}" font-family="Anton,Impact" font-size="22" fill="rgb(244 241 234/.35)">${y}</text>`; }
  box.insertAdjacentHTML('beforeend', `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}${tracks}${pills}${dots}${labels}</svg>`);
  const svg = box.querySelector('svg'); const tip = $('#tip');
  let s = 1, tx = 0, ty = 0;
  const apply = () => { svg.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; };
  const fit = () => { const bw = box.clientWidth, bh = box.clientHeight; s = bw < 700 ? .55 : .72; const yr = 1952; tx = Math.min(0, -(X(yr) * s) + bw * .25); ty = 10; apply(); };
  const zoomAt = (f, cx, cy) => { const ns = Math.max(.25, Math.min(2.5, s * f)); tx = cx - (cx - tx) * (ns / s); ty = cy - (cy - ty) * (ns / s); s = ns; apply(); };
  fit();
  const ptrs = new Map(); let lastD = 0, moved = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('.ctl,.leg')) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); box.setPointerCapture(e.pointerId); moved = 0; });
  box.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); const dx = e.clientX - p.x, dy = e.clientY - p.y; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { tx += dx; ty += dy; moved += Math.abs(dx) + Math.abs(dy); apply(); }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const r = box.getBoundingClientRect(); if (lastD) zoomAt(d / lastD, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); lastD = d; moved = 99; }
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastD = 0; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); const r = box.getBoundingClientRect(); if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); else { tx -= e.deltaX; apply(); } }, { passive: false });
  $('#mz1').onclick = () => zoomAt(1.3, box.clientWidth / 2, box.clientHeight / 2); $('#mz0').onclick = () => zoomAt(1 / 1.3, box.clientWidth / 2, box.clientHeight / 2); $('#mzr').onclick = fit;
  svg.addEventListener('click', e => {
    if (moved > 6) return;
    const st = e.target.closest('.st'); if (st) { location.hash = 'film-' + st.dataset.f; return; }
    const ln = e.target.closest('[data-line]'); if (ln) location.hash = 'ligne-' + ln.dataset.line;
  });
  svg.addEventListener('pointerover', e => {
    const st = e.target.closest('.st'); if (!st) return; const f = S.byId.get(st.dataset.f); if (!f) return;
    const ls_ = (pos.get(f.id) || []).map(a => a.l);
    tip.innerHTML = `<div class="po">${posterHTML(f)}</div><b>${esc(title(f))}</b><small>${esc(f.y || '')}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}${isSeen(f.id) ? ' · <span class="gold">vu</span>' : ''}</small><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${ls_.map(l => `<span style="background:${l.c};color:#0a0a0c;border-radius:999px;padding:1px 8px;font-family:Anton;font-size:12px">${esc(l.num)}</span>`).join('')}</div>`;
    const r = st.getBoundingClientRect(); const x = Math.min(innerWidth - 226, Math.max(8, r.left + r.width / 2 - 105)); const y = r.top > 330 ? r.top - 320 : r.bottom + 12;
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('on');
  });
  svg.addEventListener('pointerout', e => { if (e.target.closest('.st')) tip.classList.remove('on'); });
  box.addEventListener('pointerleave', () => tip.classList.remove('on'));
}

/* ---------- le voyage sur une ligne ---------- */
async function viewLigne(id) {
  let l = lineOf(id); if (!l) { await loadCustom(); l = lineOf(id); }
  if (!l) return viewReseau();
  const st = stationsOf(l); const start = Math.max(0, st.findIndex(f => !isSeen(f.id)));
  setView(`<section class="trip"><div class="bd" id="tbd"></div>
    <div class="wrap">
     <div class="head glass"><span class="num" style="background:${l.c}">${esc(l.num)}</span><b>${esc(l.t)}</b><span class="mut sm" id="tcount"></span><a class="btn gl sm" href="#reseau" style="min-height:34px">Plan</a></div>
     <p class="serif" style="text-align:center;font-size:clamp(19px,2vw,25px);max-width:52ch;margin:18px auto 0;color:rgb(244 241 234/.82)">${esc(l.i)}</p>
     <div id="tcf" style="margin-top:6px"></div>
     <div style="text-align:center;margin-top:4px"><div class="lab" id="tst"></div><h2 id="ttl" style="font-size:clamp(40px,6vw,76px);margin:8px 0"></h2><div class="mut" id="tmeta"></div><div class="chips" id="tcorr" style="justify-content:center;margin-top:14px"></div></div>
     <div class="strip" id="strip"></div>
     <div class="ctrl glass" id="ctrl">
      <button class="ib" id="tprev" aria-label="Station précédente">${ARW('l')}</button>
      <div class="now"><div class="po" id="tnp"></div><div><b id="tnt"></b><small id="tnn"></small></div></div>
      <button class="ib" id="tnext" aria-label="Station suivante">${ARW('r')}</button>
      <button class="btn sm" id="tgo">Fiche</button><button class="pill" id="tseen">Vu</button>
     </div>
     <div class="ai-only" style="text-align:center;margin-top:26px"><button class="btn gl sm" id="pWhy">Pourquoi cet ordre ?</button><div class="glass panel prose" id="pWhyO" style="margin:16px auto 0;text-align:left" hidden></div></div>
    </div></section>`, daFilm(st[start]), '');
  let cur = start;
  const drawStrip = () => {
    const n = st.length, gap = 64, w = Math.max(n * gap + 40, 300);
    $('#strip').innerHTML = `<svg width="${w}" height="66" viewBox="0 0 ${w} 66" style="margin:0 auto"><line x1="30" y1="33" x2="${30 + (n - 1) * gap}" y2="33" stroke="${l.c}" stroke-width="8" stroke-linecap="round"/>${st.map((f, k) => `<g data-k="${k}" style="cursor:pointer"><circle cx="${30 + k * gap}" cy="33" r="${k === cur ? 14 : 9}" fill="${isSeen(f.id) ? '#f2c14e' : '#f4f1ea'}" stroke="${k === cur ? '#0a0a0c' : l.c}" stroke-width="${k === cur ? 4 : 4}"/><text x="${30 + k * gap}" y="${k === cur ? 38 : 37}" text-anchor="middle" font-family="Anton" font-size="${k === cur ? 13 : 10}" fill="#0a0a0c">${k + 1}</text></g>`).join('')}</svg>`;
    $$('#strip [data-k]').forEach(g => g.onclick = () => cf.go(+g.dataset.k));
    const sv = $('#strip svg'); const sx = 30 + cur * gap - $('#strip').clientWidth / 2; $('#strip').scrollTo({ left: Math.max(0, sx), behavior: 'smooth' });
    $('#tcount').textContent = `${st.filter(f => isSeen(f.id)).length}/${n} vues`;
  };
  const onChange = (f, k) => {
    cur = k; applyDA(daFilm(f));
    $('#tbd').innerHTML = backHTML(f);
    $('#tst').innerHTML = `Station ${k + 1} sur ${st.length}${k === st.length - 1 ? ' · terminus' : ''}`;
    $('#ttl').innerHTML = tt(f); $('#tmeta').textContent = [f.y, f.d.join(', '), f.co.map(c => COUNTRIES[c] || c).join(', ')].filter(Boolean).join(' · ');
    const corr = linesWith(f.id).filter(x => x.id !== l.id);
    $('#tcorr').innerHTML = corr.map(x => `<a class="chip" href="#ligne-${esc(x.id)}"><span style="background:${x.c};color:#0a0a0c;border-radius:999px;padding:0 8px;font-family:Anton">${esc(x.num)}</span> Correspondance : ${esc(x.t)}</a>`).join('');
    $('#tnp').innerHTML = posterHTML(f); $('#tnt').textContent = title(f);
    const nx = st[k + 1]; $('#tnn').textContent = nx ? 'Prochain arrêt : ' + title(nx) : 'Terminus';
    const sb = $('#tseen'); const on = isSeen(f.id); sb.classList.toggle('on', on); sb.textContent = on ? '✓ Vu' : 'Vu ?'; sb.disabled = !!S.me?.map?.has(f.id);
    drawStrip();
    if (window.CC_SITE && !hasBack(f)) upgradeBack(f).then(() => { if (cur === k && hasBack(f)) $('#tbd').innerHTML = backHTML(f); });
  };
  const cf = coverflow($('#tcf'), st, { start, onChange, label: (f, k) => 'station ' + (k + 1) });
  $('#tprev').onclick = () => cf.prev(); $('#tnext').onclick = () => cf.next();
  $('#tgo').onclick = () => location.hash = 'film-' + st[cf.i].id;
  $('#tseen').onclick = () => { const f = st[cf.i]; if (S.me?.map?.has(f.id)) return; S.state.seen[f.id] ? delete S.state.seen[f.id] : (S.state.seen[f.id] = 1); saveState(); onChange(f, cf.i); };
  const w = $('#pWhy'); if (w) w.onclick = async () => { w.disabled = true; const o = $('#pWhyO'); o.hidden = false; o.innerHTML = '<p><span class="spin"></span></p>'; try { await ask(`${CRITIC}\n\nVoici une ligne du « Réseau » de Contrechamp, « ${l.t} » : ${st.map(x => x.t + ' (' + x.y + ')').join(', ')}.\nExplique en 2 paragraphes vivants la logique de cet ordre et ce que le spectateur va apprendre station après station. Écris chaque titre [[Titre|année]].${S.me ? ' Ce spectateur a déjà vu : ' + st.filter(x => isSeen(x.id)).map(x => x.t).join(', ') + '. Dis-lui quoi regarder ensuite et pourquoi.' : ''}`, { onText: ({ text }) => { o.innerHTML = md(text); } }); } catch (er) { o.innerHTML = `<p class="mut">${esc(aiMsg(er))}</p>`; } w.disabled = false; };
}
