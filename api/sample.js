// Textes libres pour l'application (questions de quiz inventées, etc.) via les IA GRATUITES configurées (voir api/_llm.js).
// Sans IA configurée : 501 { code: 'not_granted' } ; l'application masque alors ces options.
import { chatText, llmAvailable } from './_llm.js';
import { allowed } from './_limit.js';
export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  if (!llmAvailable()) return res.status(501).json({ error: 'Aucune IA gratuite configurée', code: 'not_granted' });
  const { input } = req.body || {};
  if (!input || (typeof input !== 'string' && !Array.isArray(input))) return res.status(400).json({ error: 'input manquant', code: 'invalid_request' });
  if (JSON.stringify(input).length > 60000) return res.status(413).json({ error: 'Demande trop longue', code: 'invalid_request' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (!(await allowed(ip))) return res.status(429).json({ error: 'Trop de demandes, réessayez plus tard', code: 'rate_limited' });
  let messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input.filter(m => m && m.content).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(typeof m.content === 'string' ? m.content : JSON.stringify(m.content)).slice(0, 20000) }));
  try { const r = await chatText({ system: 'Tu es l\'assistant de Contrechamp, une plateforme de cinéma. Réponds en français, au vouvoiement, sans inventer de faits : si tu n\'es pas sûr, dis-le.', messages, max: 2500 }); return res.json({ text: r.text, truncated: false, sources: [], provider: r.provider }); }
  catch (e) { return res.status(429).json({ error: 'Les quotas gratuits des IA configurées sont épuisés pour le moment.', code: 'rate_limited' }); }
}
