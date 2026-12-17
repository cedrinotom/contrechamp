// Parcours de TOUT le catalogue (fiches détaillées + catalogue étendu importé depuis TMDB), avec filtres et pagination.
// GET /api/browse?g=th,dr&y1=1970&y2=1979&co=JP,KR&la=ja&rt1=0&rt2=120&minv=50&sort=pop|note|recent|ancien|court|az&q=titre&page=0
import { catalog, extRows, extManifest } from './_catalog.js';
import { norm } from './_tmdb.js';
export const config = { maxDuration: 30 };
const list = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 20);
export default async function handler(req, res) {
  const q = req.query || {}; const t0 = Date.now();
  const G = list(q.g), CO = list(q.co).map(s => s.toUpperCase()), LA = list(q.la).map(s => s.toLowerCase());
  const y1 = +q.y1 || 0, y2 = +q.y2 || 0, rt1 = +q.rt1 || 0, rt2 = +q.rt2 || 0, minv = +q.minv || 0, maxv = +q.maxv || 0; const page = Math.max(0, Math.min(500, +q.page || 0)); const per = Math.max(12, Math.min(96, +q.per || 48));
  const text = norm(q.q || '');
  const C = await catalog(req); const man = await extManifest(req);
  const core = C.rows.filter(r => r.k !== 's').map(r => ({ tm: r.tm, id: r.id, t: r.t, fr: r.fr, y: r.y, rt: r.rt, g: r.g, co: r.co, la: r.la, p: r.p, v: r.v, vc: r.vc, pop: r.pop, lvl: r.lvl }));
  const ext = await extRows(req, { minY: y1, maxY: y2 });
  const ok = r => (!G.length || G.every(g => r.g.includes(g))) && (!y1 || r.y >= y1) && (!y2 || r.y <= y2) && (!CO.length || r.co.some(c => CO.includes(c))) && (!LA.length || LA.includes(r.la)) && (!rt1 || r.rt >= rt1) && (!rt2 || (r.rt > 0 && r.rt <= rt2)) && (!minv || r.vc >= minv) && (!maxv || r.vc <= maxv) && (!text || norm(r.t + ' ' + (r.fr || '')).includes(text));
  let L = [...core.filter(ok), ...ext.filter(ok)];
  const s = q.sort || 'pop';
  const by = { pop: (a, b) => b.pop - a.pop, note: (a, b) => (b.vc >= 50) - (a.vc >= 50) || b.v - a.v, recent: (a, b) => b.y - a.y, ancien: (a, b) => (a.y || 9999) - (b.y || 9999), court: (a, b) => (a.rt || 999) - (b.rt || 999), az: (a, b) => (a.fr || a.t).localeCompare(b.fr || b.t, 'fr') }[s] || ((a, b) => b.pop - a.pop);
  L.sort(by);
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.json({ total: L.length, page, per, rows: L.slice(page * per, page * per + per), catalog: { detailed: C.rows.length, extended: man.total || 0, at: man.at || null }, ms: Date.now() - t0 });
}
