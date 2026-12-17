// Moteur maison (sans IA) : choix des trois films, justifications FACTUELLES, « J'ai oublié le titre », programmes,
// angles morts, configuration de partie. Chaque phrase s'appuie sur une donnée de la fiche (genre, durée, année,
// réalisation, mots-clés TMDB, nombre de votes…) : rien n'est inventé, et l'interface indique que c'est le moteur maison.
import { norm, tget } from './_tmdb.js';
import { tokens, bm25 } from './_catalog.js';
import { MFR, KWFR, parseTurn } from './_nlu.js';

const GFR = { dr: 'drame', co: 'comédie', th: 'thriller', sf: 'science-fiction', ho: 'film d\'horreur', ro: 'romance', ac: 'film d\'action', av: 'film d\'aventure', an: 'film d\'animation', gu: 'film de guerre', we: 'western', cr: 'policier', no: 'film noir', mu: 'comédie musicale', fa: 'film fantastique', hi: 'film historique', do: 'documentaire', ex: 'film expérimental', bi: 'biopic', fm: 'film familial' };
const LANG = { ko: 'coréen', ja: 'japonais', zh: 'chinois', cn: 'cantonais', es: 'espagnol', it: 'italien', de: 'allemand', fa: 'persan', hi: 'hindi', ru: 'russe', sv: 'suédois', da: 'danois', pt: 'portugais', pl: 'polonais', tr: 'turc', ar: 'arabe', he: 'hébreu', no: 'norvégien', fi: 'finnois', el: 'grec', th: 'thaï', cs: 'tchèque', hu: 'hongrois', ro: 'roumain', nl: 'néerlandais' };
const CO = { FR: 'français', US: 'américain', GB: 'britannique', IT: 'italien', ES: 'espagnol', DE: 'allemand', JP: 'japonais', KR: 'coréen', CN: 'chinois', HK: 'hongkongais', TW: 'taïwanais', IN: 'indien', IR: 'iranien', DK: 'danois', SE: 'suédois', NO: 'norvégien', BE: 'belge', MX: 'mexicain', BR: 'brésilien', AR: 'argentin', CA: 'canadien', AU: 'australien', PL: 'polonais', RU: 'russe', SU: 'soviétique', TR: 'turc' };
const rtl = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : m + ' min';
const join = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const dims = r => r.e && String(r.e).length === 12 ? [...String(r.e)].map(Number) : null;
const auto = r => r.lvl !== 'D'; // ambiances estimées automatiquement (hors fiches éditorialisées)

