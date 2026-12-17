// Cœur de l'intelligence de Contrechamp (côté serveur uniquement).
// Rôles : une IA GRATUITE (si configurée) ou le moteur maison comprend la demande ; la base fournit les faits ; l'algorithme applique les contraintes et classe.
// Aucune IA ne peut introduire un film qui n'existe pas : chaque titre est vérifié dans la base ou chez TMDB avant affichage.
import { norm, searchMovie, IMG, fetchMovie, buildMovie } from './_tmdb.js';
import { catalog, bm25, origin } from './_catalog.js';
import { chatJSON, chatText, llmAvailable } from './_llm.js';
export { llmAvailable };

/* appel structuré : renvoie l'objet JSON produit par l'IA, et mémorise le fournisseur utilisé */
export async function askJSON({ system, messages, schema, max = 1600, meta }) { const r = await chatJSON({ system, messages, schema, max }); if (meta) meta.provider = r.provider; return r.data; }
export async function askText({ system, messages, max = 1200, meta }) { const r = await chatText({ system, messages, max }); if (meta) meta.provider = r.provider; return r.text; }

/* ---------- schéma des intentions (toutes les clés obligatoires : valeurs vides plutôt que null) ---------- */
export const GENRE_CODES = ['dr', 'co', 'th', 'sf', 'ho', 'ro', 'ac', 'av', 'an', 'gu', 'we', 'cr', 'no', 'mu', 'fa', 'hi', 'do', 'ex', 'bi', 'fm'];
export const MOOD_CODES = ['mel', 'rom', 'inv', 'opp', 'elg', 'tro', 'dro', 'rec', 'epi', 'ang', 'poe', 'con', 'sol', 'noi', 'fou', 'ten', 'emo', 'ins', 'nos', 'cer', 'eff', 'sat', 'mys', 'hum', 'tdr', 'ave', 'sen'];
const S_ = { type: 'string' }, A_ = { type: 'array', items: { type: 'string' } }, I_ = { type: 'integer' };
const en = (v) => ({ type: 'string', enum: v });
export const INTENT_SCHEMA = { type: 'object', additionalProperties: false, properties: {
  intent: en(['recommend', 'choose_between', 'refine', 'question', 'clarify', 'surprise']),
  understood: S_, kinds: { type: 'array', items: en(['film', 'serie', 'documentaire']) },
  positiveGenres: { type: 'array', items: en(GENRE_CODES) }, negativeGenres: { type: 'array', items: en(GENRE_CODES) },
  positiveThemes: A_, negativeThemes: A_, requiredElements: A_, excludedElements: A_,
  desiredEmotions: { type: 'array', items: en(MOOD_CODES) }, undesiredEmotions: { type: 'array', items: en(MOOD_CODES) },
  visualStyle: A_, referenceMovies: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: S_, year: I_, aspect: S_ }, required: ['title', 'year', 'aspect'] } },
  preferredAspects: A_, excludedAspects: A_,
  pace: en(['', 'lent', 'modere', 'rapide']), complexity: en(['', 'faible', 'moderee', 'elevee']), violenceTolerance: en(['', 'aucune', 'faible', 'moderee', 'elevee']),
  minRuntime: I_, maxRuntime: I_, minYear: I_, maxYear: I_, providers: A_, countries: A_, excludedCountries: A_, languages: A_, people: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { name: S_, role: en(['realisation', 'interpretation']), style: { type: 'boolean' } }, required: ['name', 'role', 'style'] } }, excludedPeople: A_, excludeWatched: { type: 'boolean' },
  viewingContext: en(['', 'seul', 'couple', 'amis', 'famille']), familiarity: en(['', 'connu', 'meconnu']), attention: en(['', 'faible', 'normale', 'forte']),
  searchQueryFr: S_, keywordsEn: A_, excludedKeywordsEn: A_,
  choices: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: S_, year: I_ }, required: ['title', 'year'] } },
  replaceIndices: { type: 'array', items: I_ }, seenIndices: { type: 'array', items: I_ }, likeIndex: I_,
  needsClarification: { type: 'boolean' }, clarificationQuestion: S_
}, required: [] };
INTENT_SCHEMA.required = Object.keys(INTENT_SCHEMA.properties);

