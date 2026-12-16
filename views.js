/* Contrechamp — navigation, accueil, découverte, genres, recherche, personnes (3D) */
const V = $('#view');
let current = '';
function setView(html, da, cls = '') {
  applyDA(da || null);
  V.innerHTML = `<div class="view ${cls}">${html}</div>`;
  $$('.nav a,.tabbar a').forEach(a => a.removeAttribute('aria-current'));
  const base = (location.hash.slice(1) || 'accueil').split('-')[0];
  const map = { genre: 'explorer', film: 'explorer', personne: 'explorer', personnes: 'explorer', ligne: 'reseau', parcours: 'reseau' };
  const k = map[base] || base;
  $$(`.nav a[href="#${k}"],.tabbar a[href="#${k}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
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
    if (h === 'reseau' || h === 'parcours') return viewReseau();
    if (h.startsWith('ligne-')) return viewLigne(h.slice(6));
    if (h.startsWith('parcours-')) return viewLigne(h.slice(9));
    if (h === 'critique') return viewCritic();
    if (h === 'profil') return viewProfile();
    if (h === 'quiz') return viewQuiz();
    if (h === 'soiree') return viewSoiree();
    return viewHome();
  };
  const run = () => { go(); window.scrollTo({ top: 0, behavior: 'instant' }); V.focus({ preventScroll: true }); };
  if (document.startViewTransition && !RM.matches) { try { const t = document.startViewTransition(run); [t.ready, t.finished, t.updateCallbackDone].forEach(pr => pr?.catch?.(() => { })); } catch { run(); } } else run();
}
function rerender() { const h = current; current = ''; if (!['critique', 'quiz', 'soiree', 'ligne'].includes(h.split('-')[0]) || !V.firstChild) route(); else current = h; }
window.addEventListener('hashchange', () => { sres.classList.remove('on'); route(); });

/* Héros cinéma réutilisable */
function heroBd(f) { return `<div class="bd ${hasBack(f) ? '' : 'blur'}" data-bd="${esc(f.id)}">${backHTML(f)}</div>`; }
async function upgradeBack(f) {
  if (!window.CC_SITE || hasBack(f) || !window.siteImg) return;
  try { const j = await window.siteImg(f); if (j.poster) setPoster(f.id, j.poster); if (j.backdrop) { setBack(f.id, j.backdrop); $$(`[data-bd="${CSS.escape(f.id)}"]`).forEach(el => { el.classList.remove('blur'); el.innerHTML = imgTag(j.backdrop, ''); }); } } catch { }
}
const genreLine = f => `<div class="lab seps">${f.g.map(g => `<a href="#genre-${g}" style="text-decoration:none">${esc(GENRES[g].n)}</a>`).join('')}${f.k !== 'f' ? `<span>${esc(KINDS[f.k])}</span>` : ''}</div>`;
const metaLine = f => `<div class="meta seps"><span><b>${esc(f.y)}</b></span>${f.d.length ? `<span>${f.k === 's' ? 'CRÉATION' : 'RÉALISATION'} : <b>${f.d.slice(0, 2).map(d => `<a href="#personne-${slug(d)}" style="text-decoration:none">${esc(d)}</a>`).join(', ')}</b></span>` : ''}${f.c.length ? `<span>AVEC : <b>${f.c.slice(0, 3).map(d => `<a href="#personne-${slug(d)}" style="text-decoration:none">${esc(d)}</a>`).join(', ')}</b></span>` : ''}</div>`;
const PLAY = '<svg class="ico" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const PLUS = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>';
function mosaic(films, n = 9) { return films.slice(0, n).map(f => `<div>${posterHTML(f)}</div>`).join(''); }

/* ---------- accueil ---------- */
let heroPick = null;
function viewHome() {
  const rec = recos(24); const f = heroPick && S.byId.get(heroPick) || rec[0] || pick(S.films.filter(x => x.cn)); heroPick = f.id;
  const me = S.me;
  const canon = shuffle(S.films.filter(x => x.cn && !isSeen(x.id))).slice(0, 18);
  const niche = shuffle(S.films.filter(x => !x.cn && x.src === 'base' && !['US', 'GB'].includes(x.co[0]) && !isSeen(x.id))).slice(0, 18);
  const series = shuffle(S.films.filter(x => x.k === 's')).slice(0, 14);
  const extra = [...S.extra.values()].slice(-18).reverse();
  const flow = (me ? rec.filter(x => x.id !== f.id) : canon).slice(0, 15);
  const side = (me ? rec.slice(1, 6) : shuffle(S.films.filter(x => x.cn && x.g.some(g => f.g.includes(g)) && x.id !== f.id)).slice(0, 5));
  setView(`
  <section class="hero">${heroBd(f)}<div class="hin">
    <div>${genreLine(f)}
      <h1>${tt(f)}</h1>${metaLine(f)}
      <div id="hRate" style="margin-top:14px"></div>
      <p class="lead" id="heroLead">${esc(me ? `Choisi pour vous parmi ${S.films.length} œuvres, d'après vos ${plural(me.n, 'film')} sur Letterboxd.` : `L'œuvre du jour. Connectez votre Letterboxd pour des choix sur mesure.`)}</p>
      <div class="acts"><a class="btn" href="#film-${esc(f.id)}">${PLAY} Voir la fiche</a><button class="btn gl" id="heroWl">${PLUS} À voir</button><button class="btn gl" id="heroNext">Autre suggestion</button></div>
    </div>
    <div class="side"><div class="lab" style="margin-bottom:12px">${me ? 'Aussi pour vous' : 'Dans la même veine'}</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px">${side.map(x => `<a class="card" href="#film-${esc(x.id)}" data-tilt><div class="po" style="border-radius:10px">${posterHTML(x)}</div></a>`).join('')}</div></div>
  </div></section>
  <div class="wrap">
  <section class="sec ai-only"><form class="glass" id="askF" style="display:flex;gap:8px;padding:8px;border-radius:999px;align-items:center"><span class="serif" style="font-size:22px;padding-left:14px;white-space:nowrap">Le Critique</span><input type="text" id="askI" placeholder="Un film coréen pas trop violent pour ce soir, à deux…" aria-label="Question au Critique" style="border:0;background:transparent"><button class="btn sm">Demander</button></form></section>
  <section class="sec"><div class="sech"><div><div class="lab">${me ? 'Calculé sur vos notes' : 'Les fondations'}</div><h2>${me ? 'Pour vous' : 'Les incontournables'}</h2></div><a class="btn gl sm" href="#explorer">Tout explorer</a></div><div id="flow"></div><div class="cfbar"><button class="btn gl sm round" style="width:48px;height:48px" id="fp" aria-label="Précédent">${ARW('l')}</button><button class="btn gl sm round" style="width:48px;height:48px" id="fn" aria-label="Suivant">${ARW('r')}</button></div></section>
  <section class="sec"><div class="sech"><div><div class="lab">Vingt ambiances</div><h2>Par genre</h2></div></div>
    <div class="gtiles">${Object.entries(GENRES).map(([k, g]) => { const L = S.films.filter(x => x.g.includes(k)); const pk = shuffle(L.filter(x => x.cn).concat(L)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 9); return `<a class="gtile" href="#genre-${k}" data-tilt3d><div class="mo">${mosaic(pk)}</div><div><b>${esc(g.n)}</b><small>${L.length} œuvres</small></div></a>`; }).join('')}</div></section>
  <section class="sec"><div class="sech"><div><div class="lab">Nouveau</div><h2>Le Réseau</h2><p>Chaque parcours est une ligne de métro, chaque film une station. Montez à bord.</p></div><a class="btn gl sm" href="#reseau">Voir le plan</a></div><div class="lines">${lineCards(3)}</div></section>
  <section class="sec"><div class="sech"><div><div class="lab">Cinéma du monde</div><h2>Hors des sentiers battus</h2></div></div>${rowOf(niche)}</section>
  <section class="sec"><div class="sech"><div><div class="lab">Le petit écran</div><h2>Séries d'exception</h2></div></div>${rowOf(series)}</section>
  ${extra.length ? `<section class="sec"><div class="sech"><div><div class="lab">Retrouvés pour vous</div><h2>Ajoutés par la communauté</h2></div></div>${rowOf(extra)}</section>` : ''}
  <section class="sec two">${ctaCard('#quiz', 'Quiz entre mordus', 'Quatre niveaux, du débutant à l\'averti. En solo ou sur un seul écran.', shuffle(S.films.filter(x => x.cn)).slice(0, 8))}${ctaCard('#soiree', 'Mode soirée', 'Les notes Letterboxd de vos invités deviennent des débats.', shuffle(S.films.filter(x => x.cn)).slice(0, 8))}</section>
  </div>`, daFilm(f));
  const cf = coverflow($('#flow'), flow); $('#fp').onclick = () => cf?.prev(); $('#fn').onclick = () => cf?.next();
  $('#heroNext').onclick = () => { const pool = recos(30).filter(x => x.id !== heroPick); heroPick = pick(pool)?.id; current = ''; route(); };
  const wl = $('#heroWl'); const setWl = () => { const on = seenInfo(f).wl; wl.innerHTML = on ? '✓ À voir' : PLUS + ' À voir'; }; setWl(); wl.onclick = () => { S.state.wl[f.id] ? delete S.state.wl[f.id] : (S.state.wl[f.id] = 1); saveState(); setWl(); };
  const af = $('#askF'); if (af) af.onsubmit = e => { e.preventDefault(); const v = $('#askI').value.trim(); if (v) { pendingAsk = v; location.hash = 'critique'; } };
  $$('[data-tilt3d]').forEach(el => tilt3d(el, el, 8));
  upgradeBack(f);
  getFiche(f.id).then(fi => { if (heroPick !== f.id) return; if (fi?.edito?.accroche && $('#heroLead')) $('#heroLead').innerHTML = `<span class="serif" style="font-size:1.35em">${esc(fi.edito.accroche)}</span>`; const n = fi?.live?.notes; if (n?.imdb && $('#hRate')) $('#hRate').innerHTML = `<span class="rating">Note IMDb <b>${String(n.imdb).replace('.', ',')}</b>/ 10</span>`; });
}
function ctaCard(href, t, d, films) { return `<a class="lcard glass" href="${href}" style="min-height:260px;display:flex;flex-direction:column;justify-content:flex-end;isolation:isolate"><div class="wall" style="opacity:.35;grid-template-columns:repeat(4,1fr)">${mosaic(films, 8)}</div><div style="position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgb(10 10 12/.9),rgb(10 10 12/.2))"></div><h3 style="font-size:40px">${esc(t)}</h3><p style="font-size:15px">${esc(d)}</p></a>`; }

/* ---------- recherche globale ---------- */
let pendingAsk = '';
const qI = $('#q'), sres = $('#sres');
function searchLocal(q, n = 8) {
  const k = norm(q); if (k.length < 2) return { films: [], ppl: [] };
  const words = k.split(' ');
  const films = S.films.map(f => { const hay = norm([f.t, f.fr, f.o].join(' ')); let s = 0; if (hay.startsWith(k)) s = 3; else if (hay.includes(k)) s = 2; else if (words.every(w => hay.includes(w))) s = 1; return [f, s ? s + (f.cn ? .3 : 0) : 0]; }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  const ppl = [...people().values()].filter(p => norm(p.n).includes(k)).sort((a, b) => (b.dir.length * 2 + b.act.length) - (a.dir.length * 2 + a.act.length)).slice(0, 5);
  return { films, ppl };
}
qI.addEventListener('input', () => {
  const q = qI.value.trim();
  if (q.length < 2) { sres.classList.remove('on'); return; }
  const { films, ppl } = searchLocal(q);
  sres.innerHTML = (films.length ? '<h4>Œuvres</h4>' + films.map(f => `<a href="#film-${esc(f.id)}"><span class="sp">${posterHTML(f)}</span><span><b>${esc(title(f))}</b><br><small>${esc(f.y)} · ${esc(f.d[0] || '')}${f.fr && S.tmode === 'vo' && norm(f.fr) !== norm(f.t) ? ' · ' + esc(f.fr) : ''}</small></span></a>`).join('') : '') +
    (ppl.length ? '<h4>Cinéastes et interprètes</h4>' + ppl.map(p => { const kf = p.dir[0] || p.act[0]; return `<a href="#personne-${esc(p.s)}"><span class="sp r">${kf ? posterHTML(kf) : ''}</span><span><b>${esc(p.n)}</b><br><small>${p.dir.length ? plural(p.dir.length, 'réalisation') : ''}${p.dir.length && p.act.length ? ' · ' : ''}${p.act.length ? plural(p.act.length, 'rôle') : ''}</small></span></a>`; }).join('') : '') +
    (S.sample ? `<h4>Toute l'histoire du cinéma</h4><button id="sAI"><span class="sp" style="display:grid;place-items:center;font-size:20px">✦</span><span><b>Demander au Critique : « ${esc(q)} »</b><br><small>Retrouve n'importe quelle œuvre, même confidentielle</small></span></button><div id="sAIr"></div>` : '') +
    (!films.length && !ppl.length && !S.sample ? `<div style="padding:12px" class="mut">Aucun résultat dans le catalogue.</div>` : '');
  sres.classList.add('on');
  const b = $('#sAI'); if (b) b.onclick = () => aiSearch(q);
});
qI.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = sres.querySelector('a'); if (a) { location.hash = a.getAttribute('href').slice(1); closeS(); } else if (S.sample) aiSearch(qI.value.trim()); } if (e.key === 'Escape') closeS(); });
function closeS() { sres.classList.remove('on'); qI.blur(); }
document.addEventListener('click', e => { if (!e.target.closest('.srch')) sres.classList.remove('on'); else if (e.target.closest('.sres a')) setTimeout(() => { sres.classList.remove('on'); qI.value = ''; }, 50); });
async function aiSearch(q) {
  const box = $('#sAIr'); if (!box) return; box.innerHTML = '<div style="padding:12px"><span class="spin"></span> Le Critique fouille sa mémoire…</div>';
  try {
    const res = await resolveFilms(q, 6);
    if (!res.length) { box.innerHTML = '<div style="padding:12px" class="mut">Aucune œuvre trouvée. Reformulez ?</div>'; return; }
    const films = res.map(r => findFilm(r.t, r.y) || addFilm({ ...r, src: 'ai' }));
    box.innerHTML = films.map((f, i) => `<button data-i="${i}"><span class="sp">${posterHTML(f)}</span><span><b>${esc(title(f))}</b><br><small>${esc(f.y)} · ${esc(f.d.join(', '))}</small></span></button>`).join('');
    $$('button[data-i]', box).forEach(b => b.onclick = () => { const f = films[+b.dataset.i]; persistFilm(f); sres.classList.remove('on'); qI.value = ''; location.hash = 'film-' + f.id; });
  } catch (e) { box.innerHTML = `<div style="padding:12px" class="mut">${esc(aiMsg(e))}</div>`; }
}

/* ---------- découvrir ---------- */
const XF = { k: '', g: new Set(), era: '', reg: '', st: '', cn: false, sort: 'pop' };
function viewExplore() {
  setView(`<div class="wrap pt"><div class="sech"><div><div class="lab">${S.films.length} œuvres, et toutes les autres à portée de recherche</div><h1 style="font-size:clamp(56px,8vw,104px)">Découvrir</h1></div><a class="btn gl sm" href="#personnes">Cinéastes et interprètes</a></div>
  <div class="glass panel" style="display:grid;gap:14px">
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
  <p class="lab" id="xn" style="margin:28px 0 14px"></p><div class="grid" id="xgrid"></div><div style="text-align:center;margin-top:30px"><button class="btn gl" id="xmore">Voir plus</button></div></div>`);
  const upd = () => drawExplore(true);
  $$('#xk .chip').forEach(b => b.onclick = () => { XF.k = b.dataset.v; $$('#xk .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); upd(); });
  $$('#xg .chip').forEach(b => b.onclick = () => { const v = b.dataset.v; XF.g.has(v) ? XF.g.delete(v) : XF.g.add(v); b.setAttribute('aria-pressed', XF.g.has(v)); upd(); });
  $('#xe').onchange = e => { XF.era = e.target.value; upd(); }; $('#xr').onchange = e => { XF.reg = e.target.value; upd(); };
  $('#xs').onchange = e => { XF.st = e.target.value; upd(); }; $('#xo').onchange = e => { XF.sort = e.target.value; upd(); }; $('#xc').onchange = e => { XF.cn = e.target.checked; upd(); };
  $('#xmore').onclick = () => drawExplore(false);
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
  if (!xList.length) $('#xgrid').innerHTML = '<div class="empty" style="grid-column:1/-1">Aucune œuvre ne correspond. Élargissez les filtres.</div>';
}

/* ---------- genre ---------- */
function viewGenre(k) {
  const g = GENRES[k]; if (!g) return viewExplore();
  const all = S.films.filter(f => f.g.includes(k)); const canon = all.filter(f => f.cn).sort((a, b) => a.y - b.y);
  const seen = all.filter(f => isSeen(f.id)).length;
  const byEra = ERAS.map(([n, a, b]) => [n, all.filter(f => f.y >= a && f.y <= b)]).filter(x => x[1].length);
  const dirs = new Map(); all.forEach(f => f.d.forEach(d => dirs.set(d, (dirs.get(d) || 0) + 1)));
  const wallF = shuffle(canon.concat(all)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 40);
  setView(`<section class="hero" style="min-height:min(80vh,760px)"><div class="wall">${mosaic(wallF, 40)}</div><div class="hin" style="grid-template-columns:1fr">
    <div><div class="lab">Genre · ${plural(all.length, 'œuvre')}${S.me ? ' · <b>' + seen + ' vues</b>' : ''}</div>
    <h1 style="font-size:clamp(64px,12vw,170px)">${esc(g.n)}</h1>
    <p class="lead serif" style="font-size:clamp(22px,2.4vw,30px)">${esc(g.d)}</p>
    <div class="acts"><button class="btn ai-only" id="gAsk">Le Critique raconte le genre</button><a class="btn gl" href="#explorer" id="gAll">Tout filtrer</a></div>
    <div class="prose glass panel" id="gTxt" style="margin-top:22px" hidden></div></div></div></section>
   <div class="wrap">
   ${canon.length ? `<section class="sec"><div class="sech"><div><div class="lab">Dans l'ordre chronologique</div><h2>Les incontournables</h2></div></div><div id="gflow"></div></section>` : ''}
   <section class="sec"><div class="sech"><div><div class="lab">Les cinéastes</div><h2>Ses maîtres</h2></div></div><div class="chips">${[...dirs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([d, n]) => `<a class="chip" href="#personne-${slug(d)}">${esc(d)} <span class="mut">${n}</span></a>`).join('')}</div></section>
   ${byEra.map(([n, L]) => `<section class="sec"><div class="sech"><div><h2>${n}</h2></div></div>${rowOf(L)}</section>`).join('')}</div>`, { col: g.c });
  coverflow($('#gflow'), canon);
  $('#gAll').onclick = e => { e.preventDefault(); XF.g = new Set([k]); location.hash = 'explorer'; };
  $('#gAsk').onclick = async () => {
    const b = $('#gAsk'); b.disabled = true; const out = $('#gTxt'); out.hidden = false; out.innerHTML = '<p><span class="spin"></span> Le Critique rassemble ses souvenirs…</p>';
    try { await ask(`${CRITIC}\n\nRaconte en 4 paragraphes courts l'histoire du genre « ${g.n} » au cinéma, de ses origines à aujourd'hui, à travers le monde (pas seulement Hollywood). Cite des titres précis entre doubles crochets [[Titre international|année]], dont au moins trois œuvres peu connues.${S.me ? '\n\nAdapte un conseil final aux goûts de ce spectateur :\n' + profileDigest(S.me, 20) : ''}`, { onText: ({ text }) => { out.innerHTML = md(text); } }); }
    catch (e) { out.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; } b.disabled = false;
  };
}

/* ---------- index des personnes ---------- */
let ptab = 'dir';
function viewPeople() {
  const P = [...people().values()];
  setView(`<div class="wrap pt"><div class="sech"><div><div class="lab">Chaque nom ouvre un portrait en relief</div><h1 style="font-size:clamp(52px,8vw,100px)">Cinéastes et interprètes</h1></div></div>
  <div class="chips" style="margin-bottom:14px"><button class="chip" data-t="dir" aria-pressed="${ptab === 'dir'}">Réalisation et création</button><button class="chip" data-t="act" aria-pressed="${ptab === 'act'}">Interprètes</button></div>
  <input type="search" id="pq" placeholder="Filtrer les noms…" aria-label="Filtrer" style="max-width:420px">
  <div class="grid" id="plist" style="margin-top:24px;grid-template-columns:repeat(auto-fill,minmax(min(180px,44vw),1fr))"></div>
  <form id="pnew" class="glass" style="display:flex;gap:8px;padding:8px;border-radius:999px;margin-top:30px;max-width:620px"><input type="text" id="pnI" placeholder="Un nom qui manque ? Ex. Kelly Reichardt" style="border:0;background:transparent"><button class="btn sm">Ouvrir</button></form></div>`);
  const draw = () => { const q = norm($('#pq').value); const L = P.filter(p => (ptab === 'dir' ? p.dir.length : p.act.length) && (!q || norm(p.n).includes(q))).sort((a, b) => (ptab === 'dir' ? b.dir.length - a.dir.length : b.act.length - a.act.length) || a.n.localeCompare(b.n)).slice(0, 120); $('#plist').innerHTML = L.map(p => { const fl = (ptab === 'dir' ? p.dir : p.act); const n = fl.length; const s = fl.filter(f => isSeen(f.id)).length; return `<a class="card" href="#personne-${esc(p.s)}" data-tilt><div class="po" style="aspect-ratio:4/5">${posterHTML(fl.find(f => f.cn) || fl[0])}<div style="position:absolute;inset:0;background:linear-gradient(0deg,rgb(0 0 0/.85),transparent 55%);display:flex;align-items:flex-end;padding:12px"><b style="font-family:var(--fd);font-size:22px;text-transform:uppercase;line-height:1">${esc(p.n)}</b></div></div><div class="cm">${S.me ? s + ' vus sur ' : ''}${plural(n, 'œuvre')}</div></a>`; }).join(''); };
  $$('.chip[data-t]').forEach(b => b.onclick = () => { ptab = b.dataset.t; $$('.chip[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#pq').oninput = draw; $('#pnew').onsubmit = e => { e.preventDefault(); const v = $('#pnI').value.trim(); if (v) { S.pending.set(slug(v), v); location.hash = 'personne-' + slug(v); } };
  draw();
}

/* ---------- portrait en 3D ---------- */
function tmdbToFilm(x, extra = {}) {
  const ex = findFilm(x.t, x.y) || (x.fr && findFilm(x.fr, x.y)); if (ex) { if (x.poster) setPoster(ex.id, x.poster); if (x.backdrop) setBack(ex.id, x.backdrop); return ex; }
  const f = addFilm({ t: x.t, fr: x.fr || '', o: x.o || '', y: x.y, k: x.k || 'f', g: x.g?.length ? x.g : ['dr'], co: x.co || [], d: extra.d || [], c: extra.c || [], col: extra.col, src: 'tmdb' });
  if (x.poster) setPoster(f.id, x.poster); if (x.backdrop) setBack(f.id, x.backdrop); return f;
}
function ring(root, films) {
  if (!root || !films.length) return;
  const L = films.slice(0, 28); const N = Math.max(L.length, 8); const step = 360 / N; const R = Math.max(320, Math.round(N * 168 / (2 * Math.PI)));
  root.innerHTML = `<div class="cyl" style="transform:translateZ(${-R}px)">${L.map((f, k) => `<a class="it" href="#film-${esc(f.id)}" style="transform:rotateY(${k * step}deg) translateZ(${R}px)">${posterHTML(f)}<span>${esc(f.y)}</span></a>`).join('')}</div>`;
  const cyl = root.firstChild; let ang = 0, vel = RM.matches ? 0 : -.08, down = false, sx = 0, moved = 0, raf;
  const loop = () => { if (!document.body.contains(root)) return cancelAnimationFrame(raf); if (!down) { ang += vel; vel *= .985; if (Math.abs(vel) < .05 && !RM.matches) vel = vel < 0 ? -.05 : .05; } cyl.style.transform = `translateZ(${-R}px) rotateX(-6deg) rotateY(${ang}deg)`; raf = requestAnimationFrame(loop); };
  root.addEventListener('pointerdown', e => { down = true; sx = e.clientX; moved = 0; root.setPointerCapture?.(e.pointerId); });
  root.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; sx = e.clientX; moved += Math.abs(dx); ang += dx * .25; vel = dx * .25; });
  root.addEventListener('pointerup', () => { down = false; });
  root.addEventListener('click', e => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  loop();
}
async function viewPerson(s) {
  const p = people().get(s); const name = p?.n || S.pending.get(s) || s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  let films = p ? [...new Set([...p.dir, ...p.act])].sort((a, b) => a.y - b.y) : [];
  const key = films.find(f => f.cn) || films[0];
  const seen = films.filter(f => isSeen(f.id));
  const floats = films.slice(0, 6);
  const pos = [['8%', '14%', 60, -18], ['80%', '10%', -40, 14], ['4%', '62%', 120, 12], ['84%', '58%', 30, -12], ['20%', '80%', -80, 8], ['70%', '82%', 90, -6]];
  setView(`<section class="ph3" id="p3">${key ? `<div class="bd" data-bd="${esc(key.id)}">${backHTML(key)}</div>` : ''}
    <div class="stage" id="stage"><div class="bign">${esc(name)}</div>
     ${floats.map((f, i) => { const [l, t, z, r] = pos[i]; const tr = `translateZ(${z}px) rotate(${r}deg)`; return `<a class="float" href="#film-${esc(f.id)}" style="left:${l};top:${t};transform:${tr};--t:${tr}">${posterHTML(f)}</a>`; }).join('')}
     <div class="portrait" id="pPh">${key ? posterHTML(key, 1) : ''}</div>
     <div class="namefront"><div class="lab" id="pRole">${p ? (p.dir.length ? 'Cinéaste' : 'Interprète') + (p.dir.length && p.act.length ? ' et interprète' : '') : 'Portrait'}</div><h1>${esc(name)}</h1></div>
    </div></section>
   <div class="wrap">
    <div class="facts" id="pFacts" style="margin-top:-30px;position:relative;z-index:2">${films.length ? `<div class="glass"><small>Au catalogue</small><b>${plural(films.length, 'œuvre')}</b></div>` : ''}${S.me && films.length ? `<div class="glass"><small>Vous avez vu</small><b class="gold">${seen.length} / ${films.length}</b></div>` : ''}</div>
    <section class="sec two"><div class="glass panel prose" id="pTxt"><div class="skel" style="width:90%"></div><div class="skel" style="width:75%"></div><div class="skel" style="width:82%"></div></div><div id="pStart" class="glass panel prose" hidden></div></section>
    <section class="sec" id="ringS" ${films.length ? '' : 'hidden'}><div class="sech"><div><div class="lab">Faites tourner l'anneau</div><h2>Filmographie</h2></div></div><div class="ring" id="ring"></div></section>
    <section class="sec" id="pAll"></section>
   </div>`, key ? daFilm(key) : null);
  tilt3d($('#p3'), $('#stage'), 9);
  ring($('#ring'), films);
  const out = $('#pTxt'); let txtSet = false;
  if (window.CC_SITE && window.sitePerson) {
    window.sitePerson(name).then(d => {
      if (current !== 'personne-' + s || !d) return;
      if (d.photo) $('#pPh').innerHTML = imgTag(d.photo, d.n);
      if (d.metier) $('#pRole').textContent = ({ Acting: 'Interprète', Directing: 'Cinéaste', Writing: 'Scénariste', Production: 'Production', Camera: 'Image', Sound: 'Musique' })[d.metier] || d.metier;
      const fx = $('#pFacts'); const add = (l, v) => fx.insertAdjacentHTML('beforeend', `<div class="glass"><small>${l}</small><b>${esc(v)}</b></div>`);
      if (d.naissance) add('Naissance', frDate(d.naissance) + (d.lieu ? ' · ' + d.lieu.split(',').slice(-1)[0].trim() : '')); if (d.deces) add('Décès', frDate(d.deces));
      if (!S.sample && !txtSet) { out.innerHTML = d.bio ? `<div class="lab" style="margin-bottom:10px">Biographie</div>${md(d.bio.split(/\n+/).slice(0, 4).join('\n\n'))}` : ''; if (!d.bio) out.hidden = true; }
      const works = (d.works || []).filter(x => x.t && x.y).map(x => tmdbToFilm(x, d.dir ? { d: [d.n] } : { c: [d.n] }));
      works.forEach(f => f.src === 'tmdb' && persistFilm(f));
      const merged = [...new Set([...films, ...works])].sort((a, b) => a.y - b.y);
      if (merged.length) { films = merged; $('#ringS').hidden = false; ring($('#ring'), films); $('#pAll').innerHTML = `<div class="sech"><div><div class="lab">De la plus ancienne à la plus récente</div><h2>Toutes ses œuvres</h2></div></div><div class="grid">${merged.map(f => card(f)).join('')}</div>`; }
      const top = works.find(f => backUrl(f.id)); if (top && !$('#p3 .bd img')) { const bd = $('#p3 .bd') || document.createElement('div'); bd.className = 'bd'; bd.innerHTML = imgTag(backUrl(top.id), ''); $('#p3').prepend(bd); applyDA(daFilm(top)); }
    }).catch(() => { });
  }
  if (!window.CC_SITE && films.length) $('#pAll').innerHTML = `<div class="sech"><div><h2>Toutes ses œuvres</h2></div></div><div class="grid">${films.map(f => card(f)).join('')}</div>`;
  const cached = await getFiche('p-' + s);
  const render = v => {
    txtSet = true; out.hidden = false;
    out.innerHTML = `${v.accroche ? `<p class="accroche">${esc(v.accroche)}</p>` : ''}${md(v.portrait || '')}`;
    if (v.commencer) { const st = $('#pStart'); st.hidden = false; st.innerHTML = `<div class="lab" style="margin-bottom:10px">Par où commencer</div>${md(v.commencer)}${citedRow(v.commencer)}`; }
  };
  if (cached) return render(cached);
  if (!S.sample) { if (!window.CC_SITE) out.innerHTML = '<p class="mut">Le Critique n\'est pas disponible dans cette vue.</p>'; return; }
  try {
    const v = await askJSON(`${CRITIC}\n\nRédige le portrait de ${name}${films.length ? ' (au catalogue : ' + films.slice(0, 12).map(f => f.t + ' ' + f.y).join(', ') + ')' : ''}.\nRéponds en JSON : {"accroche": une phrase marquante qui résume son art, "portrait": 3 paragraphes (style, thèmes, évolution, place dans l'histoire du cinéma) où chaque œuvre citée est écrite [[Titre international|année]], "commencer": 1 paragraphe qui conseille par quels films commencer et dans quel ordre, avec [[Titre|année]]}`);
    const val = { accroche: String(v.accroche || ''), portrait: String(v.portrait || ''), commencer: String(v.commencer || ''), at: today() };
    if (current === 'personne-' + s) render(val); putFiche('p-' + s, val);
  } catch (e) { out.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}

/* ---------- texte du Critique : mise en forme et films cités ---------- */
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
/* Les films cités dans un texte apparaissent en affiches */
function citedFilms(t) { const out = []; for (const m of String(t || '').matchAll(/\[\[([^\]|]+?)(?:\|\s*(\d{4}))?\]\]/g)) { const ti = m[1].trim(), y = +m[2] || 0; let f = findFilm(ti, y) || (y ? null : findFilm(ti)); if (!f && y) { f = addFilm({ t: ti, y, g: ['dr'], src: 'stub' }); } if (f && !out.includes(f)) out.push(f); } return out; }
function citedRow(t) { const L = citedFilms(t); return L.length ? `<div class="cited" style="display:flex;gap:10px;overflow-x:auto;margin-top:14px;scrollbar-width:none">${L.map(f => `<a class="card" href="#film-${esc(f.id)}" data-tilt style="flex:0 0 78px"><div class="po" style="border-radius:10px">${posterHTML(f)}</div></a>`).join('')}</div>` : ''; }
document.addEventListener('click', async e => {
  const a = e.target.closest('a.fl[data-ft]'); if (!a) return; e.preventDefault();
  const t = a.dataset.ft, y = +a.dataset.fy || 0; a.style.opacity = .5;
  try { const f = (window.CC_SITE && y) ? (findFilm(t, y) || addFilm({ t, y, g: ['dr'], src: 'stub' })) : await ensureFilm(t, y); if (f) location.hash = 'film-' + f.id; else toast('Œuvre introuvable'); } catch (er) { toast(aiMsg(er)); } a.style.opacity = 1;
});