/* ---------- justification d'un film : uniquement des faits de la fiche ---------- */
export function explain(x, I, refs, dd, role) {
  const r = x.r; const parts = []; const facts = [];
  const g = I.positiveGenres.filter(c => r.g.includes(c)); const g0 = g[0] || r.g[0];
  const moods = I.desiredEmotions.filter(m => r.m.includes(m)).slice(0, 2).map(m => MFR[m]);
  const FEM = new Set(['co', 'sf', 'ro', 'mu']); let lead = cap((FEM.has(g0) ? 'une ' : 'un ') + (g0 ? GFR[g0] : 'film'));
  if (moods.length) lead += ` au ton ${join(moods)}${auto(r) ? ' (ambiance estimée d\'après ses genres et mots-clés)' : ''}`;
  if (r.d[0]) lead += `, réalisé par ${r.d[0]}`;
  parts.push(lead);
  // lien avec une référence
  for (const R of refs || []) {
    if (R.row.tm === r.tm) continue; const t = R.row.fr || R.row.t;
    if (R.style && r.m.some(m => (R.row.m || []).includes(m))) { facts.push(`dans l'esprit de ${R.style} (ton ${join(r.m.filter(m => (R.row.m || []).includes(m)).slice(0, 2).map(m => MFR[m]))})`); break; }
    if (r.d.some(d => (R.row.d || []).includes(d))) { facts.push(`même cinéaste que ${t}`); break; }
    const sc = r.c.filter(c => (R.row.c || []).includes(c)); if (sc.length) { facts.push(`avec ${sc[0]}, comme dans ${t}`); break; }
    const kw = (dd?.kw || []).filter(k => (R.kw || []).includes(k)).slice(0, 2); if (kw.length) { facts.push(`partage avec ${t} les mots-clés TMDB « ${kw.join(' », « ')} »`); break; }
    const sm = r.m.filter(m => (R.row.m || []).includes(m)).slice(0, 2); if (sm.length) { facts.push(`ton ${join(sm.map(m => MFR[m]))}, comme ${t}`); break; }
  }
  // thèmes demandés présents dans les mots-clés TMDB du film
  const kwHit = (dd?.kw || []).filter(k => (I.keywordsEn || []).includes(k)).slice(0, 3);
  if (kwHit.length) facts.push(`le film aborde ${join(kwHit.map(k => KWFR.get(k) ? '« ' + KWFR.get(k) + ' »' : '« ' + k + ' »'))} (mots-clés TMDB)`);
  for (const p of (I.people || []).filter(p => !p.style)) if ([...r.d, ...r.c].some(n => norm(n) === norm(p.name))) facts.push((r.d.some(n => norm(n) === norm(p.name)) ? 'réalisé par ' : 'avec ') + p.name);
  if (I.maxRuntime && r.rt) facts.push(`${rtl(r.rt)}, dans votre temps`);
  if ((I.minYear || I.maxYear) && r.y) facts.push(`sorti en ${r.y}`);
  if (I.countries.length && r.co[0] && CO[r.co[0]]) facts.push(`cinéma ${CO[r.co[0]]}`);
  if (role === 'pepite') facts.push(`moins connu : ${r.vc.toLocaleString('fr-FR')} votes sur TMDB${r.v ? `, note moyenne ${String(r.v).replace('.', ',')}/10` : ''}`);
  if (role === 'evident' && r.vc > 3000 && r.v >= 7) facts.push(`très apprécié : ${String(r.v).replace('.', ',')}/10 sur ${r.vc.toLocaleString('fr-FR')} votes TMDB`);
  if (role === 'pari') facts.push('un pas de côté par rapport aux deux autres');
  const why = parts.join('') + '.' + (facts.length ? ' ' + cap(facts.slice(0, 3).join(' ; ')) + '.' : '');
  // un seul point de vigilance, le plus utile
  const d = dims(r); let caution = '';
  if (d && d[6] >= 3 && I.violenceTolerance !== 'elevee') caution = 'Violence marquée (estimation automatique).';
  else if (r.rt > 150) caution = `Long : ${rtl(r.rt)}.`;
  else if (d && d[6] === 2 && !I.violenceTolerance) caution = 'Quelques scènes violentes (estimation automatique).';
  else if (d && d[2] === 0 && I.pace !== 'lent') caution = 'Rythme lent.';
  else if (LANG[r.la] && !(I.languages || []).includes(r.la)) caution = `En version originale ${LANG[r.la]}, sous-titrée.`;
  return { why, caution };
}

/* ---------- trois rôles : l'évident, la pépite, le pari ---------- */
export function pickLocal(cand, I, refs, det) {
  if (!cand.length) return { picks: [], others: [] };
  if (I.intent === 'surprise') cand = cand.slice().sort(() => Math.random() - .5);
  const used = new Set(); const picks = [];
  const take = (role, fn) => { const x = cand.find((c, i) => !used.has(i) && fn(c.r, i)); if (!x) return; const i = cand.indexOf(x); used.add(i); picks.push({ ref: i + 1, role, ...explain(x, I, refs, det.get(x.r.tm), role) }); };
  const vcs = cand.slice(0, 30).map(x => x.r.vc).sort((a, b) => a - b); const low = vcs[Math.floor(vcs.length * .4)] || 0;
  take('evident', (r, i) => i < 4 && r.vc >= Math.max(300, low)); if (!picks.length) take('evident', () => true);
  take('pepite', (r, i) => i < 25 && r.vc <= Math.max(low, 2500) && (r.v >= 6.6 || !r.v));
  const e = cand[picks[0].ref - 1].r;
  take('pari', (r, i) => i < 30 && (r.g[0] !== e.g[0] || Math.abs(r.y - e.y) >= 15) && r.d[0] !== e.d[0]);
  for (const role of ['pepite', 'pari']) if (!picks.some(p => p.role === role)) take(role, () => true);
  const others = cand.map((x, i) => i + 1).filter(n => !used.has(n - 1)).slice(0, 9);
  return { picks, others };
}