/* ---------- validation stricte de la sortie du modèle ---------- */
const arr = (v, max = 12, len = 80) => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, len)).slice(0, max);
const pick = (v, list, d = '') => { const x = String(v ?? '').toLowerCase().trim(); return list.includes(x) ? x : d; };
const int = (v, lo, hi) => { const n = Math.round(+v); return Number.isFinite(n) && n >= lo && n <= hi ? n : 0; };
export function validateIntent(x) {
  if (!x || typeof x !== 'object') throw new Error('invalid_intent');
  const codes = (v, L) => [...new Set(arr(v, 20, 8).map(s => s.toLowerCase()).filter(s => L.includes(s)))];
  const I = {
    intent: pick(x.intent, ['recommend', 'choose_between', 'refine', 'question', 'clarify', 'surprise'], 'recommend'), understood: String(x.understood || '').slice(0, 300),
    kinds: codes(x.kinds, ['film', 'serie', 'documentaire']), positiveGenres: codes(x.positiveGenres, GENRE_CODES), negativeGenres: codes(x.negativeGenres, GENRE_CODES),
    positiveThemes: arr(x.positiveThemes), negativeThemes: arr(x.negativeThemes), requiredElements: arr(x.requiredElements), excludedElements: arr(x.excludedElements),
    desiredEmotions: codes(x.desiredEmotions, MOOD_CODES), undesiredEmotions: codes(x.undesiredEmotions, MOOD_CODES), visualStyle: arr(x.visualStyle),
    referenceMovies: (Array.isArray(x.referenceMovies) ? x.referenceMovies : []).filter(r => r && r.title).slice(0, 4).map(r => ({ title: String(r.title).slice(0, 120), year: int(r.year, 1880, 2035), aspect: String(r.aspect || '').slice(0, 160), ...(+r.tm ? { tm: +r.tm } : {}) })),
    preferredAspects: arr(x.preferredAspects), excludedAspects: arr(x.excludedAspects),
    pace: pick(x.pace, ['', 'lent', 'modere', 'rapide']), complexity: pick(x.complexity, ['', 'faible', 'moderee', 'elevee']), violenceTolerance: pick(x.violenceTolerance, ['', 'aucune', 'faible', 'moderee', 'elevee']),
    minRuntime: int(x.minRuntime, 1, 600), maxRuntime: int(x.maxRuntime, 1, 600), minYear: int(x.minYear, 1800, 2035), maxYear: int(x.maxYear, 1800, 2035),
    providers: arr(x.providers, 8, 40), countries: arr(x.countries, 12, 3).map(s => s.toUpperCase()).filter(s => /^[A-Z]{2}$/.test(s)), languages: arr(x.languages, 8, 3).map(s => s.toLowerCase()).filter(s => /^[a-z]{2}$/.test(s)), excludedCountries: arr(x.excludedCountries, 12, 3).map(s => s.toUpperCase()).filter(s => /^[A-Z]{2}$/.test(s)),
    people: (Array.isArray(x.people) ? x.people : []).filter(p => p && p.name).slice(0, 4).map(p => ({ name: String(p.name).slice(0, 80), role: p.role === 'interpretation' ? 'interpretation' : 'realisation', style: !!p.style })), excludedPeople: arr(x.excludedPeople, 6, 80),
    excludeWatched: x.excludeWatched !== false, viewingContext: pick(x.viewingContext, ['', 'seul', 'couple', 'amis', 'famille']), familiarity: pick(x.familiarity, ['', 'connu', 'meconnu']), attention: pick(x.attention, ['', 'faible', 'normale', 'forte']),
    searchQueryFr: String(x.searchQueryFr || '').slice(0, 300), keywordsEn: arr(x.keywordsEn, 16, 40), excludedKeywordsEn: arr(x.excludedKeywordsEn, 16, 40),
    choices: (Array.isArray(x.choices) ? x.choices : []).filter(r => r && r.title).slice(0, 6).map(r => ({ title: String(r.title).slice(0, 120), year: int(r.year, 1880, 2035) })),
    replaceIndices: (Array.isArray(x.replaceIndices) ? x.replaceIndices : []).map(n => int(n, 1, 30)).filter(Boolean), seenIndices: (Array.isArray(x.seenIndices) ? x.seenIndices : []).map(n => int(n, 1, 30)).filter(Boolean), likeIndex: int(x.likeIndex, 1, 30),
    needsClarification: !!x.needsClarification, clarificationQuestion: String(x.clarificationQuestion || '').slice(0, 240)
  };
  if (I.minYear && I.maxYear && I.minYear > I.maxYear) [I.minYear, I.maxYear] = [I.maxYear, I.minYear];
  if (I.minRuntime && I.maxRuntime && I.minRuntime > I.maxRuntime) I.minRuntime = 0;
  if (I.needsClarification && !I.clarificationQuestion) I.needsClarification = false;
  return I;
}

