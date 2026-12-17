// Bibliothèque TMDB partagée : utilisée par les fonctions serveur (api/*.js) et par le script d'import (import-catalog.mjs).
// Les fichiers dont le nom commence par « _ » ne deviennent pas des routes sur Vercel.
// Source des données : TMDB (themoviedb.org). Attribution obligatoire : logo TMDB et mention
// « This product uses the TMDB API but is not endorsed or certified by TMDB. » (voir le pied de page du site).

export const IMG = (p, w = 'w342') => p ? 'https://image.tmdb.org/t/p/' + w + p : null;
export const GEN = { 28: 'ac', 12: 'av', 16: 'an', 35: 'co', 80: 'cr', 99: 'do', 18: 'dr', 10751: 'fm', 14: 'fa', 36: 'hi', 27: 'ho', 10402: 'mu', 9648: 'th', 10749: 'ro', 878: 'sf', 53: 'th', 10752: 'gu', 37: 'we', 10770: 'dr', 10759: 'ac', 10765: 'sf', 10768: 'gu', 10762: 'fm', 10764: 'do', 10767: 'co', 10763: 'do', 10766: 'dr' };
export const latin = s => /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u.test(String(s || ''));
export const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- accès à l'API, avec limitation de débit et reprises ---------- */
export function tmdbAuth(key = process.env.TMDB_API_KEY) {
  if (!key) return null; const bearer = key.length > 60;
  return { headers: bearer ? { Authorization: 'Bearer ' + key, accept: 'application/json' } : { accept: 'application/json' }, q: bearer ? '' : 'api_key=' + encodeURIComponent(key) };
}
const BASE = () => process.env.TMDB_BASE || 'https://api.themoviedb.org/3';
let last = 0; const GAP = +(process.env.TMDB_GAP_MS || 28); // ≈ 35 requêtes/s au plus, sous la limite publique de TMDB
async function pace() { const now = Date.now(); const wait = Math.max(0, last + GAP - now); last = now + wait; if (wait) await new Promise(r => setTimeout(r, wait)); }
export async function tget(path, params = {}, { lang = 'fr-FR', tries = 4, timeout = 9000 } = {}) {
  const A = tmdbAuth(); if (!A) return null;
  const qs = new URLSearchParams({ ...(lang ? { language: lang } : {}), ...params }).toString();
  const url = `${BASE()}/${path}?${[qs, A.q].filter(Boolean).join('&')}`;
  for (let i = 0; i < tries; i++) {
    await pace(); const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(url, { headers: A.headers, signal: ctl.signal });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
      if (r.status === 401) throw Object.assign(new Error('Clé TMDB refusée (401)'), { fatal: true });
      const ra = +(r.headers.get('retry-after') || 0); await new Promise(res => setTimeout(res, ra ? ra * 1000 : 400 * 2 ** i));
    } catch (e) { if (e.fatal) throw e; await new Promise(res => setTimeout(res, 400 * 2 ** i)); }
    finally { clearTimeout(t); }
  }
  return null;
}

/* ---------- estimation automatique du profil émotionnel (à afficher comme telle) ----------
   Dimensions : Tension, Émotion, Rythme, Humour, Romance, Complexité, Violence, Concentration, Mélancolie, Réconfort, Intensité visuelle, Intensité psychologique */