/* ---------- départager quelques titres ---------- */
export function rankChoices(R, I) {
  const tired = I.attention === 'faible' || I.complexity === 'faible';
  const sc = R.map((x, i) => { const r = x.row; const d = dims(r); let s = 0; const why = [];
    if (I.maxRuntime && r.rt) { if (r.rt <= I.maxRuntime) { s += 2; why.push(`${rtl(r.rt)} : tient dans votre temps`); } else { s -= 2; why.push(`${rtl(r.rt)} : dépasse votre temps`); } }
    if (tired && d) { s -= d[5] * .8 + d[7] * .6; if (d[5] >= 2) why.push('exigeant (complexité estimée élevée)'); if (r.g.includes('co')) { s += 1; why.push('comédie, plus légère'); } }
    if (I.desiredEmotions.length) { const m = I.desiredEmotions.filter(k => (r.m || []).includes(k)); s += m.length; if (m.length) why.push('ton ' + join(m.map(k => MFR[k]))); }
    if (!why.length) why.push([r.g[0] && GFR[r.g[0]], r.rt && rtl(r.rt), r.y].filter(Boolean).join(', '));
    return { i, s: s + (r.v || 0) * .1, why }; }).sort((a, b) => b.s - a.s);
  return sc.map((x, k) => ({ ref: x.i + 1, role: ['evident', 'pepite', 'pari'][Math.min(2, k)], why: cap(x.why.join(' ; ')) + '.', caution: '' }));
}

/* ---------- J'ai oublié le titre : correspondances dans les synopsis, les mots-clés et la distribution ---------- */
export function forgotLocal(C, desc) {
  const I = parseTurn(C, desc, null, []).I;
  const q = [desc, ...I.keywordsEn].join(' ');
  const hits = bm25(C, q, { limit: 30 }); if (!hits.length) return { hypotheses: [], question: 'Je ne trouve rien dans la base avec ces souvenirs. Un acteur, une époque ou un pays m\'aideraient.' };
  const qt = new Set(tokens(q)); const { docs, post } = C.bm;
  const docIdx = new Map(docs.map((d, i) => [d.tm, i]));
  const people = (I.people || []).map(p => norm(p.name));
  const H = hits.map(([tm, s]) => { const r = C.byTm.get(tm); let sc = s; const m = [];
    const di = docIdx.get(tm); const words = [...qt].filter(t => { const p = post.get(t); if (!p) return false; for (let j = 0; j < p.length; j += 2) if (p[j] === di) return true; return false; });
    if (words.length) m.push('mots en commun avec sa fiche : ' + words.slice(0, 6).join(', '));
    const pp = [...r.d, ...r.c].filter(n => people.includes(norm(n))); if (pp.length) { sc *= 1.8; m.push('avec ' + pp.join(', ')); }
    if (I.minYear && r.y >= I.minYear && (!I.maxYear || r.y <= I.maxYear)) { sc *= 1.4; m.push('sorti en ' + r.y); } else if (I.minYear) sc *= .6;
    if (I.countries.length && r.co.some(c => I.countries.includes(c))) sc *= 1.3;
    return { r, sc, m }; }).sort((a, b) => b.sc - a.sc).slice(0, 5);
  const top = H[0].sc, sec = H[1]?.sc || 0;
  const hypotheses = H.map((h, i) => ({ row: h.r, confidence: i === 0 && top > sec * 1.5 ? 'probable' : h.sc > top * .6 ? 'possible' : 'peu probable', matches: h.m, uncertain: [] }));
  return { hypotheses, question: hypotheses[0].confidence === 'probable' ? '' : 'Pour départager : vous souvenez-vous de l\'époque, du pays ou d\'un acteur ?' };
}