export const SYSTEM_INTENT = `Tu es le moteur de compréhension de Contrechamp, une plateforme de cinéma en français.
Ta seule tâche : convertir la conversation en critères structurés pour une recherche dans une base de films réels. Tu ne recommandes aucun film toi-même.
Règles :
- Comprends le langage oral, les fautes, l'argot, les mots anglais, les titres approximatifs (« interstelar » = Interstellar) et les références indirectes.
- Tu reçois les critères actifs et la liste numérotée des films déjà montrés. Pour un message de suite (« plus récent », « moins violent », « oublie Netflix », « remplace le premier »), renvoie les critères COMPLETS mis à jour en ne modifiant que ce qui est demandé. « Quelque chose comme le deuxième » → likeIndex = 2. « J'ai déjà vu les trois » → seenIndices. « Remplace uniquement le premier » → replaceIndices = [1].
- Sépare préférences positives et exclusions. Une exclusion (« pas un film d'horreur », « pas d'animal qui meurt ») va dans negativeGenres, negativeThemes, excludedElements et excludedKeywordsEn ; jamais dans les éléments positifs.
- Traduis les expressions naturelles en critères exploitables. Exemples (liste non fermée) : « ambiance de riches un peu malsaine » → thèmes luxe, privilège, satire sociale, décadence, secrets, tension psychologique ; « un truc qui retourne le cerveau » → perception, narration non linéaire, ambiguïté, mystère, émotions cer et mys ; « qui ne prend pas la tête » → complexity faible ; « pas un truc qui explose pendant deux heures » → narration et personnages prioritaires, action possible ; « ambiance de fin d'été » → lumière solaire, chaleur, nostalgie, mélancolie ; « devant lequel je peux manger et discuter » → attention faible.
- Une référence (« comme Gone Girl ») va dans referenceMovies, avec l'aspect retenu s'il est précisé (« uniquement pour la relation avec sa fille » → aspect « relation père-fille », et n'exige pas le même genre).
- « J'hésite entre A, B, C » → intent choose_between et choices. « Surprends-moi » sans autre précision → intent surprise.
- searchQueryFr : une phrase de mots-clés français décrivant le contenu recherché (thèmes, situations, lieux). keywordsEn : des mots-clés anglais au vocabulaire de TMDB (ex. « heist », « father daughter relationship », « dream », « psychological thriller »). excludedKeywordsEn : idem pour ce qu'il faut éviter (ex. « terminal illness », « death of pet »).
- Émotions : codes mel mélancolique, rom romantique, inv inventif, opp oppressant, elg élégant, tro troublant, dro drôle, rec réconfortant, epi épique, ang angoissant, poe poétique, con contemplatif, sol solaire, noi sombre, fou déjanté, ten tendu, emo bouleversant, ins inspirant, nos nostalgique, cer cérébral, eff effrayant, sat satirique, mys mystérieux, hum humaniste, tdr tendre, ave aventureux, sen sensuel.
- Genres : dr drame, co comédie, th thriller, sf science-fiction, ho horreur, ro romance, ac action, av aventure, an animation, gu guerre, we western, cr policier, no film noir, mu musical, fa fantastique, hi historique, do documentaire, ex expérimental, bi biopic, fm famille.
- Durées en minutes (« moins de deux heures » → maxRuntime 120 ; « j'ai 1h30 » → maxRuntime 95). Années sur 4 chiffres. Pays en codes ISO à deux lettres (excludedCountries pour « pas américain »), langues en codes ISO 639-1. Personnes : people (« avec Di Caprio » → interpretation ; « de Kubrick » → realisation ; « dans l'esprit de Wes Anderson » → style true) et excludedPeople. Plateformes : noms tels qu'en France (Netflix, Canal+, Prime Video, Disney+, Max, Apple TV+, Arte, France.tv, MUBI, OCS…).
- excludeWatched vaut true sauf si la personne veut revoir un film.
- Si une information essentielle manque vraiment, needsClarification = true avec UNE question courte. Sinon false : ne pose pas de question inutile.
- understood : une phrase en français, vouvoiement, qui résume ce que tu as compris.
- Valeurs vides quand rien n'est dit : "" pour les textes, 0 pour les nombres, [] pour les listes.`;

