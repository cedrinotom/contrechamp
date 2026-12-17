// Point d'entrée unique de l'intelligence de Contrechamp : POST /api/ai
export const config = { maxDuration: 60 };
// Modes : concierge (recommandation conversationnelle), forgot (j'ai oublié le titre), critic (avant / après visionnage),
//         program (programmes progressifs), culture (angles morts), gamemaster (partie sur mesure).
// Fonctionne TOUJOURS, gratuitement :
//   - si une IA gratuite est configurée (GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY…), elle comprend la demande et rédige ;
//   - sinon, ou si les quotas gratuits du jour sont épuisés, le moteur maison prend le relais (source « moteur »).
// Le seul mode qui exige une IA est le Critique (texte libre) : sans IA, il répond 503 { code: 'no_ai' }.
import { askJSON, askText, llmAvailable, validateIntent, INTENT_SCHEMA, SYSTEM_INTENT, retrieve, details, PICK_SCHEMA, SYSTEM_PICK, resolveTitle } from './_ai.js';
import { parseConversation, mergeIntents, parseTurn } from './_nlu.js';
import { pickLocal, rankChoices, forgotLocal, forgotTMDB, programLocal, cultureLocal, gamemasterLocal } from './_local.js';
import { catalog, bm25, origin, extRows } from './_catalog.js';
import { allowed } from './_limit.js';

