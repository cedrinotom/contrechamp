// Accès serveur au catalogue publié (data/cat) : index, facettes, recherche plein texte BM25.
// Chargé une fois par instance serveur puis gardé en mémoire.
import { norm } from './_tmdb.js';
const STOP = new Set('le la les un une des de du d l et ou a au aux en dans sur pour par avec sans qui que quoi dont ou est sont etait film films truc chose ca ce cet cette ces son sa ses leur leurs il elle ils elles on je j me moi tu nous vous y pas plus tres trop comme mais the a an of and or in on to with movie about is are'.split(' '));
const stem = w => w.length > 4 ? w.replace(/(ements|ement|ations|ation|euses|euse|eurs|eur|ives|ive|ifs|if|es|s|x)$/, '') : w;
export const tokens = s => norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w)).map(stem);
let CACHE = null, AT = 0;
export function origin(req) { const h = req.headers['x-forwarded-host'] || req.headers.host; const pr = req.headers['x-forwarded-proto'] || (/^localhost|^127\./.test(h) ? 'http' : 'https'); return `${pr}://${h}`; }
export async function catalog(req) {
  // catalogue absent : on revérifie toutes les 2 minutes (l'import peut être publié entre-temps)
  if (CACHE && Date.now() - AT < (CACHE.empty ? 120e3 : 6 * 3600e3)) return CACHE;
  const base = origin(req);
  const [idx, txt] = await Promise.all([fetch(base + '/data/cat/index.json').then(r => r.ok ? r.json() : null).catch(() => null), fetch(base + '/data/cat/text.json').then(r => r.ok ? r.json() : null).catch(() => null)]);
  if (!idx?.rows) { AT = Date.now(); return CACHE = { rows: [], byTm: new Map(), bm: null, empty: true }; }
  const rows = idx.rows.map(a => { const r = Object.fromEntries(idx.cols.map((k, i) => [k, a[i]])); r.g = r.g ? String(r.g).split(',') : []; r.co = r.co ? String(r.co).split(',') : []; r.d = r.d ? String(r.d).split('|') : []; r.c = r.c ? String(r.c).split('|') : []; r.e = String(r.e || ''); r.m = r.m ? String(r.m).split(',') : []; return r; });
  const byTm = new Map(rows.map(r => [r.tm, r]));
  // index inversé BM25
  const docs = []; const df = new Map(); const post = new Map(); let total = 0;
  for (const [tm, text] of txt || []) {
    const toks = tokens(text); const tf = new Map(); toks.forEach(t => tf.set(t, (tf.get(t) || 0) + 1)); const i = docs.length; docs.push({ tm, len: toks.length }); total += toks.length;
    for (const [t, n] of tf) { df.set(t, (df.get(t) || 0) + 1); let p = post.get(t); if (!p) post.set(t, p = []); p.push(i, n); }
  }
  AT = Date.now();
  return CACHE = { rows, byTm, bm: { docs, df, post, avg: total / Math.max(1, docs.length) }, at: idx.at };
}
export function bm25(C, query, { limit = 60, k1 = 1.3, b = .72, allow = null } = {}) {
  if (!C.bm) return [];
  const { docs, df, post, avg } = C.bm; const N = docs.length; const sc = new Map();
  for (const t of new Set(tokens(query))) {
    const p = post.get(t); if (!p) continue; const idf = Math.log(1 + (N - df.get(t) + .5) / (df.get(t) + .5));
    for (let j = 0; j < p.length; j += 2) { const d = docs[p[j]]; if (allow && !allow.has(d.tm)) continue; const tf = p[j + 1]; sc.set(d.tm, (sc.get(d.tm) || 0) + idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * d.len / avg))); }
  }
  return [...sc.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

/* ---------- catalogue étendu (toute la base TMDB importée par import-all.mjs) : chargé par décennie, à la demande ---------- */
let EXT = { man: null, at: 0, chunks: new Map() };
export async function extManifest(req) {
  if (EXT.man && Date.now() - EXT.at < 3 * 3600e3) return EXT.man;
  const m = await fetch(origin(req) + '/data/cat/ext/manifest.json').then(r => r.ok ? r.json() : null).catch(() => null);
  EXT = { man: m || { chunks: [], total: 0 }, at: Date.now(), chunks: new Map() }; return EXT.man;
}
export async function extRows(req, { minY = 0, maxY = 0 } = {}) {
  const m = await extManifest(req); const base = origin(req);
  const need = (m.chunks || []).filter(c => (!minY || !c.dec || c.dec + 9 >= minY) && (!maxY || !c.dec || c.dec <= maxY));
  const parts = await Promise.all(need.map(c => { if (!EXT.chunks.has(c.f)) EXT.chunks.set(c.f, fetch(`${base}/data/cat/ext/${c.f}`).then(r => r.ok ? r.json() : { rows: [] }).then(j => j.rows.map(a => ({ tm: a[0], t: a[1], fr: a[2], y: a[3], rt: a[4], g: a[5] ? a[5].split(',') : [], co: a[6] ? a[6].split(',') : [], la: a[7], p: a[8], v: a[9], vc: a[10], pop: a[11], ext: 1 }))).catch(() => [])); return EXT.chunks.get(c.f); }));
  return parts.flat();
}
