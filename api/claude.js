// Le Critique : relaie les demandes de l'app vers l'API Claude (Anthropic).
// Variable d'environnement requise : ANTHROPIC_API_KEY
const MODELS = {
  quick: process.env.CLAUDE_MODEL_QUICK || 'claude-haiku-5-5',
  default: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
  complex: process.env.CLAUDE_MODEL_COMPLEX || 'claude-opus-5-5'
};
const WEB_TOOL = process.env.CLAUDE_WEB_TOOL || 'web_search_20250305';

// Protection contre les abus : limite par adresse IP (Upstash si configuré, sinon mémoire de l'instance).
const LIMIT = +(process.env.AI_LIMIT_PER_HOUR || 60);
const mem = new Map();
async function allowed(ip) {
  const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const k = 'rl:' + ip + ':' + Math.floor(Date.now() / 3600000);
  if (U && T) { try { const r = await fetch(U + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: JSON.stringify([['INCR', k], ['EXPIRE', k, 3700]]) }); const j = await r.json(); return (j?.[0]?.result || 0) <= LIMIT; } catch { } }
  const n = (mem.get(k) || 0) + 1; mem.set(k, n); if (mem.size > 5000) mem.clear(); return n <= LIMIT;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: 'ANTHROPIC_API_KEY manquante', code: 'not_granted' });
  const { input, tier = 'default', web = false } = req.body || {};
  if (!input || (typeof input !== 'string' && !Array.isArray(input))) return res.status(400).json({ error: 'input manquant', code: 'invalid_request' });
  if (JSON.stringify(input).length > 120000) return res.status(413).json({ error: 'Demande trop longue', code: 'invalid_request' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (!(await allowed(ip))) return res.status(429).json({ error: 'Trop de demandes, réessayez plus tard', code: 'rate_limited' });
  let messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input.filter(m => m && m.content).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content) }));
  // fusionne les tours consécutifs du même rôle
  messages = messages.reduce((a, m) => { const l = a[a.length - 1]; if (l && l.role === m.role) l.content += '\n\n' + m.content; else a.push({ ...m }); return a; }, []);
  if (messages[0]?.role !== 'user') messages.unshift({ role: 'user', content: '.' });
  const body = { model: MODELS[['quick', 'default', 'complex'].includes(tier) ? tier : 'default'], max_tokens: 4096, messages };
  if (web === true) body.tools = [{ type: WEB_TOOL, name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: 'FR', timezone: 'Europe/Paris' } }];
  let text = '', sources = [], truncated = false;
  try {
    for (let round = 0; round < 4; round++) {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: j?.error?.message || 'Erreur API', code: r.status === 429 ? 'rate_limited' : 'upstream_error' });
      for (const b of j.content || []) {
        if (b.type === 'text') { text += b.text; for (const c of b.citations || []) if (c.url) sources.push({ url: c.url, title: c.title || c.url }); }
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const s of b.content) if (s.url) sources.push({ url: s.url, title: s.title || s.url });
      }
      truncated = j.stop_reason === 'max_tokens';
      if (j.stop_reason !== 'pause_turn') break;
      body.messages = [...body.messages, { role: 'assistant', content: j.content }];
    }
  } catch (e) { return res.status(502).json({ error: String(e), code: 'upstream_error' }); }
  const seen = new Set(); sources = sources.filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 12);
  res.status(200).json({ text: text.trim(), truncated, sources });
}