/* ---------- programme progressif : du plus accessible au plus exigeant ---------- */
export function programLocal(C, retrieved, I) {
  const seenD = new Set(); const L = [];
  for (const x of retrieved) { const k = x.r.d[0] || x.r.tm; if (seenD.has(k)) continue; seenD.add(k); L.push(x.r); if (L.length >= 8) break; }
  const ease = r => { const d = dims(r) || Array(12).fill(1); return -Math.log10(r.vc + 1) + d[5] * .6 + d[7] * .4 + (r.y < 1960 ? .6 : 0); };
  L.sort((a, b) => ease(a) - ease(b));
  return L.map((r, i) => ({ row: r, why: i === 0 ? `Porte d'entrée : l'un des plus vus de la sélection (${r.vc.toLocaleString('fr-FR')} votes TMDB).` : i === L.length - 1 ? `Pour finir : le plus exigeant de la sélection${r.rt ? ` (${rtl(r.rt)}` + (r.y < 1970 ? `, ${r.y})` : ')') : ''}.` : `${cap(r.g[0] ? GFR[r.g[0]] : 'film')} de ${r.y}${r.d[0] ? ', ' + r.d[0] : ''} : une étape de plus vers des films moins connus.` }));
}

/* ---------- angles morts : comparaison de vos films vus avec la base ---------- */
export function cultureLocal(C, profile) {
  const seen = new Set((profile?.seen || []).map(Number)); const P = C.rows.filter(r => seen.has(r.tm));
  if (P.length < 8) return { intro: 'Il faut au moins 8 films vus (dans la base) pour repérer vos angles morts. Marquez des films comme vus ou importez votre profil Letterboxd.', items: [] };
  const base = C.rows.filter(r => r.vc >= 300); const share = (L, f) => { const m = new Map(); for (const r of L) for (const k of f(r)) m.set(k, (m.get(k) || 0) + 1 / L.length); return m; };
  const dims_ = [['dec', r => [Math.floor(r.y / 10) * 10], k => `les années ${String(k).slice(2)}${k < 1930 ? ' (cinéma muet)' : ''}`.replace('les années 00', 'les années 2000').replace('les années 10', 'les années 2010').replace('les années 20 ', 'les années 1920 ')],
    ['co', r => r.co.slice(0, 1), k => CO[k] ? `le cinéma ${CO[k]}` : null], ['g', r => r.g.slice(0, 1), k => GFR[k] ? `le ${GFR[k].replace(/^film d'|^film de |^film /, '')}`.replace('le documentaire', 'le documentaire') : null]];
  const gaps = [];
  for (const [key, f, label] of dims_) { const B = share(base, f), U = share(P, f); for (const [k, b] of B) { const u = U.get(k) || 0; if (b >= .03 && u < b / 3 && label(k)) gaps.push({ key, k, f, gap: b - u, label: label(k) }); } }
  gaps.sort((a, b) => b.gap - a.gap); const pick = gaps.filter((g, i) => gaps.findIndex(x => x.key === g.key) === i).slice(0, 3);
  const items = [];
  for (const g of pick) for (const r of base.filter(r => !seen.has(r.tm) && g.f(r).includes(g.k) && r.v >= 7).sort((a, b) => b.vc - a.vc).slice(0, 3)) items.push({ row: r, why: `Pour découvrir ${g.label} : l'un des plus vus et des mieux notés de la base (${String(r.v).replace('.', ',')}/10).` });
  return { intro: pick.length ? `D'après les ${P.length} films vus que je retrouve dans la base, vous connaissez peu ${join(pick.map(g => g.label))}. Voici des portes d'entrée accessibles.` : 'Votre culture est déjà très variée au regard de la base : pas d\'angle mort marqué.', items };
}