const GDIM = { ac: [2, 0, 3, 0, 0, 0, 2, 0, 0, 0, 2, 0], av: [1, 0, 2, 0, 0, 0, 0, 0, 0, 1, 2, 0], an: [0, 1, 1, 1, 0, 0, 0, 0, 0, 2, 2, 0], co: [0, 0, 1, 3, 0, 0, 0, 0, 0, 2, 0, 0], cr: [2, 0, 1, 0, 0, 1, 2, 1, 0, 0, 0, 1], do: [0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0], dr: [0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1], fm: [0, 1, 1, 1, 0, 0, 0, 0, 0, 3, 1, 0], fa: [1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 3, 0], hi: [0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0], ho: [3, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 2], mu: [0, 1, 1, 1, 1, 0, 0, 0, 0, 2, 2, 0], th: [3, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 2], ro: [0, 1, 0, 0, 3, 0, 0, 0, 1, 1, 0, 0], sf: [1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 2, 1], gu: [2, 2, 1, 0, 0, 0, 3, 1, 1, 0, 2, 1], we: [1, 0, 1, 0, 0, 0, 2, 0, 0, 0, 2, 0], no: [2, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1] };
const KWD = [
  [/time travel|nonlinear|non-linear|dream|surreal|mind-?bend|parallel (world|universe)|memory loss|amnesia|unreliable/, [0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 1]],
  [/grief|death of|terminal illness|cancer|suicide|loss of loved|mourning|dying/, [0, 1, -1, 0, 0, 0, 0, 0, 2, -1, 0, 1]],
  [/feel[- ]?good|friendship|coming of age|road trip|family relationships|heartwarming/, [0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0]],
  [/serial killer|gore|torture|massacre|brutality|graphic violence|splatter/, [1, 0, 0, 0, 0, 0, 2, 0, 0, -1, 0, 2]],
  [/revenge|vengeance/, [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1]],
  [/satire|parody|dark comedy|black comedy|absurd/, [0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0]],
  [/heist|con artist|robbery/, [1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0]],
  [/slow cinema|contemplative|meditative|minimalism/, [0, 0, -2, 0, 0, 0, 0, 2, 1, 0, 0, 0]],
  [/love|romance|forbidden love|lovers|first love/, [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]],
  [/nostalgi|childhood memories|summer/, [0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]],
  [/psychological|paranoia|obsession|manipulation|gaslighting|madness|identity/, [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 2]],
  [/epic|spectacle|battle|space opera/, [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0]],
  [/stop motion|hand-drawn|anime|black and white|neo-noir|visually striking/, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0]],
  [/war crime|genocide|holocaust|rape|child abuse/, [1, 2, 0, -1, 0, 0, 2, 1, 1, -2, 0, 3]]
];
export function emoEstimate(genres, keywords) {
  const d = Array(12).fill(0);
  for (const g of genres) (GDIM[g] || []).forEach((v, i) => d[i] = Math.max(d[i], v));
  const kw = keywords.join(' | ').toLowerCase();
  for (const [re, add] of KWD) if (re.test(kw)) add.forEach((v, i) => d[i] += v);
  const e = d.map(v => Math.max(0, Math.min(3, v)));
  const M = []; const push = (c, ok) => ok && !M.includes(c) && M.push(c);
  push('dro', e[3] >= 2); push('rom', e[4] >= 2); push('eff', genres.includes('ho')); push('ten', e[0] >= 3 && !genres.includes('ho')); push('mel', e[8] >= 2); push('cer', e[5] >= 2); push('noi', e[6] >= 2 && e[11] >= 2 && !genres.includes('ho')); push('rec', e[9] >= 2); push('epi', e[10] >= 3 && e[2] >= 2); push('emo', e[1] >= 2 && e[8] >= 1); push('con', e[7] >= 2 && e[2] === 0); push('ave', genres.includes('av'));
  return { e: e.join(''), m: M.slice(0, 3).join(',') };
}

/* ---------- construction d'une fiche normalisée ---------- */
const APPEND = 'credits,keywords,images,videos,alternative_titles,release_dates,watch/providers,external_ids,recommendations,translations';
export async function fetchMovie(id) { return tget('movie/' + id, { append_to_response: APPEND, include_image_language: 'null,fr,en', include_video_language: 'fr,en' }); }
const MIN_RT = 60; // long-métrage : 60 minutes et plus (courts-métrages comptés à part)

