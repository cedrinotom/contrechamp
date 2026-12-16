// Stockage partagé (profils Letterboxd des amis, fiches, parcours) via Upstash Redis (offre gratuite).
// Variables : UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN (créées par l'intégration Upstash de Vercel,
// parfois nommées KV_REST_API_URL / KV_REST_API_TOKEN). Sans elles, l'app garde tout dans le navigateur.
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = async (...cmd) => { const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmd) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j.result; };
const ok = p => typeof p === 'string' && p.length < 600 && /^[A-Za-z0-9_\-.~:@+/]+$/.test(p) && !p.includes('..');

export default async function handler(req, res) {
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'Stockage non configuré' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const { op, path, value } = req.body || {};
  if (!ok(path)) return res.status(400).json({ error: 'chemin invalide' });
  const parts = path.split('/'); const parent = parts.slice(0, -1).join('/');
  try {
    if (op === 'get') { const v = await redis('GET', 'cc:' + path); return res.json({ value: v ? JSON.parse(v) : null }); }
    if (op === 'set') { const s = JSON.stringify(value ?? null); if (s.length > 900000) return res.status(413).json({ error: 'trop volumineux' }); await redis('SET', 'cc:' + path, s); if (parent) await redis('SADD', 'idx:' + parent, parts.at(-1)); return res.json({ ok: true }); }
    if (op === 'del') { await redis('DEL', 'cc:' + path); if (parent) await redis('SREM', 'idx:' + parent, parts.at(-1)); return res.json({ ok: true }); }
    if (op === 'list') {
      // Seules les collections publiques peuvent être listées : jamais les états ou historiques des utilisateurs
      if (!['films', 'profiles', 'parcours', 'fiches'].includes(path)) return res.status(403).json({ error: 'liste non autorisée' });
      const ids = (await redis('SMEMBERS', 'idx:' + path)) || []; if (!ids.length) return res.json({ items: [] });
      const vals = await redis('MGET', ...ids.slice(0, 2000).map(id => 'cc:' + path + '/' + id));
      return res.json({ items: ids.slice(0, 2000).map((id, i) => [path + '/' + id, vals[i] ? JSON.parse(vals[i]) : null]).filter(x => x[1]) });
    }
    res.status(400).json({ error: 'op inconnue' });
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
}
