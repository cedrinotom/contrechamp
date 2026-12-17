/* Contrechamp — recherche universelle (Cmd+K / Ctrl+K).
   Instantanée sur la base locale (titres VO, français et originaux, personnes, genres, ambiances, pays, décennies, Univers),
   tolérante aux fautes et aux accents ; puis, après un court délai, TMDB (œuvres hors base) et le plein texte des synopsis.
   Les requêtes obsolètes sont annulées. Aucun appel à l'IA pendant la frappe. */
const qI = $('#q');
const CK = { el: null, sel: 0, items: [], ctl: null, timer: 0, last: '' };
const compact = s => norm(s).replace(/ /g, '');
function filmKeys(f) { if (!f._k) { f._k = norm([f.t, f.fr, f.o].filter(Boolean).join(' ')); f._kc = f._k.replace(/ /g, ''); } return f; }
function scoreText(q, qc, k, kc) {
  if (k === q) return 100; if (k.startsWith(q)) return 80; if ((' ' + k).includes(' ' + q)) return 65; if (kc.includes(qc)) return 50;
  const words = q.split(' '); if (words.length > 1 && words.every(w => k.includes(w))) return 45; // mots dans le désordre
  if (qc.length >= 5 && (kc[0] === qc[0] || kc[1] === qc[1])) { const pre = kc.slice(0, qc.length + 1); const d = lev(qc, pre.slice(0, qc.length)); if (d <= (qc.length >= 9 ? 2 : 1)) return 40 - d * 5; }
  return 0;
}
function searchAll(q) {
  const n = norm(q), c = compact(q); if (n.length < 2) return [];
  const R = [];
  // requêtes très courtes (1 ou 2 lettres) : seulement les débuts de mots, sinon des dizaines de milliers de résultats
  const minS = n.length < 3 ? 65 : 1;
  // on ne garde que les meilleurs au fil de l'eau (pas de grand tri) : coût constant par œuvre
  const top = (arr, item, sc, max) => { if (arr.length >= max && sc <= arr[arr.length - 1][1]) return; let i = arr.length; while (i && arr[i - 1][1] < sc) i--; arr.splice(i, 0, [item, sc]); if (arr.length > max) arr.pop(); };
  const fl = [], se = [];
  for (const f of S.films) { filmKeys(f); const s = scoreText(n, c, f._k, f._kc); if (s >= minS) top(f.k === 's' ? se : fl, f, s + Math.min(12, Math.log10((f.vc || (f.cn ? 3000 : 50)) + 1) * 3) + (f.cn ? 3 : 0), f.k === 's' ? 3 : 7); }
  if (fl.length) R.push(['Films', fl.map(([f]) => ({ kind: 'film', f }))]);
  if (se.length) R.push(['Séries', se.map(([f]) => ({ kind: 'film', f }))]);
  // personnes : index du catalogue (identifiants TMDB) ; les personnes des fiches historiques seulement s'il n'est pas chargé
  const P = []; const seen = new Set();
  if (CAT.people) for (const p of CAT.people.values()) { const s = scoreText(n, c, p.k, p.kc || (p.kc = p.k.replace(/ /g, ''))); if (s >= minS) top(P, { kind: 'person', id: p.id, n: p.n, ph: p.ph, roles: p.roles, cnt: p.cnt }, s + Math.min(10, p.cnt), 8); }
  else for (const p of people().values()) { const k = p._k || (p._k = norm(p.n)); const s = scoreText(n, c, k, p._kc || (p._kc = k.replace(/ /g, ''))); if (s >= minS) top(P, { kind: 'person', id: 0, n: p.n, roles: (p.dir.length ? 'R' : '') + (p.act.length ? 'A' : ''), cnt: p.dir.length + p.act.length }, s + Math.min(10, p.dir.length + p.act.length), 8); }
  P.sort((a, b) => b[1] - a[1]); if (P.length) R.push(['Personnes', P.slice(0, 5).map(x => x[0]).filter(x => !seen.has(x.n) && seen.add(x.n))]);
  // facettes
  const F = [];
  const tryF = (label, sub, facet) => { const k = norm(label); if (k.includes(n) || (n.length >= 4 && lev(n, k.slice(0, n.length)) <= 1)) F.push({ kind: 'facet', label, sub, facet }); };
  Object.entries(GENRES).forEach(([k, g]) => tryF(g.n, 'Genre', 'genre:' + k));
  Object.entries(MOODS).forEach(([k, m]) => tryF(m, 'Ambiance', 'mood:' + k));
  Object.entries(AES).forEach(([k, a]) => tryF(a, 'Univers visuel', 'aes:' + k));
  FEEL.forEach(e => tryF(e.t, 'Émotion', 'feel:' + e.k));
  Object.entries(COUNTRIES).forEach(([k, v]) => tryF(v, 'Pays', 'country:' + k));
  const dm = n.match(/(?:annees|annee|decennie|^)\s*(19|20)?(\d)0\s*s?$/); if (dm) { const d = dm[1] ? +(dm[1] + dm[2] + '0') : (+dm[2] >= 2 ? 1900 + +dm[2] * 10 : 2000 + +dm[2] * 10); F.push({ kind: 'facet', label: 'Les années ' + String(d).slice(2) + ' (' + d + ')', sub: 'Décennie', facet: 'decade:' + d }); }
  (window.UNIVERS || []).forEach(u => { if (norm(u.t).includes(n)) F.push({ kind: 'univers', label: u.t, sub: 'Univers', id: u.id }); });
  if (F.length) R.push(['Genres, ambiances, pays et collections', F.slice(0, 6)]);
  return R;
}
function ckOpen(q = '') {
  if (!CK.el) {
    const el = document.createElement('div'); el.id = 'cmdk'; el.className = 'cmdk';
    el.innerHTML = `<div class="cmdk-dim" data-ckx></div><div class="cmdk-box mat-deep" role="dialog" aria-modal="true" aria-label="Recherche"><div class="cmdk-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="ckI" type="search" autocomplete="off" spellcheck="false" placeholder="Un film, une personne, un genre, une ambiance…" aria-label="Rechercher" aria-controls="ckL" role="combobox" aria-expanded="true"><kbd>Échap</kbd></div><div class="cmdk-list" id="ckL" role="listbox"></div><div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> naviguer · <kbd>Entrée</kbd> ouvrir</span><span id="ckState"></span></div></div>`;
    document.body.append(el); CK.el = el;
    el.querySelector('[data-ckx]').onclick = ckClose;
    // la recherche part quand la frappe marque une courte pause : chaque lettre s'affiche immédiatement
    $('#ckI').addEventListener('input', () => { clearTimeout(CK.deb); CK.deb = setTimeout(() => ckRun($('#ckI').value), 90); });
    $('#ckI').addEventListener('keydown', ckKeys);
  }
  CK.lastFocus = document.activeElement; CK.el.classList.add('on'); document.documentElement.classList.add('ck-open');
  const i = $('#ckI'); i.value = q; i.focus(); ckRun(q);
  if (CAT.state !== 'ready' || !CAT.people) Promise.all([loadCatalog(), loadPeople()]).then(() => { if (CK.el?.classList.contains('on')) ckRun($('#ckI').value); });
}
function ckClose() { if (!CK.el) return; CK.el.classList.remove('on'); document.documentElement.classList.remove('ck-open'); CK.ctl?.abort(); CK.lastFocus?.focus?.({ preventScroll: true }); }
function ckRun(q) {
  q = q.trim(); CK.last = q; clearTimeout(CK.timer); CK.ctl?.abort();
  const L = $('#ckL'); let html = ''; CK.items = [];
  if (q.length < 2) {
    const H = S.state.searchHist || [];
    html = H.length ? `<h4>Recherches récentes <button class="lnk sm" id="ckClr">Effacer l'historique</button></h4>` + H.map((h, i) => { CK.items.push({ kind: 'hist', q: h }); return `<div class="ck-it" role="option" data-i="${CK.items.length - 1}"><span class="ck-ic">↺</span><span><b>${esc(h)}</b></span><button class="lnk" data-hx="${i}" aria-label="Retirer ${esc(h)} de l'historique">✕</button></div>`; }).join('') : '';
    html += `<h4>Suggestions</h4>` + [['Je ne sais pas quoi regarder', 'concierge'], ['J\'ai oublié le titre d\'un film', 'oublie'], ['Explorer les Univers', 'univers'], ['Jouer entre amis', 'jouer']].map(([t, h]) => { CK.items.push({ kind: 'nav', h }); return `<div class="ck-it" role="option" data-i="${CK.items.length - 1}"><span class="ck-ic">→</span><span><b>${esc(t)}</b></span></div>`; }).join('');
    L.innerHTML = html; ckWire(); $('#ckState').textContent = CAT.state === 'ready' ? `${CAT.n.toLocaleString('fr-FR')} œuvres dans la base` : CAT.state === 'loading' ? 'Chargement de la base…' : `${S.films.length} œuvres dans la base`; return;
  }
  const R = searchAll(q);
  const item = it => { CK.items.push(it); const i = CK.items.length - 1;
    if (it.kind === 'film') { const f = it.f; return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-th po">${posterHTML(f)}</span><span><b>${esc(title(f))}</b><small>${esc([f.y, KINDS[f.k], f.d[0]].filter(Boolean).join(' · '))}${f.fr && S.tmode !== 'fr' ? ' · ' + esc(f.fr) : ''}</small></span><span class="ck-k">Fiche</span></div>`; }
    if (it.kind === 'person') return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-th r">${it.ph && window.CC_SITE ? `<img src="${TMI(it.ph, 'w185')}" alt="" loading="lazy">` : esc(it.n[0])}</span><span><b>${esc(it.n)}</b><small>${esc([...(it.roles || '')].map(r => ROLE_FR[r]).filter(Boolean).join(', ') || 'Personnalité')}${it.cnt ? ' · ' + plural(it.cnt, 'œuvre') + ' dans la base' : ''}</small></span><span class="ck-k">Personne</span></div>`;
    if (it.kind === 'ext') return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-th po">${it.p ? `<img src="${TMI(it.p, 'w185')}" alt="" loading="lazy">` : ''}</span><span><b>${esc(it.fr || it.t)}</b><small>${esc([it.y, it.type === 'tv' ? 'Série' : 'Film', it.fr && it.t !== it.fr ? it.t : ''].filter(Boolean).join(' · '))}</small></span><span class="ck-k">Hors base</span></div>`;
    if (it.kind === 'extp') return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-th r">${it.ph ? `<img src="${TMI(it.ph, 'w185')}" alt="" loading="lazy">` : esc(it.n[0])}</span><span><b>${esc(it.n)}</b><small>${esc(it.known.join(', '))}</small></span><span class="ck-k">Personne</span></div>`;
    if (it.kind === 'text') { const f = S.byId.get(it.id) || CAT.byTm.get(it.tm); return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-th po">${f ? posterHTML(f) : ''}</span><span><b>${esc(f ? title(f) : it.t)}</b><small>${esc(it.y)} · correspond à la description</small></span><span class="ck-k">Synopsis</span></div>`; }
    return `<div class="ck-it" role="option" data-i="${i}"><span class="ck-ic">${it.kind === 'ask' ? '✦' : '#'}</span><span><b>${esc(it.label)}</b><small>${esc(it.sub || '')}</small></span></div>`;
  };
  html = R.map(([h, a]) => `<h4>${esc(h)}</h4>` + a.map(item).join('')).join('');
  html += `<h4>Aller plus loin</h4>` + item({ kind: 'ask', label: `Demander au Concierge : « ${q} »`, sub: 'Trois propositions réelles, expliquées', q }) + item({ kind: 'forgot', label: 'J\'ai oublié le titre : décrire mes souvenirs', sub: 'Plusieurs hypothèses, avec ce qui correspond et ce qui reste incertain', q });
  html += `<div id="ckMore">${window.CC_SITE ? '<h4>TMDB et synopsis</h4><div class="ck-wait"><span class="ld"><i></i><i></i></span> Recherche élargie…</div>' : ''}</div>`;
  L.innerHTML = html; CK.sel = 0; ckWire();
  $('#ckState').textContent = R.reduce((a, [, x]) => a + x.length, 0) ? '' : 'Rien dans la base : élargissement à TMDB';
  if (!window.CC_SITE) return;
  CK.timer = setTimeout(async () => {
    const ctl = CK.ctl = new AbortController();
    try {
      const r = await fetch('/api/search?q=' + encodeURIComponent(q), { signal: ctl.signal }); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); if (q !== CK.last) return;
      const ext = (j.ext || []).filter(x => x.type === 'person' ? !CAT.people?.has(x.id) : !CAT.byTm.has(x.tm)).slice(0, 6);
      const txt = (j.text || []).filter(x => !R.some(([, a]) => a.some(it => it.f?.tm === x.tm))).slice(0, 5);
      let h = '';
      if (txt.length) h += '<h4>D\'après les synopsis de la base</h4>' + txt.map(x => item({ kind: 'text', ...x })).join('');
      if (ext.length) h += '<h4>Hors de la base (TMDB)</h4>' + ext.map(x => item(x.type === 'person' ? { kind: 'extp', ...x } : { kind: 'ext', ...x })).join('');
      $('#ckMore').innerHTML = h || (j.tmdb ? '' : '<p class="t-ann" style="padding:8px 14px">Recherche TMDB indisponible : la clé TMDB n\'est pas configurée.</p>'); ckWire();
    } catch (e) { if (e.name !== 'AbortError' && $('#ckMore')) $('#ckMore').innerHTML = '<p class="t-ann" style="padding:8px 14px">La recherche élargie ne répond pas. Les résultats de la base restent disponibles.</p>'; }
  }, 320);
}
function ckWire() {
  $$('#ckL .ck-it').forEach(el => { el.onclick = ev => { if (ev.target.closest('[data-hx]')) return; ckGo(+el.dataset.i); }; el.onmousemove = () => ckSel(+el.dataset.i); });
  $$('#ckL [data-hx]').forEach(b => b.onclick = ev => { ev.stopPropagation(); S.state.searchHist.splice(+b.dataset.hx, 1); saveState(); ckRun(''); });
  $('#ckClr') && ($('#ckClr').onclick = () => { S.state.searchHist = []; saveState(); ckRun(''); });
  ckSel(Math.min(CK.sel, CK.items.length - 1));
}
function ckSel(i) { CK.sel = Math.max(0, i); $$('#ckL .ck-it').forEach(el => { const on = +el.dataset.i === CK.sel; el.classList.toggle('sel', on); el.setAttribute('aria-selected', on); if (on) { el.id = 'ckSel'; $('#ckI').setAttribute('aria-activedescendant', 'ckSel'); } else el.removeAttribute('id'); }); }
function ckKeys(e) {
  if (e.key === 'ArrowDown') { e.preventDefault(); ckSel(Math.min(CK.items.length - 1, CK.sel + 1)); $('#ckSel')?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); ckSel(Math.max(0, CK.sel - 1)); $('#ckSel')?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter') { e.preventDefault(); if (CK.items.length) ckGo(CK.sel); }
  else if (e.key === 'Escape') { e.preventDefault(); ckClose(); }
}
function ckGo(i) {
  const it = CK.items[i]; if (!it) return; const q = $('#ckI').value.trim();
  if (q.length >= 2 && it.kind !== 'hist') { S.state.searchHist = [q, ...(S.state.searchHist || []).filter(x => norm(x) !== norm(q))].slice(0, 10); saveState(); }
  if (it.kind === 'hist') { $('#ckI').value = it.q; return ckRun(it.q); }
  ckClose();
  if (it.kind === 'film') return openSheet({ type: 'film', id: it.f.id });
  if (it.kind === 'person') return openSheet({ type: 'person', pid: it.id || 0, n: it.n });
  if (it.kind === 'extp') return openSheet({ type: 'person', pid: it.id, n: it.n });
  if (it.kind === 'ext') return openSheet({ type: 'film', tm: it.tm, kind: it.type === 'tv' ? 'tv' : 'movie' });
  if (it.kind === 'text') return S.byId.get(it.id) ? openSheet({ type: 'film', id: it.id }) : openSheet({ type: 'film', tm: it.tm });
  if (it.kind === 'facet') { const [facet, v] = it.facet.split(':'); return openSheet({ type: 'facet', facet, v, name: it.label }); }
  if (it.kind === 'univers') { location.hash = 'univers-' + it.id; return; }
  if (it.kind === 'nav') { location.hash = it.h; return; }
  if (it.kind === 'ask') { S.wish = it.q; current = ''; location.hash = 'concierge'; if (location.hash === '#concierge') route(); return; }
  if (it.kind === 'forgot') { S.forgot = it.q; current = ''; location.hash = 'oublie'; if (location.hash === '#oublie') route(); }
}
qI.addEventListener('focus', () => { const v = qI.value; qI.blur(); ckOpen(v); });
qI.addEventListener('mousedown', e => { e.preventDefault(); ckOpen(qI.value); });
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); CK.el?.classList.contains('on') ? ckClose() : ckOpen(); } else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !document.body.classList.contains('ingame')) { e.preventDefault(); ckOpen(); } });