const GENRE_FR = { dr: 'drame', co: 'comédie', th: 'thriller', sf: 'science-fiction', ho: 'horreur', ro: 'romance', ac: 'action', av: 'aventure', an: 'animation', gu: 'guerre', we: 'western', cr: 'policier', no: 'film noir', mu: 'musical', fa: 'fantastique', hi: 'historique', do: 'documentaire', ex: 'expérimental', bi: 'biopic', fm: 'famille' };
const clip = (s, n) => String(s || '').slice(0, n);
const brief = r => ({ tm: r.tm, id: r.id, t: r.t, fr: r.fr, y: r.y, k: r.k, rt: r.rt, d: r.d, c: (r.c || []).slice(0, 3), g: r.g, co: r.co, p: r.p, b: r.b, v: r.v, vc: r.vc, m: r.m, e: r.e, lvl: r.lvl });
const AI_PICK = () => process.env.AI_CALLS_PER_TURN !== '1'; // 2 appels par tour par défaut (compréhension + choix rédigé)
let PROV = null;
async function provMap(req) { if (PROV) return PROV; PROV = await fetch(origin(req) + '/data/cat/prov.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); return PROV; }

/* Liens [[Titre|année]] : chaque titre est vérifié ; un titre introuvable perd son lien et n'est jamais présenté comme une fiche */
async function verifyLinks(C, text) {
  const links = {}; const re = /\[\[([^\]|]{1,120})(?:\|(\d{4}))?\]\]/g; const found = [...text.matchAll(re)].slice(0, 24);
  await Promise.all(found.map(async m => { const key = m[1] + '|' + (m[2] || ''); if (links[key] !== undefined) return; const R = await resolveTitle(C, m[1], +m[2] || 0).catch(() => null); links[key] = R ? { tm: R.row.tm, id: R.row.id || '', inBase: R.inBase, t: R.row.t, y: R.row.y, p: R.row.p || '' } : null; }));
  return links;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const b = req.body || {}; const mode = ['concierge', 'forgot', 'critic', 'program', 'culture', 'gamemaster'].includes(b.mode) ? b.mode : 'concierge';
  if (JSON.stringify(b).length > 80000) return res.status(413).json({ error: 'Demande trop longue' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (!(await allowed(ip))) return res.status(429).json({ code: 'rate_limited', error: 'Trop de demandes pour le moment. Réessayez dans un moment.' });
  const messages = (Array.isArray(b.messages) ? b.messages : []).slice(-10).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clip(m.content, 2000) })).filter(m => m.content);
  if (!messages.length || messages.at(-1).role !== 'user') return res.status(400).json({ error: 'Message manquant' });
  const t0 = Date.now(); const AI = llmAvailable(); const meta = {};
  const label = () => meta.provider ? { source: 'ia', provider: meta.provider } : { source: 'moteur', provider: 'Moteur Contrechamp (sans IA)' };
  try {
    const C = await catalog(req);
    if (C.empty && mode !== 'critic') return res.status(503).json({ code: 'no_catalog', error: 'La base de films n\'est pas encore importée sur ce site.' });

    /* ---------- Concierge ---------- */
    if (mode === 'concierge') {
      const shown = (Array.isArray(b.shown) ? b.shown : []).slice(0, 20).map((s, i) => ({ n: i + 1, tm: +s.tm || 0, t: clip(s.t, 120), y: +s.y || 0, rt: +s.rt || 0 }));
      const loc = parseConversation(C, messages, b.criteria, shown);
      let I = loc.I;
      if (AI) {
        const ctxMsg = `Critères actifs (JSON) : ${JSON.stringify(b.criteria || {}).slice(0, 4000)}\nFilms déjà montrés : ${shown.map(s => `${s.n}. ${s.t} (${s.y})`).join(' ; ') || 'aucun'}\nPréférences permanentes de la personne (à n'utiliser que si la demande ne dit pas le contraire) : ${clip(b.prefsText, 600) || 'aucune'}`;
        try { const raw = await askJSON({ system: SYSTEM_INTENT, meta, messages: [...messages.slice(0, -1), { role: 'user', content: ctxMsg + '\n\nNouveau message : ' + messages.at(-1).content }], schema: INTENT_SCHEMA, max: 1400 }); I = mergeIntents(validateIntent(raw), loc.I); if (!I.understood) I.understood = loc.I.understood; }
        catch (e) { I = loc.I; } // quotas épuisés ou IA indisponible : le moteur maison a déjà compris la demande
      }
      if (I.needsClarification) return res.json({ mode, criteria: I, clarify: I.clarificationQuestion, understood: I.understood, ...label() });
      const seen = (Array.isArray(b.seen) ? b.seen : []).slice(0, 6000).map(Number).filter(Boolean);
      const seenIdx = new Set(I.seenIndices.map(i => shown[i - 1]?.tm).filter(Boolean));
      const keep = shown.filter((s, i) => I.replaceIndices.length && !I.replaceIndices.includes(i + 1));
      const exclude = [...shown.filter((s, i) => I.replaceIndices.includes(i + 1)).map(s => s.tm), ...seenIdx, ...keep.map(s => s.tm)];
      // affinage (« plus récent », « frères »…) : de nouveaux films plutôt que les mêmes ; sauf « quelque chose comme le deuxième »
      if (I.intent === 'refine' && !I.replaceIndices.length && !I.likeIndex) exclude.push(...shown.map(s => s.tm));
      // choisir entre plusieurs titres : on compare seulement ceux-là
      if (I.intent === 'choose_between' && I.choices.length >= 2) {
        const R = (await Promise.all(I.choices.map(c => resolveTitle(C, c.title, c.year).catch(() => null)))).filter(Boolean);
        if (R.length < 2) return res.json({ mode, criteria: I, clarify: 'Je n\'ai pas pu identifier avec certitude au moins deux de ces titres. Pouvez-vous préciser leurs années ?', understood: I.understood, ...label() });
        const det = await details(req, R.filter(x => x.inBase).map(x => x.row.tm));
        let picks = null;
        if (AI && meta.provider) {
          const list = R.map((x, i) => `${i + 1}. ${x.row.t}${x.row.fr && x.row.fr !== x.row.t ? ' / ' + x.row.fr : ''} (${x.row.y}) · ${(x.row.d || []).join(', ')} · ${x.row.rt ? x.row.rt + ' min' : 'durée inconnue'} · ${(x.row.g || []).map(g => GENRE_FR[g]).join(', ')} · ${clip(det.get(x.row.tm)?.ov, 360)}`).join('\n');
          try { const P = await askJSON({ meta, system: SYSTEM_PICK.replace('Choisis trois films de CETTE liste', 'Classe les films de CETTE liste du plus adapté au moins adapté à l\'humeur et au temps disponible ; renvoie-les tous dans picks (rôles : evident pour le premier, puis pepite, puis pari)'), messages: [{ role: 'user', content: `Demande : ${messages.at(-1).content}\nCompris : ${I.understood}\nFilms :\n${list}` }], schema: PICK_SCHEMA, max: 1400 }); picks = (P.picks || []).filter(p => R[p.ref - 1]); } catch { picks = null; }
        }
        if (!picks?.length) { picks = rankChoices(R, I); delete meta.provider; }
        const out = picks.map(p => ({ ...p, why: clip(p.why, 400), caution: clip(p.caution, 240), film: brief(R[p.ref - 1].row), inBase: R[p.ref - 1].inBase, ov: det.get(R[p.ref - 1].row.tm)?.ov || '' }));
        return res.json({ mode, criteria: I, understood: I.understood, summary: '', picks: out, others: [], ...label(), ms: Date.now() - t0 });
      }
      const Rt = await retrieve(C, I, { seen, exclude, shown, prefs: b.prefs || {}, detailsFn: tms => details(req, tms) }, I.providers.length ? await provMap(req) : null);
      if (Rt.weak && Rt.refUnknown?.length) return res.json({ mode, criteria: I, understood: I.understood, clarify: `Je ne trouve pas « ${Rt.refUnknown.join(' », « ')} » dans la base${process.env.TMDB_API_KEY ? ' ni chez TMDB' : ''}. Pouvez-vous vérifier le titre, donner l'année, ou décrire ce que vous aimez dans ce film ?`, ...label(), ms: Date.now() - t0 });
      if (I.rewatch && !seen.length) return res.json({ mode, criteria: I, understood: I.understood, clarify: 'Je ne connais pas encore les films que vous avez vus : marquez-en comme « Déjà vu » ou importez votre profil Letterboxd, et je vous proposerai d\'en revoir.', ...label(), ms: Date.now() - t0 });
      if (Rt.weak) return res.json({ mode, criteria: I, understood: I.understood, clarify: 'Je n\'ai pas encore assez d\'indices pour vous proposer des films vraiment adaptés. Pouvez-vous préciser une ambiance, un genre, une durée ou un film que vous avez aimé ?', ...label(), ms: Date.now() - t0 });
      // peu de résultats dans les fiches détaillées pour des critères factuels (pays, époque, langue…) : on complète avec toute la base
      if (Rt.results.length < 6 && (I.countries.length || I.languages.length || I.minYear || I.maxYear || I.positiveGenres.length)) {
        const seenS = new Set(seen), ex = new Set([...exclude, ...Rt.results.map(x => x.r.tm)]);
        const E = (await extRows(req, { minY: I.minYear, maxY: I.maxYear }).catch(() => [])).filter(r => !ex.has(r.tm) && !(I.excludeWatched && seenS.has(r.tm)) && I.positiveGenres.every(g => r.g.includes(g)) && !I.negativeGenres.some(g => r.g.includes(g)) && (!I.minYear || r.y >= I.minYear) && (!I.maxYear || r.y <= I.maxYear) && (!I.countries.length || r.co.some(c => I.countries.includes(c))) && !(I.excludedCountries || []).some(c => r.co.includes(c)) && (!I.languages.length || I.languages.includes(r.la)) && (!I.maxRuntime || (r.rt > 0 && r.rt <= I.maxRuntime)) && (!I.minRuntime || r.rt >= I.minRuntime) && I.kinds.every(k => k !== 'serie'));
        E.sort((a, b) => (b.vc >= 30) - (a.vc >= 30) || b.v * Math.log10(b.vc + 10) - a.v * Math.log10(a.vc + 10));
        for (const r of E.slice(0, 20 - Rt.results.length)) Rt.results.push({ r: { ...r, id: '', d: [], c: [], m: [], e: '', k: 'f', lvl: 'A' }, s: 0, why: ['catalogue étendu'], ev: 1 });
      }
      if (!Rt.results.length) return res.json({ mode, criteria: I, understood: I.understood, picks: [], relaxed: Rt.relaxed, empty: true, ...label(), ms: Date.now() - t0 });
      const cand = Rt.results.slice(0, 28); const det = await details(req, cand.map(x => x.r.tm));
      let P = null;
      if (AI && meta.provider && AI_PICK()) {
        const list = cand.map((x, i) => { const r = x.r; const dd = det.get(r.tm); return `${i + 1}. ${r.t}${r.fr && r.fr !== r.t ? ' / ' + r.fr : ''} (${r.y}) · ${r.d.join(', ') || '?'} · ${r.rt ? r.rt + ' min' : 'durée inconnue'} · ${r.g.map(g => GENRE_FR[g]).join(', ')} · ${r.co.join(', ')} · ${r.vc} votes TMDB · ${clip(dd?.ov || dd?.oven, 300)}${dd?.kw?.length ? ' · mots-clés : ' + dd.kw.slice(0, 8).join(', ') : ''}`; }).join('\n');
        try { P = await askJSON({ meta, system: SYSTEM_PICK, messages: [{ role: 'user', content: `Demande : ${messages.slice(-3).map(m => (m.role === 'user' ? 'Personne : ' : 'Concierge : ') + m.content).join('\n')}\nCritères compris : ${I.understood}\nGoûts déclarés : ${clip(b.prefsText, 400) || 'non renseignés'}\nFilms candidats :\n${list}` }], schema: PICK_SCHEMA, max: 1800 }); } catch { P = null; }
      }
      const roles = new Set(); let picks = (P?.picks || []).filter(p => cand[p.ref - 1] && !roles.has(p.role) && roles.add(p.role)).slice(0, 3);
      let pickedBy = picks.length ? meta.provider : '';
      if (!picks.length) { const L = pickLocal(cand, I, Rt.refs, det); picks = L.picks; P = { others: L.others, summary: '', unmet: '' }; }
      const used = new Set(picks.map(p => p.ref));
      const others = [...(P?.others || []).filter(n => cand[n - 1] && !used.has(n)), ...cand.map((x, i) => i + 1).filter(n => !used.has(n))].filter((n, i, a) => a.indexOf(n) === i).slice(0, 9);
      const out = p => { const x = cand[p.ref - 1]; const dd = det.get(x.r.tm); return { role: p.role, why: clip(p.why, 420), caution: clip(p.caution, 240), film: brief(x.r), ov: dd?.ov || '', tr: dd?.tr || '', prov: dd?.prov || null, match: x.why }; };
      const unmet = P?.unmet || (I.providers.length ? '' : '') || ((I.excludedKeywordsEn || []).length ? 'Les thèmes à éviter sont écartés d\'après les synopsis et les mots-clés TMDB : une absence totale ne peut pas être garantie.' : '');
      return res.json({ mode, criteria: I, understood: I.understood, summary: P?.summary || '', unmet, picks: picks.map(out), others: others.map(n => brief(cand[n - 1].r)), source: meta.provider ? 'ia' : 'moteur', provider: meta.provider || 'Moteur Contrechamp (sans IA)', understoodBy: meta.provider && I !== loc.I ? meta.provider : 'Moteur Contrechamp', pickedBy: pickedBy || 'Moteur Contrechamp', poolSize: Rt.poolSize, ms: Date.now() - t0 });
    }

    /* ---------- J'ai oublié le titre ---------- */
    if (mode === 'forgot') {
      const desc = messages.filter(m => m.role === 'user').map(m => m.content).join('\n');
      const L = forgotLocal(C, desc); let H = L.hypotheses.map(h => ({ film: brief(h.row), inBase: true, confidence: h.confidence, matches: h.matches, uncertain: h.uncertain, s: h.s || 0 })); let question = L.question; let dropped = 0;
      // films réels trouvés chez TMDB par mots-clés (y compris hors base) : ils passent devant si plusieurs souvenirs concordent
      const T = await forgotTMDB(desc, C).catch(() => []);
      if (T.length) {
        const inB = tm => C.byTm.get(tm);
        const TH = T.map((x, i) => ({ film: inB(x.tm) ? brief(inB(x.tm)) : { tm: x.tm, id: '', t: x.t, fr: x.fr, y: x.y, p: x.p, v: x.v, vc: x.vc, d: [], c: [], g: [], co: [] }, inBase: !!inB(x.tm), confidence: i === 0 && x.s >= (T[1]?.s || 0) * 1.3 && x.s >= 2.5 ? 'probable' : 'possible', matches: x.matches, uncertain: [] }));
        const seenTm = new Set(TH.map(h => h.film.tm)); H = [...TH, ...H.filter(h => !seenTm.has(h.film.tm)).map(h => ({ ...h, confidence: h.confidence === 'probable' ? 'possible' : h.confidence }))].slice(0, 5);
        if (TH[0].confidence === 'probable') question = '';
      }
      if (AI) {
        const hits = bm25(C, desc, { limit: 18 }); const det = await details(req, hits.map(h => h[0]));
        const list = hits.map(([tm], i) => { const r = C.byTm.get(tm); const dd = det.get(tm); return `${i + 1}. ${r.t} (${r.y}) · ${r.d.join(', ')} · avec ${r.c.slice(0, 3).join(', ')} · ${clip(dd?.ov || dd?.oven, 260)}`; }).join('\n');
        const schema = { type: 'object', additionalProperties: false, properties: { hypotheses: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, year: { type: 'integer' }, confidence: { type: 'string', enum: ['probable', 'possible', 'peu probable'] }, matches: { type: 'array', items: { type: 'string' } }, uncertain: { type: 'array', items: { type: 'string' } } }, required: ['title', 'year', 'confidence', 'matches', 'uncertain'] } }, question: { type: 'string' } }, required: ['hypotheses', 'question'] };
        try {
          const P = await askJSON({ meta, system: `Tu aides à retrouver un film dont la personne a oublié le titre. Propose jusqu'à 5 hypothèses de films RÉELS, les plus probables d'abord : titre original exact et année. Tu peux t'appuyer sur la liste de la base fournie ou sur ta connaissance, mais n'invente jamais un film. Pour chaque hypothèse : matches = les souvenirs qui correspondent, uncertain = ce qui ne colle pas ou reste à vérifier. confidence honnête. question = une question courte et discriminante pour départager (ou "" si une hypothèse est évidente). Réponds en français, vouvoiement.`, messages: [...messages.slice(0, -1), { role: 'user', content: `Souvenirs : ${messages.at(-1).content}\n\nFilms de la base dont le synopsis ressemble :\n${list || 'aucun'}` }], schema, max: 1800 });
          const AIH = [];
          for (const h of (P.hypotheses || []).slice(0, 5)) { const R = await resolveTitle(C, String(h.title).slice(0, 120), +h.year || 0).catch(() => null); if (!R) { dropped++; continue; } AIH.push({ film: brief(R.row), inBase: R.inBase, confidence: ['probable', 'possible', 'peu probable'].includes(h.confidence) ? h.confidence : 'possible', matches: (h.matches || []).slice(0, 5).map(s => clip(s, 160)), uncertain: (h.uncertain || []).slice(0, 4).map(s => clip(s, 160)) }); }
          if (AIH.length) { H = AIH; question = clip(P.question, 240); }
        } catch { delete meta.provider; }
      }
      return res.json({ mode, hypotheses: H, dropped, question, ...label(), ms: Date.now() - t0 });
    }

    /* ---------- Critique (avant / après visionnage) : texte libre, nécessite une IA ---------- */
    if (mode === 'critic') {
      if (!AI) return res.status(503).json({ code: 'no_ai', error: 'Le Critique rédige des textes libres : il a besoin d\'une IA gratuite (Gemini, Groq ou OpenRouter), qui n\'est pas configurée sur ce site.' });
      const f = b.film || {}; const spoil = !!b.spoilers; const dd = f.tm ? (await details(req, [+f.tm])).get(+f.tm) : null;
      const facts = `Film : ${clip(f.t, 120)} (${+f.y || '?'}) · réalisation ${clip((f.d || []).join(', '), 120)} · ${dd ? 'distribution ' + dd.c.slice(0, 6).map(c => c[1]).join(', ') + ' · synopsis : ' + clip(dd.ov || dd.oven, 600) + ' · mots-clés : ' + dd.kw.slice(0, 10).join(', ') : ''}`;
      try {
        const text = await askText({ meta, max: 1300, system: `Tu es « Le Critique » de Contrechamp : un critique de cinéma cultivé, précis et franc, qui écrit en français, au vouvoiement, sans formules creuses. ${spoil ? 'La personne a vu le film et autorise explicitement les révélations : tu peux parler de la fin, des retournements, des symboles.' : 'MODE SANS SPOILER : ne révèle rien au-delà de la situation de départ, aucune fin, aucun retournement.'} Quand tu cites un film, écris-le [[Titre original|année]]. Si tu n'es pas sûr d'un fait, dis-le. N'invente ni anecdote ni citation. 3 paragraphes au plus.`, messages: [...messages.slice(0, -1), { role: 'user', content: facts + '\n\nQuestion : ' + messages.at(-1).content }] });
        return res.json({ mode, text, links: await verifyLinks(C, text), spoilers: spoil, ...label(), ms: Date.now() - t0 });
      } catch { return res.status(503).json({ code: 'no_ai', error: 'Les quotas gratuits des IA configurées sont épuisés pour aujourd\'hui. Le Critique sera de retour demain.' }); }
    }

    /* ---------- Programmateur et conseiller de culture ---------- */
    if (mode === 'program' || mode === 'culture') {
      if (AI) {
        const schema = { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, intro: { type: 'string' }, items: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, year: { type: 'integer' }, why: { type: 'string' } }, required: ['title', 'year', 'why'] } } }, required: ['title', 'intro', 'items'] };
        const sys = mode === 'program' ? 'Tu es le Programmateur de Contrechamp. Construis un programme progressif de 6 à 12 films RÉELS (titre original exact et année), dans un ordre qui facilite la découverte : des plus accessibles aux plus exigeants. why = pourquoi ce film à cette place, une phrase concrète. Vouvoiement, français. N\'invente aucun film.' : 'Tu es le Conseiller de culture cinéma de Contrechamp. À partir du profil fourni (époques, pays, genres vus), identifie 2 ou 3 angles morts et propose 6 à 10 films RÉELS accessibles pour les explorer progressivement (titre original exact et année). intro = les angles morts identifiés, en deux phrases. Vouvoiement. N\'invente aucun film.';
        try {
          const P = await askJSON({ meta, system: sys, messages: [{ role: 'user', content: messages.at(-1).content + (b.profileText ? '\n\nProfil : ' + clip(b.profileText, 1500) : '') }], schema, max: 2000 });
          const items = []; let dropped = 0;
          for (const it of (P.items || []).slice(0, 12)) { const R = await resolveTitle(C, clip(it.title, 120), +it.year || 0).catch(() => null); if (R) items.push({ film: brief(R.row), inBase: R.inBase, why: clip(it.why, 300) }); else dropped++; }
          if (items.length >= 3) return res.json({ mode, title: clip(P.title, 120), intro: clip(P.intro, 500), items, dropped, ...label(), ms: Date.now() - t0 });
        } catch { }
        delete meta.provider;
      }
      if (mode === 'culture') { const L = cultureLocal(C, b.profile); return res.json({ mode, title: 'Vos angles morts', intro: L.intro, items: L.items.map(x => ({ film: brief(x.row), inBase: true, why: x.why })), dropped: 0, ...label(), ms: Date.now() - t0 }); }
      const I = parseTurn(C, messages.at(-1).content, null, []).I; I.needsClarification = false;
      const Rt = await retrieve(C, { ...I, intent: 'recommend' }, { seen: [], exclude: [], shown: [], prefs: {}, detailsFn: tms => details(req, tms) }, null);
      const L = programLocal(C, Rt.results, I);
      return res.json({ mode, title: 'Programme : ' + clip(messages.at(-1).content, 60), intro: L.length ? 'Programme construit par le moteur Contrechamp à partir des films de la base, du plus accessible au plus exigeant.' : 'Aucun film de la base ne correspond à ce thème.', items: L.map(x => ({ film: brief(x.row), inBase: true, why: x.why })), dropped: 0, ...label(), ms: Date.now() - t0 });
    }

    /* ---------- Maître du jeu : configuration de partie validée contre la liste réelle des jeux ---------- */
    if (mode === 'gamemaster') {
      const ids = (Array.isArray(b.games) ? b.games : []).map(g => clip(g, 20)).slice(0, 30);
      if (AI) {
        const schema = { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, level: { type: 'integer' }, timer: { type: 'boolean' }, rounds: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { game: { type: 'string', enum: ids.length ? ids : ['culture'] }, n: { type: 'integer' } }, required: ['game', 'n'] } }, why: { type: 'string' } }, required: ['title', 'level', 'timer', 'rounds', 'why'] };
        try {
          const P = await askJSON({ meta, system: `Tu es le Maître du jeu de Contrechamp. Compose une partie de jeux de cinéma adaptée aux participants, à leurs niveaux, aux thèmes et au temps disponible. Jeux disponibles (identifiants) : ${clip(b.gamesText, 2000)}. level : 0 (tout le monde joue, groupes mélangés) ou 1 à 4. Compte environ 40 secondes par question. Termine si possible par « derniere ». why : une phrase. Français, vouvoiement.`, messages: [{ role: 'user', content: messages.at(-1).content }], schema, max: 900 });
          const rounds = (P.rounds || []).filter(r => ids.includes(r.game)).map(r => ({ g: r.game, n: Math.max(1, Math.min(10, +r.n || 3)) })).slice(0, 10);
          if (rounds.length) return res.json({ mode, title: clip(P.title, 80), level: Math.max(0, Math.min(4, +P.level || 0)), timer: !!P.timer, rounds, why: clip(P.why, 300), ...label() });
        } catch { }
        delete meta.provider;
      }
      const G = gamemasterLocal(messages.at(-1).content, ids);
      return res.json({ mode, ...G, ...label() });
    }
  } catch (e) {
    console.log(JSON.stringify({ ai: 'error', mode, msg: String(e.message).slice(0, 120), ms: Date.now() - t0 }));
    return res.status(502).json({ code: 'ai_error', error: 'Une erreur est survenue. Réessayez dans un moment.' });
  }
}
