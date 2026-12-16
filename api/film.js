// Données en direct d'une œuvre : TMDB (affiche, durée, résumé, plateformes en France via JustWatch),
// OMDb (IMDb, Rotten Tomatoes, Metacritic), AlloCiné et Letterboxd (lecture des pages publiques, au mieux).
// Variables : TMDB_API_KEY (obligatoire pour ce module), OMDB_API_KEY (facultative).
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' };
const num = s => { const n = parseFloat(String(s ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
const get = async (u, opt = {}) => { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000); try { return await fetch(u, { ...opt, signal: ctl.signal }); } finally { clearTimeout(t); } };

const GEN = { 28: 'ac', 12: 'av', 16: 'an', 35: 'co', 80: 'cr', 99: 'do', 18: 'dr', 10751: 'fm', 14: 'fa', 36: 'hi', 27: 'ho', 10402: 'mu', 9648: 'th', 10749: 'ro', 878: 'sf', 53: 'th', 10752: 'gu', 37: 'we', 10759: 'ac', 10765: 'sf', 10768: 'gu', 10762: 'fm', 10764: 'do', 10767: 'co', 10763: 'do', 10766: 'dr' };
const IMG = (p, w = 'w342') => p ? 'https://image.tmdb.org/t/p/' + w + p : null;
const latin = s => /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u.test(String(s || ''));
function tm() { const key = process.env.TMDB_API_KEY; if (!key) return null; const bearer = key.length > 60; return { opt: bearer ? { headers: { Authorization: 'Bearer ' + key } } : {}, q: bearer ? '' : '&api_key=' + key }; }
async function tget(path, params = '') { const T = tm(); if (!T) return null; const r = await get(`https://api.themoviedb.org/3/${path}?language=fr-FR${params}${T.q}`, T.opt); return r.ok ? r.json() : null; }
function toFilm(x, type) {
  const tv = (x.media_type || type) === 'tv'; const y = parseInt(String(x.release_date || x.first_air_date || '').slice(0, 4)) || 0;
  const orig = x.original_title || x.original_name || ''; const fr = x.title || x.name || '';
  return { t: latin(orig) ? orig : fr, fr: fr !== orig ? fr : '', o: latin(orig) ? '' : orig, y, k: tv ? 's' : ((x.genre_ids || []).includes(99) ? 'd' : 'f'), g: [...new Set((x.genre_ids || (x.genres || []).map(g => g.id)).map(i => GEN[i]).filter(Boolean))].slice(0, 3), co: (x.origin_country || []).slice(0, 3), poster: IMG(x.poster_path), backdrop: IMG(x.backdrop_path, 'w1280'), pop: x.popularity || 0 };
}
async function find(t, y, k, fr) {
  const type = k === 's' ? 'tv' : 'movie';
  const search = async (title, withYear) => { const yp = withYear && y ? (type === 'tv' ? '&first_air_date_year=' : '&year=') + y : ''; const j = await tget('search/' + type, '&query=' + encodeURIComponent(title) + yp); return j?.results || []; };
  let res = await search(t, true); if (!res.length && fr) res = await search(fr, true); if (!res.length) res = await search(t, false); if (!res.length && fr) res = await search(fr, false);
  if (!res.length) return null;
  return { type, hit: res.find(x => String(x.release_date || x.first_air_date || '').startsWith(String(y))) || res[0] };
}
async function tmdb(t, y, k, fr) {
  if (!tm()) return null; const F = await find(t, y, k, fr); if (!F) return null; const { type } = F;
  const d = await tget(`${type}/${F.hit.id}`, '&append_to_response=credits,watch/providers,external_ids,recommendations,videos,images&include_video_language=fr,en&include_image_language=null,fr,en'); if (!d) return null;
  const P = d['watch/providers']?.results?.FR || {};
  const names = a => (a || []).filter(p => p.provider_name).map(p => ({ n: p.provider_name, logo: IMG(p.logo_path, 'w154') }));
  const uniq = a => { const s = new Set(); return a.filter(x => !s.has(x.n) && s.add(x.n)); };
  const crew = d.credits?.crew || [];
  const dirs = type === 'tv' ? (d.created_by || []).map(c => ({ n: c.name, photo: IMG(c.profile_path, 'w185') })) : crew.filter(c => c.job === 'Director').map(c => ({ n: c.name, photo: IMG(c.profile_path, 'w185') }));
  const vid = (d.videos?.results || []).filter(v => v.site === 'YouTube' && /Trailer|Teaser/.test(v.type)).sort((a, b) => (b.iso_639_1 === 'fr') - (a.iso_639_1 === 'fr'))[0];
  return {
    tmdb: d.id, type, imdb: d.imdb_id || d.external_ids?.imdb_id || null,
    poster: IMG(d.poster_path, 'w500'), backdrop: IMG(d.backdrop_path, 'w1280'),
    duree: d.runtime || (d.episode_run_time && d.episode_run_time[0]) || null, saisons: d.number_of_seasons || null,
    resume: d.overview || '', tagline: d.tagline || '', tmdbNote: d.vote_average || null,
    backdrops: shots(d),
    prod: { studios: (d.production_companies || []).map(c => c.name).slice(0, 4), sortie: d.release_date || d.first_air_date || null, langue: d.original_language || null, budget: d.budget > 0 ? d.budget : null, recettes: d.revenue > 0 ? d.revenue : null, episodes: d.number_of_episodes || null, statut: d.status || null },
    film: { ...toFilm(d, type), co: (d.production_countries || []).map(c => c.iso_3166_1).slice(0, 3).concat(d.origin_country || []).slice(0, 3) },
    dirs, cast: (d.credits?.cast || []).slice(0, 12).map(c => ({ n: c.name, role: c.character || '', photo: IMG(c.profile_path, 'w185') })),
    reco: (d.recommendations?.results || []).slice(0, 12).map(x => toFilm(x, type)),
    trailer: vid ? 'https://www.youtube.com/watch?v=' + vid.key : null,
    abonnement: names(P.flatrate), gratuit: uniq([...names(P.free), ...names(P.ads)]), location: uniq([...names(P.rent), ...names(P.buy)]), lien: P.link || null
  };
}
/* Photographies du film sans texte (iso_639_1 nul) : utilisées pour les fonds, aperçus et jeux visuels */
function shots(d) { const b = d.images?.backdrops || []; const clean = b.filter(x => !x.iso_639_1); return (clean.length >= 3 ? clean : b).slice(0, 12).map(x => IMG(x.file_path, 'w1280')); }
/* Version légère (TMDB seul) pour les aperçus au survol et les jeux */
async function lite(t, y, k, fr) {
  if (!tm()) return null; const F = await find(t, y, k, fr); if (!F) return null;
  const d = await tget(`${F.type}/${F.hit.id}`, '&append_to_response=credits,videos,images&include_video_language=fr,en&include_image_language=null,fr,en'); if (!d) return null;
  const vid = (d.videos?.results || []).filter(v => v.site === 'YouTube' && /Trailer|Teaser/.test(v.type)).sort((a, b) => (b.iso_639_1 === 'fr') - (a.iso_639_1 === 'fr'))[0];
  return { resume: d.overview || '', duree: d.runtime || (d.episode_run_time && d.episode_run_time[0]) || null, poster: IMG(d.poster_path, 'w500'), backdrop: IMG(d.backdrop_path, 'w1280'), backdrops: shots(d), cast: (d.credits?.cast || []).slice(0, 8).map(c => ({ n: c.name, role: c.character || '', photo: IMG(c.profile_path, 'w185') })), trailer: vid ? 'https://www.youtube.com/watch?v=' + vid.key : null };
}
async function person(n) {
  const s = await tget('search/person', '&query=' + encodeURIComponent(n)); const h = s?.results?.[0]; if (!h) return null;
  const d = await tget('person/' + h.id, '&append_to_response=combined_credits'); if (!d) return null;
  let bio = d.biography || ''; if (!bio) { const T = tm(); const r = await get(`https://api.themoviedb.org/3/person/${h.id}?language=en-US${T.q}`, T.opt); bio = r.ok ? ((await r.json()).biography || '') : ''; }
  const dir = /Directing|Writing|Creator/.test(d.known_for_department || '');
  const cc = d.combined_credits || {}; const L = dir ? (cc.crew || []).filter(c => c.job === 'Director' || c.job === 'Creator') : (cc.cast || []);
  const seen = new Set(); const works = L.filter(x => (x.release_date || x.first_air_date) && !seen.has(x.id) && seen.add(x.id)).map(x => ({ ...toFilm(x), role: x.character || '' })).sort((a, b) => b.pop - a.pop).slice(0, 40).sort((a, b) => a.y - b.y);
  return { n: d.name, photo: IMG(d.profile_path, 'h632'), bio, naissance: d.birthday || null, deces: d.deathday || null, lieu: d.place_of_birth || '', metier: d.known_for_department || '', works, dir };
}
async function omdb(imdb) {
  const key = process.env.OMDB_API_KEY; if (!key || !imdb) return {};
  const r = await get(`https://www.omdbapi.com/?i=${imdb}&apikey=${key}`); const j = await r.json(); const R = Object.fromEntries((j.Ratings || []).map(x => [x.Source, x.Value]));
  return { imdb: num(j.imdbRating) ?? num(R['Internet Movie Database']), rt: num(R['Rotten Tomatoes']), mc: num(j.Metascore) ?? num(R['Metacritic']) };
}
async function allocine(title, y) {
  try {
    const r = await get('https://www.allocine.fr/rechercher/?q=' + encodeURIComponent(title), { headers: UA }); const h = await r.text();
    const ids = [...h.matchAll(/fichefilm_gen_cfilm=(\d+)\.html|cfilm=(\d+)/g)].map(m => m[1] || m[2]);
    const sids = [...h.matchAll(/ficheserie_gen_cserie=(\d+)\.html/g)].map(m => m[1]);
    const id = ids[0]; const url = id ? `https://www.allocine.fr/film/fichefilm_gen_cfilm=${id}.html` : sids[0] ? `https://www.allocine.fr/series/ficheserie_gen_cserie=${sids[0]}.html` : null; if (!url) return {};
    const p = await (await get(url, { headers: UA })).text();
    const notes = [...p.matchAll(/<span class="stareval-note"[^>]*>([\d,]+)<\/span>/g)].map(m => num(m[1]));
    const labels = [...p.matchAll(/class="rating-title[^"]*"[^>]*>\s*([^<]+?)\s*</g)].map(m => m[1].toLowerCase());
    const out = { url };
    labels.forEach((l, i) => { if (l.includes('presse')) out.presse = notes[i]; if (l.includes('spectateur')) out.spect = notes[i]; });
    if (out.presse == null && out.spect == null && notes.length) { out.presse = notes.length > 1 ? notes[0] : null; out.spect = notes.length > 1 ? notes[1] : notes[0]; }
    return out;
  } catch { return {}; }
}
async function letterboxd(tmdbId, type) {
  if (!tmdbId || type !== 'movie') return {};
  try {
    const r = await get(`https://letterboxd.com/tmdb/${tmdbId}/`, { headers: UA, redirect: 'follow' }); const h = await r.text();
    const m = h.match(/name="twitter:data2" content="([\d.]+) out of 5"/) || h.match(/"ratingValue":\s*([\d.]+)/);
    return { lb: m ? num(m[1]) : null, url: r.url };
  } catch { return {}; }
}

export default async function handler(req, res) {
  const q = req.query || {}; const clip = (v, n) => String(v ?? '').slice(0, n);
  const op = clip(q.op || 'film', 10), t = clip(q.t, 200), y = /^\d{0,4}$/.test(q.y || '') ? q.y : '', k = ['f', 's', 'd'].includes(q.k) ? q.k : 'f', fr = clip(q.fr, 200), n = clip(q.n, 120);
  try {
    if (op === 'status') { return res.json({ claude: !!process.env.ANTHROPIC_API_KEY, tmdb: !!process.env.TMDB_API_KEY, omdb: !!process.env.OMDB_API_KEY, store: !!((process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) && (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN)) }); }
    if (op === 'img') { if (!t) return res.status(400).json({ error: 't manquant' }); const F = await find(t, y, k, fr); res.setHeader('Cache-Control', 's-maxage=2592000, stale-while-revalidate=2592000'); return res.json({ poster: F ? IMG(F.hit.poster_path) : null, backdrop: F ? IMG(F.hit.backdrop_path, 'w1280') : null }); }
    if (op === 'lite') { if (!t) return res.status(400).json({ error: 't manquant' }); const L = await lite(t, y, k, fr); res.setHeader('Cache-Control', 's-maxage=604800, stale-while-revalidate=2592000'); return L ? res.json(L) : res.status(404).json({ error: 'introuvable' }); }
    if (op === 'person') { if (!n) return res.status(400).json({ error: 'n manquant' }); const P = await person(n); res.setHeader('Cache-Control', 's-maxage=604800'); return P ? res.json(P) : res.status(404).json({ error: 'introuvable' }); }
    if (!t) return res.status(400).json({ error: 't manquant' });
    const T = await tmdb(t, y, k, fr).catch(() => null);
    const [O, A, L] = await Promise.all([omdb(T?.imdb).catch(() => ({})), allocine(fr || t, y), letterboxd(T?.tmdb, T?.type)]);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.json({
      at: new Date().toISOString(), tmdb: T,
      notes: { imdb: O.imdb ?? null, rt: O.rt ?? null, mc: O.mc ?? null, allo_presse: A.presse ?? null, allo_spect: A.spect ?? null, lb: L.lb ?? null, sc: null },
      abonnement: T?.abonnement || [], gratuit: T?.gratuit || [], location: T?.location || [],
      sources: [T?.tmdb && { t: 'TMDB / JustWatch', u: T.lien || `https://www.themoviedb.org/${T.type}/${T.tmdb}` }, T?.imdb && { t: 'IMDb', u: 'https://www.imdb.com/title/' + T.imdb + '/' }, A.url && { t: 'AlloCiné', u: A.url }, L.url && { t: 'Letterboxd', u: L.url }].filter(Boolean)
    });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
