// Résumé de l'intrigue d'un film sur Wikipédia (français, sinon anglais), retrouvé par son numéro TMDB grâce à Wikidata.
// GET /api/wiki?tm=27205            → { ok, lang, title, url, paras: [...], ending: [...] }
// GET /api/wiki?tm=27205&check=1    → { ok, lang } seulement (pour savoir s'il faut afficher le bouton)
// Le texte vient de Wikipédia (licence CC BY-SA 4.0) : il est renvoyé tel quel, nettoyé du balisage, avec son lien et sa licence.
// Aucune clé n'est nécessaire. Réponses mises en cache une semaine par Vercel.
export const config = { maxDuration: 20 };
const UA = { 'user-agent': 'Contrechamp/1.0 (https://contrechamp-t8x9.vercel.app; site de cinema independant)', accept: 'application/sparql-results+json, application/json' };
const PLOT = { fr: /^(synopsis|résumé|resume|intrigue|histoire|résumé détaillé|scénario|argument|récit)$/i, en: /^(plot|synopsis|plot summary|story|premise|summary)$/i };
const get = async (u, ms = 7000) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { headers: UA, signal: c.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
const strip = html => String(html || '')
  .replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<table[\s\S]*?<\/table>/g, '').replace(/<div class="(?:hatnote|bandeau|thumb|metadata)[\s\S]*?<\/div>/g, '')
  .replace(/<\/p>/g, '\n\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\[\d+\]|\[réf\. nécessaire\]|\[citation needed\]/g, '');
const mem = new Map();

async function findArticle(tm) {
  const s = await get(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4947=${tm}&srlimit=1&format=json`).catch(() => null);
  let q = s?.query?.search?.[0]?.title;
  if (!/^Q\d+$/.test(q || '')) { // second moyen : le service SPARQL de Wikidata
    const sp = await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(`SELECT ?i WHERE { ?i wdt:P4947 "${tm}" } LIMIT 1`)).catch(() => null);
    q = String(sp?.results?.bindings?.[0]?.i?.value || '').split('/').pop();
  }
  if (!/^Q\d+$/.test(q || '')) return null;
  const e = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=sitelinks&sitefilter=frwiki|enwiki&format=json`);
  const sl = e?.entities?.[q]?.sitelinks || {};
  return ['fr', 'en'].map(l => sl[l + 'wiki'] && { lang: l, title: sl[l + 'wiki'].title }).filter(Boolean);
}
async function plotOf(lang, title) {
  const base = `https://${lang}.wikipedia.org/w/api.php?format=json&formatversion=2&redirects=1&page=${encodeURIComponent(title)}`;
  const s = await get(base + '&action=parse&prop=sections');
  const sec = (s?.parse?.sections || []).find(x => x.level === '2' && PLOT[lang].test(String(x.line).replace(/<[^>]+>/g, '').trim()));
  if (!sec) return null;
  const t = await get(base + `&action=parse&prop=text&section=${sec.index}&disabletoc=1&disableeditsection=1`);
  const paras = strip(t?.parse?.text).split(/\n{2,}/).map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length > 60 && !/^(Synopsis|Résumé|Plot)$/i.test(x));
  if (!paras.length || paras.join(' ').length < 400) return null; // trop court pour contenir la fin
  return { lang, title: s.parse.title || title, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(s.parse.title || title).replace(/ /g, '_'))}`, section: String(sec.line).replace(/<[^>]+>/g, ''), paras };
}

export default async function handler(req, res) {
  const tm = parseInt(req.query?.tm, 10); const check = !!req.query?.check;
  if (!tm || tm < 1 || tm > 1e8) return res.status(400).json({ ok: false, error: 'tm manquant' });
  try {
    let r = mem.get(tm);
    if (r === undefined) {
      r = null; const arts = await findArticle(tm);
      for (const a of arts || []) { r = await plotOf(a.lang, a.title).catch(() => null); if (r) break; }
      mem.set(tm, r); if (mem.size > 500) mem.delete(mem.keys().next().value);
    }
    res.setHeader('Cache-Control', 's-maxage=604800, stale-while-revalidate=2592000');
    if (!r) return res.json({ ok: false });
    if (check) return res.json({ ok: true, lang: r.lang });
    // la fin : les deux derniers paragraphes (ou le dernier tiers si le résumé est long)
    const n = r.paras.length; const k = n >= 7 ? Math.ceil(n / 3) : Math.min(2, n);
    res.json({ ok: true, lang: r.lang, title: r.title, url: r.url, section: r.section, paras: r.paras.slice(0, n - k), ending: r.paras.slice(n - k), licence: 'CC BY-SA 4.0' });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=600');
    res.status(502).json({ ok: false, error: 'Wikipédia ne répond pas pour le moment.' });
  }
}