export function buildMovie(d, { legacyId = null, legacyT = null, editorial = false } = {}) {
  const orig = d.original_title || ''; const fr = d.title || '';
  const tr = (d.translations?.translations || []);
  const en = tr.find(x => x.iso_639_1 === 'en')?.data?.title || '';
  const t = legacyT || (latin(orig) ? orig : (en || fr || orig));
  const y = parseInt(String(d.release_date || '').slice(0, 4)) || 0;
  const g = [...new Set((d.genres || []).map(x => GEN[x.id]).filter(Boolean))].slice(0, 4);
  const crew = d.credits?.crew || []; const cast = (d.credits?.cast || []).slice().sort((a, b) => a.order - b.order);
  const by = job => crew.filter(c => c.job === job).map(c => [c.id, c.name]);
  const dirs = by('Director');
  const kwArr = (d.keywords?.keywords || []).map(k => k.name);
  const ovFr = (d.overview || '').trim();
  const ovEn = tr.find(x => x.iso_639_1 === 'en')?.data?.overview || '';
  const imgs = d.images?.backdrops || []; const clean = imgs.filter(x => !x.iso_639_1);
  const gal = (clean.length >= 3 ? clean : imgs).slice(0, 8).map(x => x.file_path);
  const vids = (d.videos?.results || []).filter(v => v.site === 'YouTube' && /Trailer|Teaser/.test(v.type)).sort((a, b) => (b.official - a.official) || ((b.iso_639_1 === 'fr') - (a.iso_639_1 === 'fr')));
  const P = d['watch/providers']?.results?.FR || null;
  const prov = P ? { at: new Date().toISOString().slice(0, 10), link: P.link || null, sub: (P.flatrate || []).map(p => [p.provider_name, p.logo_path]), free: [...(P.free || []), ...(P.ads || [])].map(p => [p.provider_name, p.logo_path]), rent: [...(P.rent || []), ...(P.buy || [])].map(p => [p.provider_name, p.logo_path]).filter((x, i, a) => a.findIndex(z => z[0] === x[0]) === i) } : null;
  const relFR = (d.release_dates?.results || []).find(r => r.iso_3166_1 === 'FR');
  const cert = relFR?.release_dates?.find(x => x.certification)?.certification || '';
  const co = [...new Set([...(d.production_countries || []).map(c => c.iso_3166_1), ...(d.origin_country || [])])].slice(0, 4);
  const emo = emoEstimate(g, kwArr);
  const row = {
    id: legacyId || (slug(t) + '-' + y), tm: d.id, t, fr: fr && norm(fr) !== norm(t) ? fr : '', o: orig && orig !== t && !latin(orig) ? orig : (orig !== t && orig !== fr ? orig : ''),
    y, k: g.includes('do') ? 'd' : 'f', rt: d.runtime || 0, g, co, la: d.original_language || '', d: dirs.map(x => x[1]), c: cast.slice(0, 4).map(x => x.name),
    p: d.poster_path || '', b: d.backdrop_path || '', pop: Math.round((d.popularity || 0) * 10) / 10, v: Math.round((d.vote_average || 0) * 10) / 10, vc: d.vote_count || 0, e: emo.e, m: emo.m
  };
  const detail = {
    tm: d.id, id: row.id, imdb: d.imdb_id || d.external_ids?.imdb_id || null, ov: ovFr || '', ovl: ovFr ? 'fr' : (ovEn ? 'en' : ''), oven: ovFr ? '' : ovEn, tag: d.tagline || '',
    b: d.backdrop_path || '', gal, d: dirs, c: cast.slice(0, 15).map(x => [x.id, x.name, x.character || '', x.profile_path || '']),
    crew: { sc: [...by('Screenplay'), ...by('Writer')].slice(0, 4), ph: by('Director of Photography').slice(0, 2), mu: by('Original Music Composer').slice(0, 2), ed: by('Editor').slice(0, 2), pr: by('Producer').slice(0, 3) },
    dph: dirs.map(([id]) => crew.find(c => c.id === id)?.profile_path || ''),
    kw: kwArr.slice(0, 20), alt: [...new Set((d.alternative_titles?.titles || []).map(a => a.title))].filter(x => x !== t && x !== fr).slice(0, 8),
    col: d.belongs_to_collection ? [d.belongs_to_collection.id, d.belongs_to_collection.name] : null,
    prod: (d.production_companies || []).map(c => c.name).slice(0, 4), budget: d.budget || 0, revenue: d.revenue || 0, rel: d.release_date || '', cert, status: d.status || '',
    tr: vids[0]?.key || '', prov, rec: (d.recommendations?.results || []).slice(0, 12).map(r => r.id)
  };
  const lvl = level(row, detail, editorial);
  row.lvl = lvl; detail.lvl = lvl;
  const shortFilm = row.rt && row.rt < MIN_RT && y >= 1930; const announced = d.status && d.status !== 'Released';
  return { row, detail, shortFilm, announced };
}

/* ---------- niveaux de complétude ----------
   A : identifié (id, titre, année, type, source)
   B : essentielle (titres, affiche, synopsis FRANÇAIS, genres, durée*, réalisation, distribution, pays, langue)  *exception documentée : films muets sans durée connue
   C : détaillée = B + au moins 4 compléments vérifiés parmi 12
   D : éditorialisée = C + contenu éditorial Contrechamp (accroche, profil émotionnel annoté…) */
export const EXTRAS = { backdrop: (r, x) => !!x.b, galerie: (r, x) => x.gal.length >= 3, equipe: (r, x) => Object.values(x.crew).filter(a => a.length).length >= 2, personnages: (r, x) => x.c.filter(c => c[2]).length >= 3, motscles: (r, x) => x.kw.length >= 3, titresAlt: (r, x) => x.alt.length >= 1, votes: (r, x) => r.vc >= 50, collection: (r, x) => !!x.col, production: (r, x) => x.prod.length >= 1, bandeAnnonce: (r, x) => !!x.tr, disponibilites: (r, x) => !!(x.prov && (x.prov.sub.length || x.prov.free.length || x.prov.rent.length)), relations: (r, x) => x.rec.length >= 3 };
export function level(r, x, editorial) {
  if (!(r.tm && r.t && r.y && r.k)) return '';
  const B = r.p && x.ovl === 'fr' && x.ov.length >= 40 && r.g.length && (r.rt || r.y < 1930) && r.d.length && r.c.length && r.co.length && r.la;
  if (!B) return 'A';
  const n = Object.values(EXTRAS).filter(f => f(r, x)).length;
  if (n < 4) return 'B';
  return editorial ? 'D' : 'C';
}

/* ---------- recherche ---------- */
export async function searchMovie(t, y) {
  const s = async (q, yy) => (await tget('search/movie', { query: q, ...(yy ? { year: String(yy) } : {}), include_adult: 'false' }))?.results || [];
  let res = await s(t, y); if (!res.length && y) res = [...await s(t, y - 1), ...await s(t, y + 1)]; if (!res.length) res = await s(t);
  if (!res.length) return null;
  const n = norm(t);
  return res.map(x => ({ x, sc: (String(x.release_date || '').startsWith(String(y)) ? 3 : Math.abs((parseInt(x.release_date) || 0) - y) <= 1 ? 2 : 0) + ([x.title, x.original_title].some(z => norm(z) === n) ? 3 : 0) + Math.min(2, Math.log10((x.vote_count || 0) + 1)) })).sort((a, b) => b.sc - a.sc)[0].x;
}
