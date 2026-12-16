// Données en direct d'une œuvre : TMDB (affiche, durée, résumé, plateformes en France via JustWatch),
// OMDb (IMDb, Rotten Tomatoes, Metacritic), AlloCiné et Letterboxd (lecture des pages publiques, au mieux).
// Variables : TMDB_API_KEY (obligatoire pour ce module), OMDB_API_KEY (facultative).
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' };
const num = s => { const n = parseFloat(String(s ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
const get = async (u, opt = {}) => { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000); try { return await fetch(u, { ...opt, signal: ctl.signal }); } finally { clearTimeout(t); } };

async function tmdb(t, y, k, fr) {
  const key = process.env.TMDB_API_KEY; if (!key) return null;
  const auth = key.length > 60 ? { headers: { Authorization: 'Bearer ' + key } } : {};
  const q = key.length > 60 ? '' : '&api_key=' + key;
  const type = k === 's' ? 'tv' : 'movie';
  const search = async (title, withYear) => { const yp = withYear && y ? (type === 'tv' ? '&first_air_date_year=' : '&year=') + y : ''; const r = await get(`https://api.themoviedb.org/3/search/${type}?query=${encodeURIComponent(title)}${yp}&language=fr-FR${q}`, auth); const j = await r.json(); return j.results || []; };
  let res = await search(t, true); if (!res.length && fr) res = await search(fr, true); if (!res.length) res = await search(t, false);
  if (!res.length) return null;
  const pickR = res.find(x => String(x.release_date || x.first_air_date || '').startsWith(String(y))) || res[0];
  const r = await get(`https://api.themoviedb.org/3/${type}/${pickR.id}?language=fr-FR&append_to_response=credits,watch/providers,external_ids${q}`, auth); const d = await r.json();
  const P = d['watch/providers']?.results?.FR || {};
  const names = a => (a || []).map(p => p.provider_name).filter(Boolean);
  return {
    tmdb: d.id, type, imdb: d.imdb_id || d.external_ids?.imdb_id || null,
    poster: d.poster_path ? 'https://image.tmdb.org/t/p/w500' + d.poster_path : null,
    backdrop: d.backdrop_path ? 'https://image.tmdb.org/t/p/w1280' + d.backdrop_path : null,
    duree: d.runtime || (d.episode_run_time && d.episode_run_time[0]) || null, saisons: d.number_of_seasons || null,
    resume: d.overview || '', tagline: d.tagline || '', tmdbNote: d.vote_average || null,
    abonnement: names(P.flatrate), gratuit: [...names(P.free), ...names(P.ads)], location: [...new Set([...names(P.rent), ...names(P.buy)])], lien: P.link || null
  };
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
  const { t, y, k = 'f', fr = '' } = req.query || {};
  if (!t) return res.status(400).json({ error: 't manquant' });
  try {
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