/* ---------- résolution des références (base d'abord, puis TMDB) ---------- */
export async function resolveTitle(C, title, year) {
  const n = norm(title); let best = null;
  for (const r of C.rows) { const k = [r.t, r.fr, r.o].map(norm); if (!k.includes(n)) continue; const sc = (year ? -Math.abs(r.y - year) : 0) + Math.log10(r.vc + 1); if (!best || sc > best.sc) best = { r, sc }; }
  if (best && (!year || Math.abs(best.r.y - year) <= 2)) return { row: best.r, inBase: true };
  if (!process.env.TMDB_API_KEY) return null;
  const h = await searchMovie(title, year || 0).catch(() => null); if (!h) return null;
  const y = parseInt(h.release_date) || 0; if (year && Math.abs(y - year) > 2) return null;
  const inBase = C.byTm.get(h.id); if (inBase) return { row: inBase, inBase: true };
  return { row: { tm: h.id, id: '', t: h.original_title || h.title, fr: h.title, y, g: [], co: [], d: [], c: [], m: [], e: '', p: h.poster_path || '', vc: h.vote_count || 0, v: h.vote_average || 0 }, inBase: false };
}

/* ---------- recherche et classement (contraintes impératives d'abord) ---------- */
const VIOL = { aucune: 0, faible: 1, moderee: 2, elevee: 3 };
const dims = r => r.e && r.e.length === 12 ? [...r.e].map(Number) : null;
export async function retrieve(C, I, ctx, provMap) {
  const seen = new Set(ctx.seen || []); const excl = new Set(ctx.exclude || []);
  const kinds = I.kinds.length ? I.kinds : ['film', 'documentaire'];
  const relaxed = [];
  const hard = [
    ['type', r => kinds.includes(r.k === 's' ? 'serie' : r.k === 'd' ? 'documentaire' : 'film')],
    ['déjà vus', r => !(I.excludeWatched && seen.has(r.tm))],
    ['films déjà vus uniquement', r => !I.rewatch || seen.has(r.tm)],
    ['exclusions de genre', r => !I.negativeGenres.some(g => r.g.includes(g))],
    ['émotions à éviter', r => !I.undesiredEmotions.some(m => r.m.includes(m))],
    ['durée maximale', r => !I.maxRuntime || (r.rt > 0 && r.rt <= I.maxRuntime)],
    ['durée minimale', r => !I.minRuntime || r.rt >= I.minRuntime],
    ['années', r => (!I.minYear || r.y >= I.minYear) && (!I.maxYear || r.y <= I.maxYear)],
    ['pays', r => !I.countries.length || r.co.some(c => I.countries.includes(c))],
    ['pays exclus', r => !(I.excludedCountries || []).length || !r.co.some(c => I.excludedCountries.includes(c))],
    ['personnes exclues', r => !(I.excludedPeople || []).length || ![...r.d, ...r.c].some(n => I.excludedPeople.some(p => norm(p) === norm(n)))],
    ['personnes', r => { const P = (I.people || []).filter(p => !p.style); return !P.length || P.every(p => [...r.d, ...r.c].some(n => norm(n) === norm(p.name))); }],
    ['langue', r => !I.languages.length || I.languages.includes(r.la)],
    ['violence', r => { if (!I.violenceTolerance || I.violenceTolerance === 'elevee') return true; const d = dims(r); return d ? d[6] <= VIOL[I.violenceTolerance] && !(I.violenceTolerance === 'aucune' && r.g.includes('ho')) : false; }],
    ['plateformes', r => !I.providers.length || (provMap && String(provMap[r.tm] || '').split('|').some(p => I.providers.some(q => norm(p).includes(norm(q)) || norm(q).includes(norm(p)))))]
  ];
  // exclusions de thèmes : plein texte sur les synopsis et mots-clés
  const negQ = [...I.negativeThemes, ...I.excludedElements, ...I.excludedKeywordsEn].join(' ');
  const negHits = negQ.trim() ? new Map(bm25(C, negQ, { limit: 2500 })) : new Map();
  const negMax = Math.max(1, ...negHits.values());
  hard.push(['thèmes exclus', r => !negHits.has(r.tm) || negHits.get(r.tm) < negMax * .35]);
  let pool = C.rows.filter(r => !excl.has(r.tm) && hard.every(([, f]) => f(r)));
  // aucune œuvre : on identifie les contraintes responsables, sans les lever en silence
  if (!pool.length) {
    for (const [name] of hard) { const others = hard.filter(h => h[0] !== name); const n = C.rows.filter(r => !excl.has(r.tm) && others.every(([, f]) => f(r))).length; if (n) relaxed.push({ constraint: name, wouldGive: n }); }
    return { results: [], relaxed, poolSize: 0 };
  }
  // pertinence
  const posQ = [I.searchQueryFr, ...I.positiveThemes, ...I.requiredElements, ...I.visualStyle, ...I.preferredAspects, ...I.keywordsEn].join(' ');
  const allow = new Set(pool.map(r => r.tm));
  const txt = posQ.trim() ? new Map(bm25(C, posQ, { limit: 800, allow })) : new Map(); const tMax = Math.max(1, ...txt.values());
  const refs = [];
  for (const rm of I.referenceMovies) {
    const R = (rm.tm && C.byTm.get(rm.tm)) ? { row: C.byTm.get(rm.tm), inBase: true } : await resolveTitle(C, rm.title, rm.year).catch(() => null); if (!R) continue;
    if (!R.inBase && process.env.TMDB_API_KEY) { const d = await fetchMovie(R.row.tm).catch(() => null); if (d) { const B = buildMovie(d, {}); R.row = { ...B.row, m: B.row.m ? String(B.row.m).split(',') : [] }; R.kw = B.detail.kw || []; } }
    refs.push({ ...R, aspect: rm.aspect });
  }
  // « dans l'esprit de Wes Anderson » : ses films servent de références de style
  for (const p of (I.people || []).filter(p => p.style)) { const own = C.rows.filter(r => r.d.some(n => norm(n) === norm(p.name))).sort((a, b) => b.vc - a.vc).slice(0, 3); for (const r of own) refs.push({ row: r, inBase: true, aspect: '', style: p.name }); }
  const like = I.likeIndex && ctx.shown?.[I.likeIndex - 1] ? C.byTm.get(ctx.shown[I.likeIndex - 1].tm) : null; if (like) refs.push({ row: like, inBase: true, aspect: '' });
  // mots-clés TMDB des références présentes dans la base (pour retrouver des films proches par le contenu)
  const need = refs.filter(R => R.inBase && !R.kw && !R.aspect).map(R => R.row.tm);
  if (need.length && ctx.detailsFn) { const D = await ctx.detailsFn(need).catch(() => new Map()); for (const R of refs) if (D.get(R.row.tm)) R.kw = D.get(R.row.tm).kw || []; }
  const refText = new Map();
  for (const R of refs) { const q = R.aspect ? [R.aspect, ...(I.keywordsEn || [])].join(' ') : R.kw ? R.kw.slice(0, 12).join(' ') : (ctx.refText?.[R.row.tm] || ''); if (!q) continue; for (const [tm, s] of bm25(C, q, { limit: 400, allow })) if (tm !== R.row.tm) refText.set(tm, Math.max(refText.get(tm) || 0, s)); }
  const rMax = Math.max(1, ...refText.values());
  const prefs = ctx.prefs || {};
  const score = r => {
    const d = dims(r) || Array(12).fill(1); let s = 0; const why = []; let ev = 0;
    const t = (txt.get(r.tm) || 0) / tMax; s += t * 4; if (t > .45) why.push('correspond au contenu recherché'); if (t > .2) ev++;
    const em = I.desiredEmotions.filter(m => r.m.includes(m)).length; s += em * 1.6; if (em) { why.push('émotions recherchées'); ev++; }
    const gg = I.positiveGenres.filter(g => r.g.includes(g)).length; s += gg * 1.3; if (gg) ev++; if (I.positiveGenres.length && !gg) s -= 1.2;
    for (const R of refs) { if (R.row.tm === r.tm) continue; const shared = (R.aspect ? 0 : r.g.filter(g => R.row.g.includes(g)).length * .5) + r.m.filter(m => (R.row.m || []).includes(m)).length * .6 + (r.d.some(x => R.row.d.includes(x)) ? .8 : 0); s += shared; }
    const rt = (refText.get(r.tm) || 0) / rMax; s += rt * 3; if (rt > .4) { why.push('proche de la référence'); ev++; }
    if (I.pace === 'lent') s += (2 - d[2]) * .4; if (I.pace === 'rapide') s += (d[2] - 1) * .5;
    if (I.complexity === 'faible') s -= Math.max(0, d[5] - 1) * .8; if (I.complexity === 'elevee') s += d[5] * .5;
    if (I.attention === 'faible') s -= Math.max(0, d[7] - 1) * .8;
    if (I.familiarity === 'connu') s += Math.log10(r.vc + 1) * .5; if (I.familiarity === 'meconnu') s += (r.vc < 1500 ? 1.2 : -1.2);
    s += Math.log10(r.vc + 1) * .25 + (r.v >= 7 ? .3 : 0);
    if (prefs.moods) s += r.m.filter(m => prefs.moods.includes(m)).length * .35; if (prefs.genres) s += r.g.filter(g => prefs.genres.includes(g)).length * .25; if (prefs.avoid) s -= r.m.filter(m => prefs.avoid.includes(m)).length * .6;
    if (I.intent === 'surprise') s = (r.v >= 7 && r.vc >= 300 ? 2 : 0) + Math.random() * 3;
    return { r, s, why, ev };
  };
  let scored = pool.map(score).sort((a, b) => b.s - a.s).slice(0, 120);
  // diversification : pas deux fois le même cinéaste en tête, variété d'époques
  const out = []; const usedD = new Map();
  for (const x of scored) { const dk = x.r.d[0] || ''; const pen = (usedD.get(dk) || 0) * .9; out.push({ ...x, s2: x.s - pen }); usedD.set(dk, (usedD.get(dk) || 0) + 1); }
  out.sort((a, b) => b.s2 - a.s2);
  // aucun indice de pertinence : on ne renvoie pas une liste de films populaires par défaut
  const hasCriteria = refs.length || (I.people || []).length || I.positiveGenres.length || I.desiredEmotions.length || posQ.trim() || I.maxRuntime || I.minRuntime || I.minYear || I.maxYear || I.countries.length || I.languages.length || I.providers.length || I.negativeGenres.length || I.undesiredEmotions.length || (I.excludedCountries || []).length || (I.excludedPeople || []).length || I.violenceTolerance || I.viewingContext || I.familiarity || I.attention || I.complexity || I.pace || I.kinds.length || I.negativeThemes.length || I.excludedKeywordsEn.length || I.rewatch;
  const weak = I.intent !== 'surprise' && !hasCriteria;
  const refUnknown = I.referenceMovies.filter(rm => !refs.some(R => norm(R.row.t) === norm(rm.title) || norm(R.row.fr) === norm(rm.title))).map(rm => rm.title);
  return { results: out.slice(0, 40), relaxed, poolSize: pool.length, refs, weak: weak || (!!refUnknown.length && !refs.length && !hasOther(I)), refUnknown };
}