/* ---------- partie sur mesure ---------- */
export function gamemasterLocal(text, ids) {
  const s = norm(text); const n = +(s.match(/(\d{1,2}) (joueurs|personnes|amis|participants)/)?.[1] || 0);
  const min = +(s.match(/(\d{1,3}) ?(min|minutes)/)?.[1] || 0) || (s.match(/(\d) ?h/) ? +s.match(/(\d) ?h/)[1] * 60 : 0) || 20;
  const level = /debutant|facile|enfant|famille|novice/.test(s) ? 1 : /expert|cinephile|mordu|difficile|averti/.test(s) ? 4 : /moyen|intermediaire|amateur/.test(s) ? 2 : 0;
  const q = Math.max(6, Math.min(40, Math.round(min * 60 / 40)));
  const pool = ids.filter(id => id !== 'derniere'); const k = Math.min(pool.length, q >= 20 ? 5 : q >= 12 ? 4 : 3);
  const chosen = pool.slice().sort(() => Math.random() - .5).slice(0, k); const per = Math.max(2, Math.floor((q - (ids.includes('derniere') ? 2 : 0)) / Math.max(1, k)));
  const rounds = chosen.map(g => ({ g, n: per })); if (ids.includes('derniere')) rounds.push({ g: 'derniere', n: 2 });
  return { title: 'Partie sur mesure', level, timer: /chrono|rapide|vite/.test(s) || (n > 0 && n <= 2), rounds, why: `Environ ${rounds.reduce((a, r) => a + r.n, 0)} questions pour ${min} minutes${n ? `, ${n} joueurs` : ''}${level ? `, niveau ${['', 'débutant', 'amateur', 'connaisseur', 'averti'][level]}` : ', niveaux mélangés'}.` };
}

/* ---------- J'ai oublié le titre, au-delà de la base : mots-clés TMDB (films réels, recherche en direct) ---------- */
export async function forgotTMDB(desc, C) {
  if (!process.env.TMDB_API_KEY) return [];
  const I = parseTurn(C, desc, null, []).I; const kws = [...new Set(I.keywordsEn)].slice(0, 5); if (!kws.length) return [];
  const ids = (await Promise.all(kws.map(k => tget('search/keyword', { query: k }).then(j => { const h = (j?.results || []).find(x => x.name.toLowerCase() === k.toLowerCase()) || (j?.results || [])[0]; return h ? [h.id, k] : null; }).catch(() => null)))).filter(Boolean);
  if (!ids.length) return [];
  const lists = await Promise.all(ids.map(([id, k]) => tget('discover/movie', { with_keywords: String(id), sort_by: 'vote_count.desc', include_adult: 'false' }).then(j => (j?.results || []).slice(0, 20).map(m => [m, k])).catch(() => [])));
  const score = new Map();
  for (const L of lists) L.forEach(([m, k], i) => { const x = score.get(m.id) || { m, s: 0, k: [] }; x.s += 1 + (20 - i) / 40; x.k.push(KWFR.get(k) || k); score.set(m.id, x); });
  const tokensDesc = new Set(tokens(desc));
  return [...score.values()].map(x => { const ov = tokens((x.m.overview || '') + ' ' + (x.m.title || '')); const common = [...new Set(ov.filter(t => tokensDesc.has(t)))]; return { ...x, s: x.s + common.length * .6, common }; })
    .sort((a, b) => b.s - a.s).slice(0, 5).map(x => ({ tm: x.m.id, t: x.m.original_title || x.m.title, fr: x.m.title !== x.m.original_title ? x.m.title : '', y: parseInt(x.m.release_date) || 0, p: x.m.poster_path || '', vc: x.m.vote_count || 0, v: x.m.vote_average || 0, s: x.s, matches: [`mots-clés TMDB : ${[...new Set(x.k)].join(', ')}`, ...(x.common.length ? ['mots en commun avec son synopsis : ' + x.common.slice(0, 5).join(', ')] : [])] }));
}
