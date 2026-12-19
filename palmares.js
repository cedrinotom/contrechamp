/* Contrechamp — palmarès (Oscars, BAFTA, César, Golden Globes, Cannes, Venise, Berlin) et pages des grands cinéastes.
   Palmarès : data/cat/x/awards.json, fabriqué par import-awards.mjs à partir de Wikidata (CC0).
   Les icônes sont des dessins originaux et génériques (étoile, losange, médaille, globe, lauriers) : elles ne reproduisent
   aucun trophée ni aucun logo déposé ; le nom de la récompense est toujours écrit à côté. */

let AW = null, AWP = null;
function loadAwards() { return AWP || (AWP = (window.CC_SITE ? fetch('data/cat/x/awards.json').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null)).then(j => AW = j)); }
const AW_ORDER = ['oscar', 'cannes', 'venise', 'berlin', 'cesar', 'bafta', 'globe'];
const AW_COL = { oscar: '#d9b45a', cannes: '#d9b45a', venise: '#d9b45a', berlin: '#d9b45a', cesar: '#c9c2b4', bafta: '#c9c2b4', globe: '#d9b45a' };
const LAUREL = '<path d="M9 19c-3-2-5-5-5-9M7 17c-1.6.2-3-.6-3.6-1.9M6 13.6c-1.5 0-2.7-1-3-2.3M5.6 10c-1.3-.3-2.1-1.4-2-2.7M15 19c3-2 5-5 5-9M17 17c1.6.2 3-.6 3.6-1.9M18 13.6c1.5 0 2.7-1 3-2.3M18.4 10c1.3-.3 2.1-1.4 2-2.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
const AW_ICON = {
  oscar: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="currentColor"/>',
  bafta: '<path d="M12 3l7 9-7 9-7-9z" fill="currentColor"/><path d="M12 7l3.8 5L12 17l-3.8-5z" fill="rgb(0 0 0/.25)"/>',
  cesar: '<circle cx="12" cy="12" r="8" fill="currentColor"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="rgb(0 0 0/.3)" stroke-width="1.6"/>',
  globe: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 12h16M12 4c2.4 2.2 3.6 5 3.6 8s-1.2 5.8-3.6 8c-2.4-2.2-3.6-5-3.6-8S9.6 6.2 12 4z" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  cannes: LAUREL + '<circle cx="12" cy="10" r="2.4" fill="currentColor"/>',
  venise: LAUREL + '<path d="M12 7.5l1.2 2.4 2.6.3-1.9 1.8.5 2.6L12 13.3l-2.4 1.3.5-2.6-1.9-1.8 2.6-.3z" fill="currentColor"/>',
  berlin: LAUREL + '<rect x="10" y="8" width="4" height="5" rx="1" fill="currentColor"/>'
};
const awIcon = (k, won) => `<svg class="aw-i ${won ? 'w' : 'n'}" viewBox="0 0 24 24" aria-hidden="true" style="color:${won ? AW_COL[k] : 'currentColor'}">${AW_ICON[k] || AW_ICON.cesar}</svg>`;
function awSort(L) { return [...L].sort((a, b) => b[3] - a[3] || AW_ORDER.indexOf(a[0]) - AW_ORDER.indexOf(b[0]) || (b[2] || 0) - (a[2] || 0)); }
/* rendu : un bandeau de familles (victoires / nominations), puis le détail */
function awHTML(L, opt = {}) {
  if (!L?.length || !AW) return '';
  const fams = AW_ORDER.filter(k => L.some(x => x[0] === k));
  const head = fams.map(k => { const w = L.filter(x => x[0] === k && x[3]).length, n = L.filter(x => x[0] === k && !x[3]).length; return `<span class="aw-f">${awIcon(k, w)}<b>${esc(AW.fam[k] || k)}</b><small>${[w && plural(w, 'victoire'), n && plural(n, 'nomination')].filter(Boolean).join(' · ')}</small></span>`; }).join('');
  const rows = awSort(L).slice(0, opt.max || 60).map(x => { const f = x[4] && CAT.byTm?.get(x[4]); return `<li class="${x[3] ? 'w' : 'n'}">${awIcon(x[0], x[3])}<span><b>${esc(x[1] || AW.fam[x[0]])}</b>${x[2] ? ` · ${x[2]}` : ''}${f ? ` · <a href="#film-${esc(f.id)}">${esc(title(f))}</a>` : ''}${x[3] ? '' : ' <small>(nomination)</small>'}</span></li>`; }).join('');
  return `<div class="aw"><div class="aw-head">${head}</div>${opt.open ? `<ul class="aw-l">${rows}</ul>` : `<details><summary>Voir le détail</summary><ul class="aw-l">${rows}</ul></details>`}<p class="t-ann">Source : Wikidata (données libres). Seules les récompenses qui y sont enregistrées apparaissent.</p></div>`;
}
async function awMountFilm(f) {
  const sec = $('#awS'); if (!sec || !f?.tm) return;
  await loadAwards(); const L = AW?.f?.[f.tm];
  if (!L?.length || !sec.isConnected) return;
  sec.hidden = false; $('#aw').innerHTML = awHTML(L, { open: L.length <= 8 });
}
function personIdByName(n) {
  if (!CAT.people) return 0; const k = norm(n); let best = null;
  for (const p of CAT.people.values()) if (p.k === k && (!best || (p.cnt || 0) > (best.cnt || 0))) best = p;
  return best?.id || 0;
}
async function awMountPerson(pid, name, el) {
  if (!el) return; await loadAwards(); if (!AW) return;
  if (!pid) { await loadPeople(); pid = personIdByName(name); }
  const L = pid && AW.p?.[pid]; if (!L?.length || !el.isConnected) return;
  el.innerHTML = `<div class="t-meta" style="margin-bottom:10px">Palmarès</div>${awHTML(L)}`; el.hidden = false;
}