const hasOther = I => I.positiveGenres.length || I.desiredEmotions.length || I.keywordsEn.length || I.maxRuntime || I.minYear || I.maxYear || I.countries.length || I.negativeGenres.length || (I.people || []).length;
/* ---------- détails pour les candidats (synopsis) ---------- */
const SHARDS = new Map();
export async function details(req, tms) {
  const base = origin(req); const out = new Map();
  await Promise.all([...new Set(tms.map(tm => tm % 256))].map(async s => {
    const k = s.toString(16).padStart(2, '0');
    if (!SHARDS.has(k)) SHARDS.set(k, fetch(`${base}/data/cat/d/${k}.json`).then(r => r.ok ? r.json() : []).then(a => new Map(a.map(x => [x.tm, x]))).catch(() => new Map()));
    const m = await SHARDS.get(k); for (const tm of tms) if (m.has(tm)) out.set(tm, m.get(tm));
  }));
  return out;
}

export const PICK_SCHEMA = { type: 'object', additionalProperties: false, properties: {
  picks: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { ref: I_, role: en(['evident', 'pepite', 'pari']), why: S_, caution: S_ }, required: ['ref', 'role', 'why', 'caution'] } },
  others: { type: 'array', items: I_ }, summary: S_, unmet: S_ }, required: ['picks', 'others', 'summary', 'unmet'] };
