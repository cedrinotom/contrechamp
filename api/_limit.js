// Limitation d'usage de l'IA par adresse IP : par heure et par jour (Upstash si configuré, sinon mémoire de l'instance).
const HOUR = +(process.env.AI_LIMIT_PER_HOUR || 60), DAY = +(process.env.AI_LIMIT_PER_DAY || 300);
const mem = new Map();
export async function allowed(ip) {
  const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const h = 'rl:h:' + ip + ':' + Math.floor(Date.now() / 3600e3), d = 'rl:d:' + ip + ':' + Math.floor(Date.now() / 864e5);
  if (U && T) { try { const r = await fetch(U + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: JSON.stringify([['INCR', h], ['EXPIRE', h, 3700], ['INCR', d], ['EXPIRE', d, 90000]]) }); const j = await r.json(); return (j?.[0]?.result || 0) <= HOUR && (j?.[2]?.result || 0) <= DAY; } catch { } }
  const a = (mem.get(h) || 0) + 1, b = (mem.get(d) || 0) + 1; mem.set(h, a); mem.set(d, b); if (mem.size > 8000) mem.clear(); return a <= HOUR && b <= DAY;
}