/* ---------- les grands cinéastes ---------- */
let CINE = null, CINEP = null;
function loadCineastes() { return CINEP || (CINEP = fetch('cineastes.json').then(r => r.ok ? r.json() : []).catch(() => []).then(a => CINE = a.map(x => ({ ...x, s2: slug(x.n) })))); }
function cineFilms(n) { const k = norm(n); return S.films.filter(f => f.k !== 's' && f.d.some(d => norm(d) === k)).sort((a, b) => a.y - b.y); }
function cinePhoto(n) { if (!CAT.people) return ''; const id = personIdByName(n); const p = id && CAT.people.get(id); return p?.ph ? TMI(p.ph, 'w185') : ''; }
function cineTile(c) { const ph = cinePhoto(c.n); return `<a class="ci-t" href="#cineaste-${esc(c.s2)}"><span class="ci-ph">${ph ? `<img src="${esc(ph)}" alt="" loading="lazy" decoding="async">` : `<i>${esc(c.n[0])}</i>`}</span><b>${esc(c.n)}</b><small>${esc(c.s.slice(0, 2).join(' · '))}</small></a>`; }
async function cineastesSection(el) {
  if (!el) return; await loadCineastes(); if (!CINE.length) return;
  const draw = () => { if (!el.isConnected) return; el.innerHTML = `${secH(CINE.length + ' portraits', 'Les grands cinéastes', 'Un portrait, leurs marques de fabrique, par où commencer, et leurs films dans Contrechamp.')}<div class="ci-grid">${CINE.map(cineTile).join('')}</div>`; };
  draw(); if (!CAT.people) loadPeople().then(draw);
}
async function viewCineaste(s) {
  setView('<div class="wrap pt"><span class="spin"></span></div>', { col: '#3a2f2a' });
  await Promise.all([loadCineastes(), loadCatalog(), loadPeople()]); if (current !== 'cineaste-' + s) return;
  const c = CINE.find(x => x.s2 === s);
  if (!c) { setView(`<div class="wrap pt"><h1 class="t-col">Cinéaste introuvable</h1><p><a href="#univers">Retour aux Univers</a></p></div>`); return; }
  const draw = () => {
    if (current !== 'cineaste-' + s) return;
    const F = cineFilms(c.n); const start = findFilm(c.c[0], c.c[1]) || F.find(f => norm(f.t) === norm(c.c[0]));
    const ph = cinePhoto(c.n); const pid = personIdByName(c.n);
    const hero = start || F.slice().sort((a, b) => (b.vc || 0) - (a.vc || 0))[0];
    setView(`<section class="hero" style="min-height:min(70vh,640px)">${hero ? heroBd(hero) : ''}<div class="hin one"><div class="stg ci-hero">
      <span class="ci-ph big">${ph ? `<img src="${esc(ph)}" alt="${esc(c.n)}" fetchpriority="high">` : `<i>${esc(c.n[0])}</i>`}</span>
      <div><div class="t-meta"><a href="#univers" style="color:inherit">Les grands cinéastes</a></div><h1 class="t-film" style="--fit:8vw;margin-top:8px">${esc(c.n)}</h1><p class="t-acc" style="margin-top:12px;max-width:46ch">${esc(c.b)}</p>
      <div class="chips" style="margin-top:14px">${c.s.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div></div></div></div></section>
     <div class="wrap">
      ${start ? `<section class="sec rv"><div class="ci-start"><a class="po" href="#film-${esc(start.id)}">${posterHTML(start, 1)}</a><div><div class="t-meta">Par où commencer</div><h2 class="t-col" style="margin-top:8px">${esc(title(start))}</h2><p class="mut">${start.y}${start.rt ? ' · ' + rtLabel(start.rt) : ''}</p><a class="btn" href="#film-${esc(start.id)}" style="margin-top:10px">Voir le film</a></div></div></section>` : ''}
      <section class="sec rv" id="ciAw" hidden></section>
      <section class="sec rv">${secH(plural(F.length, 'film') + ' dans Contrechamp', 'Filmographie', 'Par ordre chronologique. Touchez une affiche pour l\'aperçu, une seconde fois pour la fiche complète.')}<div class="grid">${F.map(f => card(f)).join('') || '<p class="mut">Le catalogue est en cours de chargement…</p>'}</div>
       <p style="margin-top:16px"><button class="btn ghost" data-pn="${esc(c.n)}" ${pid ? `data-person="${pid}"` : ''}>Toute sa filmographie et sa biographie (TMDB)</button></p></section>
     </div>`, hero || { col: '#3a2f2a' });
    awMountPerson(pid, c.n, $('#ciAw'));
  };
  draw();
}