export const SYSTEM_PICK = `Tu es le Concierge de Contrechamp. Tu reçois la demande d'une personne, les critères compris et une liste numérotée de films RÉELS issus de la base, avec leurs informations vérifiées.
Choisis trois films de CETTE liste uniquement, en les désignant par leur numéro (ref) :
- evident : le choix le plus sûr et le plus directement pertinent ;
- pepite : un film moins connu mais très juste ;
- pari : un choix plus inattendu qui reste fidèle à la demande.
Pour chacun : why = 1 à 2 phrases personnalisées, concrètes, sans spoiler, qui citent ce qui correspond à la demande (pas de formule creuse) ; caution = un point de vigilance honnête (rythme, violence, durée, ton…) ou "" s'il n'y en a pas.
others : jusqu'à 9 autres numéros pertinents, du plus au moins pertinent.
summary : une phrase en français (vouvoiement) qui reformule ce que vous avez cherché.
unmet : si une partie de la demande ne peut pas être garantie avec ces informations (ex. plateforme inconnue, élément narratif non vérifiable), dis-le en une phrase ; sinon "".
N'invente aucun fait qui n'est pas dans la liste. Si moins de trois films conviennent vraiment, n'en renvoie que ceux qui conviennent. N'utilise jamais de pourcentage.`;
