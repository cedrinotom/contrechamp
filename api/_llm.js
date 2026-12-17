// Fournisseurs d'IA GRATUITS, interrogés à tour de rôle (côté serveur uniquement, clés jamais envoyées au navigateur).
// Tous utilisent le format « chat completions » compatible OpenAI. Le premier fournisseur configuré et disponible répond ;
// si son quota gratuit du jour est épuisé (erreur 429), on passe automatiquement au modèle ou au fournisseur suivant.
// Si aucun ne répond, Contrechamp utilise son moteur maison (api/_nlu.js) : le site fonctionne toujours, sans aucun coût.
const env = k => (process.env[k] || '').trim();
const list = (v, d) => (v || d).split(',').map(s => s.trim()).filter(Boolean);
export const PROVIDERS = () => [
  { id: 'gemini', name: 'Gemini (Google)', key: env('GEMINI_API_KEY'), url: env('GEMINI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta/openai', models: list(env('GEMINI_MODELS'), 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash,gemini-3.6-flash') },
  { id: 'groq', name: 'Groq', key: env('GROQ_API_KEY'), url: env('GROQ_BASE_URL') || 'https://api.groq.com/openai/v1', models: list(env('GROQ_MODELS'), 'openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b') },
  { id: 'openrouter', name: 'OpenRouter (modèles gratuits)', key: env('OPENROUTER_API_KEY'), url: 'https://openrouter.ai/api/v1', models: list(env('OPENROUTER_MODELS'), 'openrouter/free') },
  // n'importe quel autre service compatible OpenAI (ex. un modèle installé chez vous avec Ollama, ou un autre fournisseur gratuit)
  { id: 'autre', name: env('LLM_NAME') || 'IA compatible OpenAI', key: env('LLM_API_KEY') || (env('LLM_BASE_URL') ? 'none' : ''), url: env('LLM_BASE_URL'), models: list(env('LLM_MODEL'), '') }
].filter(p => p.key && p.url && p.models.length);
export const llmAvailable = () => PROVIDERS().length > 0;

// modèles temporairement écartés (quota du jour atteint, modèle retiré…) : mémoire de l'instance serveur
const COOL = new Map();
const cool = (k, ms) => COOL.set(k, Date.now() + ms);
const cooling = k => (COOL.get(k) || 0) > Date.now();

async function call(p, model, body, ms) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(p.url.replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key, ...(p.id === 'openrouter' ? { 'X-Title': 'Contrechamp' } : {}) }, body: JSON.stringify({ model, ...body }) });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { }
    if (!r.ok) throw Object.assign(new Error((j?.error?.message || txt || '').slice(0, 300)), { status: r.status });
    const c = j?.choices?.[0]?.message?.content; const out = Array.isArray(c) ? c.map(x => x.text || '').join('') : String(c || '');
    return { text: out.trim(), usage: j?.usage };
  } finally { clearTimeout(tm); }
}

// Essaie chaque fournisseur et chaque modèle ; renvoie { text, provider, model } ou lève 'no_ai'
async function run(build, { budgetMs = 40000 } = {}) {
  const t0 = Date.now(); const errs = [];
  for (const p of PROVIDERS()) {
    if (cooling(p.id)) continue;
    for (const model of p.models) {
      const k = p.id + ':' + model; if (cooling(k)) continue;
      const left = budgetMs - (Date.now() - t0); if (left < 3000) break;
      for (const variant of [0, 1]) {
        try {
          const r = await call(p, model, build(variant), Math.min(22000, left));
          console.log(JSON.stringify({ ai: 'ok', provider: p.id, model, ms: Date.now() - t0, in: r.usage?.prompt_tokens, out: r.usage?.completion_tokens }));
          if (!r.text) throw Object.assign(new Error('réponse vide'), { status: 0 });
          return { ...r, provider: p.name, providerId: p.id, model };
        } catch (e) {
          const s = e.status || 0; errs.push(`${k} ${s}`);
          if (s === 400 && variant === 0 && /response_format|json|reasoning|unsupported|not supported|invalid/i.test(e.message)) continue; // on réessaie sans les options avancées
          if (s === 429) cool(k, 15 * 60e3);            // quota gratuit atteint : on laisse ce modèle de côté 15 min
          else if (s === 401 || s === 403) { cool(p.id, 3600e3); break; } // clé refusée
          else if (s === 404 || s === 400) cool(k, 6 * 3600e3);          // modèle inconnu ou retiré
          else if (s >= 500 || s === 0) cool(k, 60e3);
          break;
        }
      }
      if (cooling(p.id)) break;
    }
  }
  console.log(JSON.stringify({ ai: 'none', tried: errs.length, ms: Date.now() - t0 }));
  throw Object.assign(new Error('no_ai'), { code: 'no_ai', tried: errs });
}

const parseJSON = t => { const s = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim(); try { return JSON.parse(s); } catch { } const m = s.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); throw new Error('json'); };

export async function chatJSON({ system, messages, schema, max = 1600 }) {
  const sys = system + '\n\nRéponds UNIQUEMENT par un objet JSON valide (aucun texte autour), conforme à ce schéma JSON :\n' + JSON.stringify(schema);
  const r = await run(v => ({ messages: [{ role: 'system', content: sys }, ...messages], max_tokens: max, temperature: 0.3, ...(v === 0 ? { response_format: { type: 'json_object' }, reasoning_effort: 'low' } : {}) }));
  try { return { data: parseJSON(r.text), provider: r.provider, model: r.model }; }
  catch { throw Object.assign(new Error('invalid_json'), { code: 'no_ai' }); }
}
export async function chatText({ system, messages, max = 1200 }) {
  const r = await run(v => ({ messages: [{ role: 'system', content: system }, ...messages], max_tokens: max, temperature: 0.6, ...(v === 0 ? { reasoning_effort: 'low' } : {}) }));
  return { text: r.text, provider: r.provider, model: r.model };
}
export const providerNames = () => PROVIDERS().map(p => p.name);
