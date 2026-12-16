/* Contrechamp — navigation, accueil, exploration, genres, personnes, parcours */
const V = $('#view');
let current = '';
function setView(html, da) {
  applyDA(da || null);
  V.innerHTML = `<div class="view">${html}</div>`;
  $$('.nav a,.tabbar a').forEach(a => a.toggleAttribute('aria-current', false));
  const base = (location.hash.slice(1) || 'accueil').split('-')[0];
  const map = { accueil: 'accueil', explorer: 'explorer', genre: 'explorer', film: 'explorer', personne: 'explorer', personnes: 'explorer', parcours: 'parcours', critique: 'critique', quiz: 'quiz', soiree: 'soiree', profil: 'profil' };
  $$(`.nav a[href="#${map[base] || base}"],.tabbar a[href="#${map[base] || base}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
}
function route() {
  const h = location.hash.slice(1) || 'accueil';
  if (h === current && V.firstChild) return; current = h;
  const go = () => {
    if (h === 'accueil') return viewHome();
    if (h === 'explorer') return viewExplore();
    if (h.startsWith('genre-')) return viewGenre(h.slice(6));
    if (h.startsWith('film-')) return viewFilm(h.slice(5));
    if (h === 'personnes') return viewPeople();
    if (h.startsWith('personne-')) return viewPerson(h.slice(9));
    if (h === 'parcours') return viewParcoursList();
    if (h.startsWith('parcours-')) return viewParcours(h.slice(9));
    if (h === 'critique') return viewCritic();
    if (h === 'profil') return viewProfile();
    if (h === 'quiz') return viewQuiz();
    if (h === 'soiree') return viewSoiree();
    return viewHome();
  };
  const run = () => { go(); window.scrollTo({ top: 0, behavior: 'instant' }); V.focus({ preventScroll: true }); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) { try { const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach(pr => pr?.catch?.(() => { })); } catch { run(); } } else run();
}
function rerender() { const h = current; current = ''; if (!['critique', 'quiz', 'soiree'].includes(h.split('-')[0]) || !V.firstChild) route(); else current = h; }
window.addEventListener('hashchange', () => { sres.classList.remove('on'); route(); });

/* ---------- accueil ---------- */
let heroPick = null;
function viewHome() {
  const rec = recos(18); const f = heroPick && S.byId.get(heroPick) || rec[0] || pick(S.films.filter(x => x.cn)); heroPick = f.id;
  const me = S.me; const g = GENRES[f.g[0]];
  const why = me ? `Choisi pour vous d'après vos ${plural(me.n, 'film')} sur Letterboxd.` : `Un incontournable à découvrir. Importez votre Letterboxd pour des choix sur mesure.`;
  const canon = shuffle(S.films.filter(x => x.cn && !isSeen(x.id))).slice(0, 18);
  const niche = shuffle(S.films.filter(x => !x.cn && x.src === 'base' && !['US', 'GB'].includes(x.co[0]) && !isSeen(x.id))).slice(0, 18);
  const series = shuffle(S.films.filter(x => x.k === 's')).slice(0, 14);
  const extra = [...S.extra.values()].slice(-18).reverse();
  setView(`
  <section class="hero"><div class="glow"></div><div class="hin">
    <a class="hpo" href="#film-${esc(f.id)}" aria-label="Ouvrir la fiche">${posterHTML(f, 1)}</a>
    <div><div class="kick">${me ? 'Le Critique vous recommande' : "L'œuvre du jour"}</div>
      <h1>${tt(f)}</h1>
      <div class="meta">${esc(f.y)} · ${f.d.map(d => `<a href="#personne-${slug(d)}" class="ln" style="color:inherit">${esc(d)}</a>`).join(', ')} · ${esc(f.co.map(c => COUNTRIES[c] || c).join(', '))}${g ? ' · ' + esc(g.n) : ''}</div>
      <p class="lead" id="heroLead">${esc(why)}</p>
      <div class="acts"><a class="btn" href="#film-${esc(f.id)}">Voir la fiche</a><button class="btn gh" id="heroNext">Autre suggestion</button></div>
    </div></div></section>
  <section class="sec ai-only"><div class="sech"><div><h2>Demandez au Critique</h2><p>Une envie, une humeur, un film oublié dont vous ne retrouvez que la fin : il connaît tout, des Palmes d'or aux pépites que personne n'a vues.</p></div></div>
    <form class="ask" id="askF"><input type="text" id="askI" placeholder="Un film coréen pas trop violent pour ce soir, à deux…" aria-label="Question au Critique"><button class="btn">Demander</button></form>
    <div class="chips" style="margin-top:12px">${['Un chef-d\'œuvre méconnu des années 70', 'Le film parfait pour une soirée pluie', 'Par où commencer Tarkovski ?', 'Une série courte et brillante'].map(x => `<button class="chip" data-ask="${esc(x)}">${esc(x)}</button>`).join('')}</div></section>
  <section class="sec"><div class="sech"><div><h2>${me ? 'Pour vous' : 'Les incontournables'}</h2><p>${me ? 'Calculé à partir de vos notes : cinéastes aimés, genres, pays, et votre watchlist.' : 'Les films qui fondent une culture cinéma. Ceux que vous avez vus seront marqués.'}</p></div><a class="btn gh sm" href="#explorer">Tout explorer</a></div>${rowOf(me ? rec.slice(1) : canon)}</section>
  <section class="sec"><div class="sech"><div><h2>Par genre</h2><p>Chaque genre a sa propre ambiance : couleurs, typographie, texture.</p></div></div>
    <div class="gtiles">${Object.entries(GENRES).map(([k, g]) => { loadFont(g.f, g.w, g.it); const p = palette(g.c); return `<a class="gtile" href="#genre-${k}" style="background:${g.c};color:${p.dark ? '#fff' : '#111'}"><small>${S.films.filter(f => f.g.includes(k)).length}</small><b style="font-family:'${g.f}';font-weight:${g.w}${g.it ? ';font-style:italic' : ''}">${esc(g.n)}</b></a>`; }).join('')}</div></section>
  <section class="sec"><div class="sech"><div><h2>Parcours</h2><p>Des chemins guidés pour combler vos angles morts, du plus accessible au plus exigeant.</p></div><a class="btn gh sm" href="#parcours">Tous les parcours</a></div>
    <div class="row" style="--w:260px">${S.content.parcours.slice(0, 10).map(ptile).join('')}</div></section>
  <section class="sec"><div class="sech"><div><h2>Hors des sentiers battus</h2><p>Cinéma du monde, auteurs rares, films de festival : là où la culture ciné se joue vraiment.</p></div></div>${rowOf(niche)}</section>
  <section class="sec"><div class="sech"><div><h2>Séries d'exception</h2></div></div>${rowOf(series)}</section>
  ${extra.length ? `<section class="sec"><div class="sech"><div><h2>Ajoutés par la communauté</h2><p>Des œuvres que le Critique a retrouvées pour vous ou vos amis.</p></div></div>${rowOf(extra)}</section>` : ''}
  <section class="sec two">
    <a class="ptile" href="#quiz" style="background:var(--acc);color:var(--aink)"><h3>Quiz entre mordus</h3><p>Quatre niveaux, de débutant à averti, en solo, sur un seul écran ou en direct sur vos téléphones.</p></a>
    <a class="ptile" href="#soiree" style="background:var(--ink);color:var(--bg)"><h3>Mode soirée</h3><p>Le Critique compare les Letterboxd de vos invités et trouve les débats qui fâchent.</p></a>
  </section>`, daFilm(f));
  $('.row[style]')?.querySelectorAll(':scope>*').forEach(x => x.style.flexBasis = 'clamp(230px,30vw,300px)');
  $('#heroNext').onclick = () => { const pool = recos(30).filter(x => x.id !== heroPick); heroPick = pick(pool)?.id; current = ''; route(); };
  $('#askF').onsubmit = e => { e.preventDefault(); const v = $('#askI').value.trim(); if (v) { pendingAsk = v; location.hash = 'critique'; } };
  $$('[data-ask]').forEach(b => b.onclick = () => { pendingAsk = b.dataset.ask; location.hash = 'critique'; });
  getFiche(f.id).then(fi => { if (fi?.edito?.accroche && heroPick === f.id && $('#heroLead')) $('#heroLead').textContent = fi.edito.accroche; });
}
function ptile(p) {
  const films = p.f.map(x => { const [t, y] = x.split('@'); return findFilm(t, +y); }).filter(Boolean);
  const seen = films.filter(f => isSeen(f.id)).length; const pal = palette(p.col);
  return `<a class="ptile" href="#parcours-${esc(p.id)}" style="background:${p.col};color:${pal.dark ? '#fff' : '#111'}"><small style="font-weight:700;opacity:.8">${esc(p.n)} · ${plural(p.f.length, 'œuvre')}</small><h3 style="margin-top:8px">${esc(p.t)}</h3><p>${esc(p.i)}</p><div class="pg"><i style="width:${Math.round(seen / Math.max(1, p.f.length) * 100)}%"></i></div></a>`;
}

/* ---------- recherche globale ---------- */
let pendingAsk = '';
const qI = $('#q'), sres = $('#sres');
let sT, sAbort;
function searchLocal(q, n = 8) {
  const k = norm(q); if (k.length < 2) return { films: [], ppl: [] };
  const words = k.split(' ');
  const films = S.films.map(f => { const hay = norm([f.t, f.fr, f.o].join(' ')); let s = 0; if (hay.startsWith(k)) s = 3; else if (hay.includes(k)) s = 2; else if (words.every(w => hay.includes(w))) s = 1; return [f, s ? s + (f.cn ? .3 : 0) : 0]; }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  const ppl = [...people().values()].filter(p => norm(p.n).includes(k)).sort((a, b) => (b.dir.length * 2 + b.act.length) - (a.dir.length * 2 + a.act.length)).slice(0, 5);
  return { films, ppl };
}
qI.addEventListener('input', () => {
  clearTimeout(sT); const q = qI.value.trim();
  if (q.length < 2) { sres.classList.remove('on'); return; }
  const { films, ppl } = searchLocal(q);
  sres.innerHTML = (films.length ? '<h4>Œuvres</h4>' + films.map(f => `<a href="#film-${esc(f.id)}"><span class="sp">${posterHTML(f)}</span><span><b>${esc(title(f))}</b><br><small>${esc(f.y)} · ${esc(f.d[0] || '')}${f.fr && S.tmode === 'vo' && norm(f.fr) !== norm(f.t) ? ' · ' + esc(f.fr) : ''}</small></span></a>`).join('') : '') +
    (ppl.length ? '<h4>Cinéastes et interprètes</h4>' + ppl.map(p => `<a href="#personne-${esc(p.s)}"><span><b>${esc(p.n)}</b><br><small>${p.dir.length ? plural(p.dir.length, 'réalisation') : ''}${p.dir.length && p.act.length ? ' · ' : ''}${p.act.length ? plural(p.act.length, 'rôle') : ''}</small></span></a>`).join('') : '') +
    (S.sample ? `<h4>Toute l'histoire du cinéma</h4><button id="sAI"><span>🔎</span><span><b>Demander au Critique : « ${esc(q)} »</b><br><small>Retrouve n'importe quelle œuvre, même la plus confidentielle</small></span></button><div id="sAIr"></div>` : '');
  sres.classList.add('on');
  const b = $('#sAI'); if (b) b.onclick = () => aiSearch(q);
});
qI.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = sres.querySelector('a'); if (a) { location.hash = a.getAttribute('href').slice(1); close(); } else if (S.sample) aiSearch(qI.value.trim()); } if (e.key === 'Escape') close(); });
function close() { sres.classList.remove('on'); qI.blur(); }
document.addEventListener('click', e => { if (!e.target.closest('.srch')) sres.classList.remove('on'); else if (e.target.closest('.sres a')) setTimeout(() => { sres.classList.remove('on'); qI.value = ''; }, 50); });
async function aiSearch(q) {
  const box = $('#sAIr'); if (!box) return; box.innerHTML = '<div style="padding:12px"><span class="spin"></span> Le Critique fouille sa mémoire…</div>';
  try {
    const res = await resolveFilms(q, 6);
    if (!res.length) { box.innerHTML = '<div style="padding:12px" class="mut">Aucune œuvre trouvée. Reformulez ?</div>'; return; }
    box.innerHTML = res.map((r, i) => { const ex = findFilm(r.t, r.y); const f = ex || { ...r, id: fid(r.t, r.y), g: r.g, d: r.d, co: r.co, col: r.col || '#555555' }; return `<button data-i="${i}"><span class="sp">${poster({ ...f, g: f.g?.length ? f.g : ['dr'], d: f.d || [], col: /^#[0-9a-f]{6}$/i.test(f.col) ? f.col : '#555555' })}</span><span><b>${esc(r.t)}</b><br><small>${esc(r.y)} · ${esc((r.d || []).join(', '))}${r.fr && norm(r.fr) !== norm(r.t) ? ' · ' + esc(r.fr) : ''}</small></span></button>`; }).join('');
    $$('button[data-i]', box).forEach(b => b.onclick = () => { const r = res[+b.dataset.i]; let f = findFilm(r.t, r.y) || addFilm({ ...r, src: 'ai' }); persistFilm(f); sres.classList.remove('on'); qI.value = ''; location.hash = 'film-' + f.id; });
  } catch (e) { box.innerHTML = `<div style="padding:12px" class="mut">${esc(aiMsg(e))}</div>`; }
}

