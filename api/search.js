// Recherche serveur : (1) TMDB pour retrouver les œuvres et personnes absentes de la base (niveau 2),
// (2) plein texte BM25 sur la base enrichie pour les descriptions (« film où sa vie est une émission télé »).
export const config = { maxDuration: 30 };
import { tget, IMG } from './_tmdb.js';
import { catalog, bm25 } from './_catalog.js';
export default async function handler(req, res) {
  const q = String(req.query?.q || '').trim().slice(0, 160); const mode = req.query?.mode === 'text' ? 'text' : req.query?.mode === 'ext' ? 'ext' : 'all';
  if (q.length < 2) return res.status(400).json({ error: 'Requête trop courte' });
  const out = { q, ext: [], text: [], tmdb: !!process.env.TMDB_API_KEY };
  try {
    const jobs = [];
    if (mode !== 'text' && process.env.TMDB_API_KEY) jobs.push(tget('search/multi', { query: q, include_adult: 'false' }).then(j => {
      out.ext = (j?.results || []).filter(x => ['movie', 'tv', 'person'].includes(x.media_type)).slice(0, 14).map(x => x.media_type === 'person'
        ? { type: 'person', id: x.id, n: x.name, ph: x.profile_path || '', dept: x.known_for_department || '', known: (x.known_for || []).slice(0, 3).map(k => k.title || k.name) }
        : { type: x.media_type, tm: x.id, t: x.original_title || x.original_name, fr: x.title || x.name, y: parseInt(x.release_date || x.first_air_date) || 0, p: x.poster_path || '', vc: x.vote_count || 0 });
    }));
    if (mode !== 'ext' && q.split(/\s+/).length >= 2) jobs.push(catalog(req).then(C => { out.text = bm25(C, q, { limit: 12 }).map(([tm, s]) => { const r = C.byTm.get(tm); return r ? { tm, id: r.id, t: r.t, fr: r.fr, y: r.y, p: r.p, s: Math.round(s * 10) / 10 } : null; }).filter(Boolean); }));
    await Promise.all(jobs);
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.json(out);
  } catch (e) { return res.status(502).json({ error: 'Recherche temporairement indisponible', detail: String(e.message || e).slice(0, 120) }); }
}
