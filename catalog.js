/* Contrechamp — catalogue étendu (base enrichie produite par import-catalog.mjs, fichiers data/cat).
   Rien n'est téléchargé au premier affichage : l'index est chargé quand le navigateur est libre, ou dès qu'une recherche le demande.
   Les fiches détaillées sont réparties en 256 fichiers et chargées une par une, au besoin. */
const CAT = { state: 'idle', n: 0, at: null, byTm: new Map(), shards: new Map(), report: null, people: null, peopleP: null, p: null };
const popBucket = vc => vc >= 5000 ? 1 : vc >= 1000 ? 2 : vc >= 200 ? 3 : 4;
function rowToFilm(a, cols) {
  const r = {}; cols.forEach((k, i) => r[k] = a[i]);
  const f = { id: r.id, tm: r.tm, t: r.t, fr: r.fr || '', o: r.o || '', y: +r.y, k: r.k || 'f', rt: +r.rt || 0, g: r.g ? String(r.g).split(',') : [], co: r.co ? String(r.co).split(',') : [], la: r.la, d: r.d ? String(r.d).split('|') : [], c: r.c ? String(r.c).split('|') : [], p: r.p, b: r.b, pop: +r.pop, v: +r.v, vc: +r.vc, lvl: r.lvl, src: 'cat' };
  const e = String(r.e || ''); f.mAuto = { pop: popBucket(f.vc), rt: f.rt, d: e.length === 12 ? [...e].map(Number) : Array(12).fill(1), mo: r.m ? String(r.m).split(',').filter(k => MOODS[k]) : [], ae: [], cx: '', auto: true };
  return f;
}
function loadCatalog() {
  if (CAT.p) return CAT.p;
  if (!window.CC_SITE) { CAT.state = 'none'; return CAT.p = Promise.resolve(false); }
  CAT.state = 'loading';
  // traitement par tranches de 1 000 œuvres, en rendant la main au navigateur entre chaque tranche : la page ne se fige jamais
  const pause = () => new Promise(r => setTimeout(r, 0));
  return CAT.p = fetch('data/cat/index.json').then(r => r.ok ? r.json() : null).then(async j => {
    if (!j?.rows) { CAT.state = 'none'; return false; }
    for (let i = 0; i < j.rows.length; i++) {
      if (i && i % 1000 === 0) await pause();
      const a = j.rows[i];
      const f = rowToFilm(a, j.cols); if (!f.tm) continue;
      const known = S.byId.get(f.id);
      if (known) { Object.assign(known, { tm: f.tm, p: f.p || known.p, b: f.b || known.b, rt: f.rt || known.rt, v: f.v, vc: f.vc, pop: f.pop, lvl: f.lvl, la: f.la }); if (!known.m) known.m = f.mAuto; CAT.byTm.set(f.tm, known); continue; }
      f.m = f.mAuto; const g = addFilm(f); CAT.byTm.set(f.tm, g);
    }
    CAT.n = j.rows.length; CAT.at = j.at; CAT.state = 'ready'; S.people = null; TASTE = null;
    // index de recherche préparé à l'avance, par tranches, quand le navigateur est libre
    (async () => { for (let i = 0; i < S.films.length; i++) { if (i % 2000 === 0) await pause(); filmKeys(S.films[i]); } })();
    document.dispatchEvent(new CustomEvent('catalog'));
    return true;
  }).catch(() => { CAT.state = 'none'; return false; });
}
/* Fiche détaillée d'une œuvre du catalogue (synopsis, distribution, équipe, galerie, disponibilités…) */
const hex2 = n => (n % 256).toString(16).padStart(2, '0');
async function getDetail(f) {
  if (!f?.tm || !window.CC_SITE) return null;
  const k = (f.k === 's' ? 'tv-' : '') + hex2(f.tm);
  if (f.src === 'ext' && f.det) return f.det;
  if (!CAT.shards.has(k)) CAT.shards.set(k, fetch(`data/cat/${f.k === 's' ? 'tv-' : ''}d/${hex2(f.tm)}.json`).then(r => r.ok ? r.json() : []).then(a => new Map(a.map(x => [x.tm, x]))).catch(() => new Map()));
  return (await CAT.shards.get(k)).get(f.tm) || null;
}
/* Œuvre absente de la base : identification et fiche construite à la volée depuis TMDB (niveau 2) */
async function extFilm(tm, kind = 'movie') {
  const known = CAT.byTm.get(+tm); if (known) return known;
  const r = await fetch(`/api/film?op=movie&id=${encodeURIComponent(tm)}&kind=${kind}`); if (!r.ok) throw new Error('introuvable');
  const j = await r.json(); if (!j.row) throw new Error('introuvable');
  const f = rowToFilm(COLS_ROW.map(k => Array.isArray(j.row[k]) ? j.row[k].join(k === 'd' || k === 'c' ? '|' : ',') : j.row[k]), COLS_ROW);
  f.src = 'ext'; f.det = j.detail; f.m = f.mAuto;
  const g = addFilm(f); g.det = j.detail; g.tm = f.tm; g.p = g.p || f.p; g.b = g.b || f.b; CAT.byTm.set(f.tm, g);
  if (S.db) persistFilm(g);
  return g;
}
const COLS_ROW = ['id', 'tm', 't', 'fr', 'o', 'y', 'k', 'rt', 'g', 'co', 'la', 'd', 'c', 'p', 'b', 'pop', 'v', 'vc', 'lvl', 'e', 'm'];
/* Index des personnes (réalisation, interprétation, scénario, image, musique) */
function loadPeople() {
  if (CAT.peopleP) return CAT.peopleP;
  return CAT.peopleP = (window.CC_SITE ? fetch('data/cat/people.json').then(r => r.ok ? r.json() : []).catch(() => []) : Promise.resolve([])).then(async a => {
    const M = new Map(); let i = 0; for (const [id, n, ph, roles, cnt] of a) { if (++i % 3000 === 0) await new Promise(r => setTimeout(r, 0)); const k = norm(n); M.set(id, { id, n, ph, roles, cnt, k, kc: k.replace(/ /g, '') }); } return CAT.people = M;
  });
}
const ROLE_FR = { R: 'Réalisation', A: 'Interprétation', S: 'Scénario', P: 'Image', M: 'Musique' };
/* Chargement différé : après l'affichage, quand le navigateur est libre */
function catalogIdle() { const go = () => { loadCatalog(); loadPeople(); }; ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2500); }