/* ---------- explorer ---------- */
const XF = { k: '', g: new Set(), era: '', reg: '', st: '', cn: false, sort: 'pop', q: '' };
function viewExplore(preset) {
  if (preset) Object.assign(XF, preset);
  setView(`<section class="sec" style="margin-top:28px"><div class="sech"><div><h1 style="font-size:clamp(40px,6vw,64px)">Découvrir</h1><p class="mut">${S.films.length} œuvres dans le catalogue, et toutes les autres à portée du Critique.</p></div><a class="btn gh sm" href="#personnes">Cinéastes et interprètes</a></div>
  <div class="panel" style="display:grid;gap:14px">
   <div class="chips" id="xk">${[['', 'Tout'], ['f', 'Films'], ['s', 'Séries'], ['d', 'Documentaires']].map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${XF.k === v}">${n}</button>`).join('')}</div>
   <div class="chips" id="xg">${Object.entries(GENRES).map(([k, g]) => `<button class="chip" data-v="${k}" aria-pressed="${XF.g.has(k)}">${esc(g.n)}</button>`).join('')}</div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:10px">
    <select id="xe" aria-label="Époque"><option value="">Toutes les époques</option>${ERAS.map(([n], i) => `<option value="${i}" ${XF.era === String(i) ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <select id="xr" aria-label="Région"><option value="">Toutes les régions</option>${Object.keys(REGIONS).map(r => `<option ${XF.reg === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
    <select id="xs" aria-label="Statut"><option value="">Vus et pas vus</option><option value="no" ${XF.st === 'no' ? 'selected' : ''}>Pas encore vus</option><option value="yes" ${XF.st === 'yes' ? 'selected' : ''}>Déjà vus</option><option value="wl" ${XF.st === 'wl' ? 'selected' : ''}>Dans ma watchlist</option></select>
    <select id="xo" aria-label="Tri"><option value="pop">Pertinence</option><option value="reco" ${XF.sort === 'reco' ? 'selected' : ''}>Recommandés pour moi</option><option value="new" ${XF.sort === 'new' ? 'selected' : ''}>Plus récents</option><option value="old" ${XF.sort === 'old' ? 'selected' : ''}>Plus anciens</option><option value="az" ${XF.sort === 'az' ? 'selected' : ''}>Titre A→Z</option><option value="rnd" ${XF.sort === 'rnd' ? 'selected' : ''}>Au hasard</option></select>
   </div>
   <label class="toggle"><input type="checkbox" id="xc" ${XF.cn ? 'checked' : ''}> Seulement les incontournables</label>
  </div>
  <p class="mut" id="xn" style="margin:18px 0 10px"></p><div class="grid" id="xgrid"></div><div style="text-align:center;margin-top:24px"><button class="btn gh" id="xmore">Voir plus</button></div>
  <div class="panel" style="margin-top:28px;text-align:center"><b>Il vous manque une œuvre ?</b><p class="mut" style="margin:6px 0 12px">Le Critique connaît tout, des courts métrages oubliés aux séries d'animation estoniennes.</p><button class="btn" id="xai">Chercher avec le Critique</button></div></section>`);
  const upd = () => drawExplore(true);
  $$('#xk .chip').forEach(b => b.onclick = () => { XF.k = b.dataset.v; $$('#xk .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); upd(); });
  $$('#xg .chip').forEach(b => b.onclick = () => { const v = b.dataset.v; XF.g.has(v) ? XF.g.delete(v) : XF.g.add(v); b.setAttribute('aria-pressed', XF.g.has(v)); upd(); });
  $('#xe').onchange = e => { XF.era = e.target.value; upd(); }; $('#xr').onchange = e => { XF.reg = e.target.value; upd(); };
  $('#xs').onchange = e => { XF.st = e.target.value; upd(); }; $('#xo').onchange = e => { XF.sort = e.target.value; upd(); }; $('#xc').onchange = e => { XF.cn = e.target.checked; upd(); };
  $('#xmore').onclick = () => drawExplore(false);
  $('#xai').onclick = () => { qI.focus(); toast('Tapez votre recherche, puis « Demander au Critique »'); };
  drawExplore(true);
}
let xList = [], xShown = 0;
function drawExplore(reset) {
  if (reset) {
    let L = S.films.filter(f => (!XF.k || f.k === XF.k) && (!XF.g.size || [...XF.g].every(g => f.g.includes(g))) && (!XF.cn || f.cn));
    if (XF.era !== '') { const [, a, b] = ERAS[+XF.era]; L = L.filter(f => f.y >= a && f.y <= b); }
    if (XF.reg) L = L.filter(f => f.co.some(c => REGIONS[XF.reg].includes(c)));
    if (XF.st === 'no') L = L.filter(f => !isSeen(f.id)); else if (XF.st === 'yes') L = L.filter(f => isSeen(f.id)); else if (XF.st === 'wl') L = L.filter(f => seenInfo(f).wl);
    const s = XF.sort;
    if (s === 'reco') L = recos(L.length, L).concat(L.filter(f => isSeen(f.id)));
    else if (s === 'new') L.sort((a, b) => b.y - a.y); else if (s === 'old') L.sort((a, b) => a.y - b.y); else if (s === 'az') L.sort((a, b) => title(a).localeCompare(title(b), 'fr')); else if (s === 'rnd') L = shuffle(L); else L.sort((a, b) => (b.cn - a.cn) || (hash(a.id) % 97 - hash(b.id) % 97));
    xList = L; xShown = 0; $('#xgrid').innerHTML = '';
    $('#xn').textContent = plural(L.length, 'œuvre') + (S.me ? ' · ' + L.filter(f => isSeen(f.id)).length + ' vues' : '');
  }
  const next = xList.slice(xShown, xShown + 60); xShown += next.length;
  $('#xgrid').insertAdjacentHTML('beforeend', next.map(f => card(f)).join(''));
  $('#xmore').hidden = xShown >= xList.length;
  if (!xList.length) $('#xgrid').innerHTML = '<div class="empty" style="grid-column:1/-1">Aucune œuvre ne correspond. Élargissez les filtres ou demandez au Critique.</div>';
}

/* ---------- genre ---------- */
function viewGenre(k) {
  const g = GENRES[k]; if (!g) return viewExplore();
  const all = S.films.filter(f => f.g.includes(k)); const canon = all.filter(f => f.cn).sort((a, b) => a.y - b.y);
  const seen = all.filter(f => isSeen(f.id)).length;
  const byEra = ERAS.map(([n, a, b]) => [n, all.filter(f => f.y >= a && f.y <= b)]).filter(x => x[1].length);
  const dirs = new Map(); all.forEach(f => f.d.forEach(d => dirs.set(d, (dirs.get(d) || 0) + 1)));
  setView(`<section class="hero"><div class="glow"></div><div style="position:relative;max-width:900px">
    <div class="kick">Genre · ${plural(all.length, 'œuvre')}${S.me ? ' · ' + seen + ' vues' : ''}</div>
    <h1 style="font-size:clamp(52px,10vw,120px)${g.it ? ';font-style:italic' : ''}">${esc(g.n)}</h1>
    <p class="lead" style="margin-top:16px">${esc(g.d)}</p>
    <div class="acts"><button class="btn ai-only" id="gAsk">Le Critique raconte le genre</button><a class="btn gh" href="#explorer" id="gAll">Tout filtrer</a></div>
    <div class="prose" id="gTxt" style="margin-top:18px"></div></div></section>
   ${canon.length ? `<section class="sec"><div class="sech"><div><h2>Les incontournables</h2><p>Dans l'ordre chronologique, pour voir le genre s'inventer.</p></div></div>${rowOf(canon)}</section>` : ''}
   <section class="sec"><div class="sech"><div><h2>Ses maîtres</h2></div></div><div class="chips">${[...dirs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([d, n]) => `<a class="chip" href="#personne-${slug(d)}">${esc(d)} <span class="mut">${n}</span></a>`).join('')}</div></section>
   ${byEra.map(([n, L]) => `<section class="sec"><div class="sech"><div><h2>${n}</h2></div></div>${rowOf(L)}</section>`).join('')}`, { col: g.c, g: k, tex: g.tex });
  $('#gAll').onclick = e => { e.preventDefault(); XF.g = new Set([k]); location.hash = 'explorer'; };
  $('#gAsk').onclick = async () => {
    const b = $('#gAsk'); b.disabled = true; const out = $('#gTxt'); out.innerHTML = '<p><span class="spin"></span> Le Critique rassemble ses souvenirs…</p>';
    try { await ask(`${CRITIC}\n\nRaconte en 4 paragraphes courts l'histoire du genre « ${g.n} » au cinéma, de ses origines à aujourd'hui, à travers le monde (pas seulement Hollywood). Cite des titres précis entre doubles crochets [[Titre international|année]], dont au moins trois œuvres peu connues. Termine par une phrase sur ce qui fait sa vitalité aujourd'hui.${S.me ? '\n\nAdapte un conseil final aux goûts de ce spectateur :\n' + profileDigest(S.me, 20) : ''}`, { onText: ({ text }) => { out.innerHTML = md(text); } }); }
    catch (e) { out.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; } b.disabled = false;
  };
}

/* ---------- personnes ---------- */
let ptab = 'dir';
function viewPeople() {
  const P = [...people().values()];
  setView(`<section class="sec" style="margin-top:28px"><div class="sech"><div><h1 style="font-size:clamp(40px,6vw,64px)">Cinéastes et interprètes</h1><p class="mut">Chaque nom ouvre une page avec son style, ses thèmes, et par où commencer.</p></div></div>
  <div class="chips" style="margin-bottom:14px"><button class="chip" data-t="dir" aria-pressed="${ptab === 'dir'}">Réalisateurs et créateurs</button><button class="chip" data-t="act" aria-pressed="${ptab === 'act'}">Acteurs et actrices</button></div>
  <input type="text" id="pq" placeholder="Filtrer les noms…" aria-label="Filtrer" style="max-width:420px">
  <div id="plist" style="margin-top:18px;columns:4 220px;column-gap:24px"></div>
  <div class="panel" style="margin-top:24px"><b>Quelqu'un manque ?</b> <span class="mut">Tapez son nom : le Critique lui consacre une page.</span><form id="pnew" style="display:flex;gap:10px;margin-top:10px"><input type="text" id="pnI" placeholder="Ex. Kelly Reichardt, Toshiro Mifune…"><button class="btn">Ouvrir</button></form></div></section>`);
  const draw = () => { const q = norm($('#pq').value); const L = P.filter(p => (ptab === 'dir' ? p.dir.length : p.act.length) && (!q || norm(p.n).includes(q))).sort((a, b) => (ptab === 'dir' ? b.dir.length - a.dir.length : b.act.length - a.act.length) || a.n.localeCompare(b.n)); $('#plist').innerHTML = L.map(p => { const n = ptab === 'dir' ? p.dir.length : p.act.length; const s = (ptab === 'dir' ? p.dir : p.act).filter(f => isSeen(f.id)).length; return `<a href="#personne-${esc(p.s)}" style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;text-decoration:none;break-inside:avoid;border-bottom:1px solid var(--line)"><span>${esc(p.n)}</span><span class="mut sm">${S.me ? s + '/' : ''}${n}</span></a>`; }).join(''); };
  $$('.chip[data-t]').forEach(b => b.onclick = () => { ptab = b.dataset.t; $$('.chip[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#pq').oninput = draw; $('#pnew').onsubmit = e => { e.preventDefault(); const v = $('#pnI').value.trim(); if (v) { S.pending.set(slug(v), v); location.hash = 'personne-' + slug(v); } };
  draw();
}
async function viewPerson(s) {
  const p = people().get(s); const name = p?.n || S.pending.get(s) || s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const films = p ? [...new Set([...p.dir, ...p.act])].sort((a, b) => a.y - b.y) : [];
  const key = films.find(f => f.cn) || films[0];
  const seen = films.filter(f => isSeen(f.id));
  setView(`<section class="hero"><div class="glow"></div><div style="position:relative">
    <div class="kick">${p ? (p.dir.length ? 'Cinéaste' : 'Interprète') + (p.dir.length && p.act.length ? ' et interprète' : '') : 'Portrait'}${films.length ? ' · ' + plural(films.length, 'œuvre') + ' au catalogue' : ''}${S.me && films.length ? ' · ' + seen.length + ' vues' : ''}</div>
    <h1 style="font-size:clamp(46px,8vw,104px)">${esc(name)}</h1>
    <div class="prose lead" id="pTxt" style="margin-top:20px;max-width:70ch"><div class="skel" style="width:90%"></div><div class="skel" style="width:75%"></div><div class="skel" style="width:82%"></div></div>
   </div></section>
   ${films.length ? `<section class="sec"><div class="sech"><div><h2>Au catalogue</h2><p>Dans l'ordre chronologique.</p></div></div><div class="grid">${films.map(f => card(f, p.dir.includes(f) ? '' : '<div class="cm">Interprète</div>')).join('')}</div></section>` : ''}
   <section class="sec" id="pMore"></section>`, key ? daFilm(key) : { col: '#444444', g: 'dr' });
  const out = $('#pTxt');
  if (window.CC_SITE && window.sitePerson) sitePersonBlock(name, s, p);
  const cached = await getFiche('p-' + s);
  const render = (v) => {
    out.innerHTML = `${v.accroche ? `<p class="accroche">${esc(v.accroche)}</p>` : ''}${md(v.portrait || '')}${v.commencer ? `<h3 style="margin:22px 0 8px;font-size:26px">Par où commencer</h3>${md(v.commencer)}` : ''}`;
    if (v.filmo?.length) $('#pMore').innerHTML = `<div class="sech"><div><h2>Filmographie essentielle</h2><p>Selon le Critique. Touchez un titre pour ouvrir sa fiche, même hors catalogue.</p></div></div><div class="plist">${v.filmo.map(x => { const f = findFilm(x.t, x.y); return `<a class="pitem" href="${f ? '#film-' + esc(f.id) : '#'}" data-t="${esc(x.t)}" data-y="${esc(x.y)}">${f ? `<div class="po">${poster(f)}</div>` : `<div class="po" style="background:var(--sur2);display:grid;place-items:center;font-weight:800">${esc(x.y)}</div>`}<div><b>${esc(x.t)}</b> <span class="mut">${esc(x.y)}</span><div class="sm mut">${esc(x.n || '')}</div></div><div class="ck ${f && isSeen(f.id) ? 'on' : ''}">${f && isSeen(f.id) ? '✓' : ''}</div></a>`; }).join('')}</div>`;
    $$('#pMore a.pitem[href="#"]').forEach(a => a.onclick = async e => { e.preventDefault(); a.style.opacity = .5; try { const f = await ensureFilm(a.dataset.t, +a.dataset.y); if (f) location.hash = 'film-' + f.id; } catch (er) { toast(aiMsg(er)); a.style.opacity = 1; } });
  };
  if (cached) return render(cached);
  if (!S.sample) { out.innerHTML = window.CC_SITE ? '' : '<p class="mut">Le Critique n\'est pas disponible dans cette vue.</p>'; return; }
  try {
    const v = await askJSON(`${CRITIC}\n\nRédige le portrait de ${name}${films.length ? ' (au catalogue : ' + films.slice(0, 12).map(f => f.t + ' ' + f.y).join(', ') + ')' : ''}.\nRéponds en JSON : {"accroche": une phrase marquante qui résume son art, "portrait": 3 paragraphes (style, thèmes, évolution, place dans l'histoire du cinéma) où chaque œuvre citée est écrite [[Titre international|année]], "commencer": 1 paragraphe qui conseille par quels films commencer et dans quel ordre, avec [[Titre|année]], "filmo": la filmographie essentielle, jusqu'à 15 œuvres, du plus ancien au plus récent : [{"t": titre international, "y": année, "n": une phrase sur l'œuvre}]}`);
    const val = { accroche: String(v.accroche || ''), portrait: String(v.portrait || ''), commencer: String(v.commencer || ''), filmo: (v.filmo || []).filter(x => x && x.t).slice(0, 20).map(x => ({ t: String(x.t), y: parseInt(x.y) || 0, n: String(x.n || '') })), at: today() };
    render(val); putFiche('p-' + s, val);
  } catch (e) { out.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}

/* ---------- markdown léger + liens de films ---------- */
function md(t) {
  const blocks = String(t || '').split(/\n{2,}/);
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return blocks.map(b => {
    const h = b.trim().split(/(\[\[[^\]]+?\]\])/).map(part => {
      const m = part.match(/^\[\[([^\]|]+?)(?:\|\s*(\d{4}))?\]\]$/); if (!m) return fmt(part);
      const ti = m[1].trim(), y = +m[2] || 0; const f = findFilm(ti, y) || (y ? null : findFilm(ti));
      return f ? `<a class="fl" href="#film-${esc(f.id)}">${esc(title(f))}</a>` : `<a class="fl" href="#" data-ft="${esc(ti)}" data-fy="${y || ''}">${esc(ti)}${y ? ' (' + y + ')' : ''}</a>`;
    }).join('');
    if (/^#{1,3} /.test(b.trim())) return `<h3 style="margin:16px 0 6px;font-size:22px">${h.replace(/^#{1,3} /, '')}</h3>`;
    if (/^[-•] /m.test(b.trim())) return '<ul>' + h.split('\n').map(l => `<li>${l.replace(/^[-•] /, '')}</li>`).join('') + '</ul>';
    return `<p>${h.replace(/\n/g, '<br>')}</p>`;
  }).join('');
}
document.addEventListener('click', async e => {
  const a = e.target.closest('a.fl[data-ft]'); if (!a) return; e.preventDefault();
  const t = a.dataset.ft, y = +a.dataset.fy || 0; a.style.opacity = .5;
  try { const f = await ensureFilm(t, y); if (f) location.hash = 'film-' + f.id; else toast('Œuvre introuvable'); } catch (er) { toast(aiMsg(er)); } a.style.opacity = 1;
});

/* ---------- parcours ---------- */
function parcoursFilms(p) { return p.f.map(x => { const [t, y] = x.split('@'); return { t, y: +y, f: findFilm(t, +y) }; }); }
async function customParcours() { if (!S.db) return ls.get('parcours', []); try { const q = await S.db.collection('parcours').get(); return q.docs.map(d => structuredClone(d.data())); } catch { return []; } }
async function viewParcoursList() {
  const custom = await customParcours();
  setView(`<section class="sec" style="margin-top:28px"><div class="sech"><div><h1 style="font-size:clamp(40px,6vw,64px)">Parcours</h1><p class="mut">Pour bâtir une culture complète : des chemins thématiques, du plus accessible au plus exigeant. Votre progression se met à jour avec Letterboxd.</p></div></div>
   <div class="panel ai-only"><b>Un parcours sur mesure</b><p class="mut" style="margin:4px 0 10px">Un thème, une envie, une lacune : le Critique compose un chemin de 8 à 12 œuvres, partagé avec vos amis.</p><form id="pcF" style="display:flex;gap:10px;flex-wrap:wrap"><input type="text" id="pcI" placeholder="Ex. le cinéma de Hong Kong des années 90, les films de procès…" style="flex:1;min-width:220px"><button class="btn">Composer</button></form><div id="pcO"></div></div>
   ${custom.length ? `<h2 style="margin:34px 0 14px;font-size:32px">Composés par la communauté</h2><div class="two">${custom.map(ptile).join('')}</div>` : ''}
   <h2 style="margin:34px 0 14px;font-size:32px">Les parcours du Critique</h2><div class="two">${S.content.parcours.map(ptile).join('')}</div></section>`);
  $('#pcF').onsubmit = async e => {
    e.preventDefault(); const v = $('#pcI').value.trim(); if (!v) return; const o = $('#pcO'); o.innerHTML = '<p><span class="spin"></span> Le Critique compose votre parcours…</p>';
    try {
      const r = await askJSON(`${CRITIC}\n\nCompose un parcours cinéphile sur le thème : « ${v} ». 8 à 12 œuvres réelles, dans l'ordre idéal de découverte (du plus accessible au plus exigeant), en incluant des œuvres peu connues.${S.me ? '\nTiens compte de ce profil (évite ce qui est déjà vu) :\n' + profileDigest(S.me, 25) : ''}\nRéponds en JSON : {"t": titre du parcours, "i": introduction de 2-3 phrases, "n": "Débutant"|"Amateur"|"Connaisseur"|"Averti", "films": [{"t": titre international, "y": année}]}`);
      const id = 'c' + Date.now().toString(36);
      const p = { id, t: String(r.t || v).slice(0, 120), i: String(r.i || ''), n: String(r.n || 'Amateur'), col: pick(Object.values(GENRES)).c, f: (r.films || []).filter(x => x && x.t).slice(0, 14).map(x => String(x.t).replace(/@/g, ' ') + '@' + (parseInt(x.y) || 0)), by: S.uid || '' };
      if (S.db) { try { await S.db.doc('parcours/' + id).set(p); } catch { } } else { const L = ls.get('parcours', []); L.push(p); ls.set('parcours', L); }
      CUSTOM.set(id, p); location.hash = 'parcours-' + id;
    } catch (er) { o.innerHTML = `<p class="mut">${esc(aiMsg(er))}</p>`; }
  };
}
const CUSTOM = new Map();
async function viewParcours(id) {
  let p = S.content.parcours.find(x => x.id === id) || CUSTOM.get(id);
  if (!p) { const c = await customParcours(); p = c.find(x => x.id === id); }
  if (!p) return viewParcoursList();
  const L = parcoursFilms(p); const done = L.filter(x => x.f && isSeen(x.f.id)).length; const nxt = L.find(x => !x.f || !isSeen(x.f.id));
  setView(`<section class="hero"><div class="glow"></div><div style="position:relative;max-width:860px"><div class="kick">Parcours · ${esc(p.n)}</div><h1 style="font-size:clamp(40px,6.4vw,78px)">${esc(p.t)}</h1><p class="lead" style="margin-top:16px">${esc(p.i)}</p>
   <div class="prog" style="margin:18px 0"><span>${done}/${L.length}</span><div class="t"><i style="width:${Math.round(done / L.length * 100)}%"></i></div></div>
   ${nxt ? `<div class="acts"><a class="btn" href="${nxt.f ? '#film-' + esc(nxt.f.id) : '#'}" id="pNext">Prochaine étape : ${esc(nxt.f ? title(nxt.f) : nxt.t)}</a><button class="btn gh" id="pWhy">Pourquoi cet ordre ?</button></div>` : '<p class="kick">Parcours terminé. Bravo !</p>'}
   <div class="prose" id="pWhyO" style="margin-top:16px"></div></div></section>
   <section class="sec"><div class="plist">${L.map((x, i) => `<a class="pitem" href="${x.f ? '#film-' + esc(x.f.id) : '#'}" data-t="${esc(x.t)}" data-y="${x.y}">${x.f ? `<div class="po">${poster(x.f)}</div>` : `<div class="po" style="background:var(--sur2);display:grid;place-items:center;font-weight:800">${i + 1}</div>`}<div><b>${x.f ? tt(x.f) : esc(x.t)}</b> <span class="mut">${x.y}</span><div class="sm mut">${x.f ? esc(x.f.d.join(', ')) : 'Hors catalogue : touchez pour l\'ouvrir'}</div></div><div class="ck ${x.f && isSeen(x.f.id) ? 'on' : ''}">${x.f && isSeen(x.f.id) ? '✓' : i + 1}</div></a>`).join('')}</div></section>`, { col: p.col, g: (L.find(x => x.f)?.f.g[0]) || 'dr' });
  $$('a.pitem[href="#"],#pNext[href="#"]').forEach(a => a.onclick = async e => { e.preventDefault(); const t = a.dataset.t || nxt.t, y = +(a.dataset.y || nxt.y); a.style.opacity = .5; try { const f = await ensureFilm(t, y); if (f) location.hash = 'film-' + f.id; } catch (er) { toast(aiMsg(er)); } a.style.opacity = 1; });
  const w = $('#pWhy'); if (w) w.onclick = async () => { w.disabled = true; const o = $('#pWhyO'); o.innerHTML = '<p><span class="spin"></span></p>'; try { await ask(`${CRITIC}\n\nVoici un parcours cinéphile, « ${p.t} » : ${L.map(x => x.t + ' (' + x.y + ')').join(', ')}.\nExplique en 2 paragraphes vivants la logique de cet ordre et ce que le spectateur va apprendre étape par étape. Écris chaque titre [[Titre|année]].${S.me ? ' Ce spectateur a déjà vu : ' + L.filter(x => x.f && isSeen(x.f.id)).map(x => x.t).join(', ') + '. Dis-lui quoi regarder ensuite et pourquoi.' : ''}`, { onText: ({ text }) => { o.innerHTML = md(text); } }); } catch (er) { o.innerHTML = `<p class="mut">${esc(aiMsg(er))}</p>`; } w.disabled = false; };
}

/* ---------- vrai site : photo, biographie et filmographie TMDB ---------- */
function tmdbToFilm(x, extra = {}) {
  const ex = findFilm(x.t, x.y) || (x.fr && findFilm(x.fr, x.y)); if (ex) { if (x.poster) setPoster(ex.id, x.poster); return ex; }
  const f = addFilm({ t: x.t, fr: x.fr || '', o: x.o || '', y: x.y, k: x.k || 'f', g: x.g?.length ? x.g : ['dr'], co: x.co || [], d: extra.d || [], c: extra.c || [], col: extra.col, src: 'tmdb' });
  if (x.poster) setPoster(f.id, x.poster); return f;
}
async function sitePersonBlock(name, s, p) {
  let d; try { d = await window.sitePerson(name); } catch { return; }
  if (current !== 'personne-' + s || !d) return;
  const hero = $('.hero > div[style]'); const out = $('#pTxt');
  if (d.photo && hero) { hero.style.display = 'flex'; hero.style.gap = 'clamp(20px,4vw,48px)'; hero.style.alignItems = 'flex-start'; hero.style.flexWrap = 'wrap'; const ph = document.createElement('div'); ph.className = 'pphoto'; const img = new Image(); img.src = d.photo; img.alt = d.n; ph.append(img); hero.prepend(ph); }
  const life = [d.naissance && ('Né(e) le ' + frDate(d.naissance) + (d.lieu ? ' à ' + d.lieu : '')), d.deces && ('mort(e) le ' + frDate(d.deces))].filter(Boolean).join(', ');
  if (!S.sample && out) out.innerHTML = `${life ? `<p class="mut" style="font-weight:600">${esc(life)}</p>` : ''}${d.bio ? md(d.bio.split(/\n+/).slice(0, 4).join('\n\n')) : '<p class="mut">Pas de biographie disponible.</p>'}`;
  else if (life && out) out.insertAdjacentHTML('afterbegin', `<p class="mut" style="font-weight:600">${esc(life)}</p>`);
  const works = (d.works || []).filter(x => x.t && x.y);
  if (!works.length) return;
  const films = works.map(x => tmdbToFilm(x, d.dir ? { d: [d.n] } : { c: [d.n] }));
  const box = document.createElement('section'); box.className = 'sec';
  box.innerHTML = `<div class="sech"><div><h2>Filmographie</h2><p>${d.dir ? 'Réalisations' : 'Rôles marquants'}, de la plus ancienne à la plus récente.</p></div></div><div class="grid">${films.map((f, i) => card(f, works[i].role ? `<div class="cm">${esc(works[i].role)}</div>` : '')).join('')}</div>`;
  const anchor = $('#pMore'); anchor ? anchor.before(box) : V.firstElementChild.append(box);
  films.forEach(f => f.src === 'tmdb' && persistFilm(f));
}
