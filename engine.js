/* Contrechamp — moteur : métadonnées éditoriales, recommandation hybride, Concierge, aperçus au survol, validation des réponses */

/* ---------- vocabulaire éditorial ---------- */
const DIMS = ['Tension', 'Émotion', 'Rythme', 'Humour', 'Romance', 'Complexité narrative', 'Violence', 'Concentration nécessaire', 'Mélancolie', 'Réconfort', 'Intensité visuelle', 'Intensité psychologique'];
const DK = ['ten', 'emo', 'ryt', 'hum', 'rom', 'cpx', 'vio', 'con', 'mel', 'rec', 'vis', 'psy'];
const MOODS = { mel: 'Mélancolique', rom: 'Romantique', inv: 'Inventif', opp: 'Oppressant', elg: 'Élégant', tro: 'Troublant', dro: 'Drôle', rec: 'Réconfortant', epi: 'Épique', ang: 'Angoissant', poe: 'Poétique', con: 'Contemplatif', sol: 'Solaire', noi: 'Sombre', fou: 'Déjanté', ten: 'Tendu', emo: 'Bouleversant', ins: 'Inspirant', nos: 'Nostalgique', cer: 'Cérébral', eff: 'Effrayant', sat: 'Satirique', mys: 'Mystérieux', hum: 'Humaniste', tdr: 'Tendre', ave: 'Aventureux', sen: 'Sensuel' };
const AES = { campagne: 'Campagne', costume: 'Films en costumes', desert: 'Déserts', espace: 'Espace', ete: 'Été', foret: 'Forêts', hk: 'Hong Kong', hotel: 'Hôtels', huis: 'Huis clos', italie: 'Italie', la: 'Los Angeles', londres: 'Londres', mer: 'Bord de mer', montagne: 'Montagne', nb: 'Noir et blanc', neige: 'Neige', neon: 'Néons', nuit: 'La nuit', ny: 'New York', paris: 'Paris', pastel: 'Pastels', pluie: 'Pluie', retro: 'Rétro', rouge: 'Rouge', route: 'La route', tokyo: 'Tokyo', ville: 'La ville', vif: 'Couleurs vives' };
const CTX = { s: 'Idéal seul', d: 'Idéal à deux', a: 'Idéal entre amis', x: 'Invite à la discussion' };
/* Émotions proposées dans « Explorer par émotion » et Découvrir */
const FEEL = [
  { k: 'rire', t: 'Rire', d: 'Comédies, satires et folies douces', m: ['dro', 'fou', 'sat'] },
  { k: 'pleurer', t: 'Être bouleversé', d: 'Les films qui serrent la gorge', m: ['emo', 'mel'] },
  { k: 'frissonner', t: 'Frissonner', d: 'Angoisse, tension, effroi', m: ['ang', 'eff', 'ten'] },
  { k: 'rever', t: 'Rêver', d: 'Poésie, merveilleux, ailleurs', m: ['poe', 'inv', 'ave'] },
  { k: 'aimer', t: 'Tomber amoureux', d: 'Romances et désirs', m: ['rom', 'tdr', 'sen'] },
  { k: 'reflechir', t: 'Réfléchir', d: 'Énigmes et films cérébraux', m: ['cer', 'mys'] },
  { k: 'reconfort', t: 'Être réconforté', d: 'Des films comme une couverture', m: ['rec', 'tdr', 'hum'] },
  { k: 'vibrer', t: 'Vibrer', d: 'Épopées et grands spectacles', m: ['epi', 'ave', 'ins'] },
  { k: 'contempler', t: 'Contempler', d: 'Le temps suspendu', m: ['con', 'poe', 'elg'] },
  { k: 'trouble', t: 'Être troublé', d: 'Malaises, vertiges, ambiguïtés', m: ['tro', 'opp', 'noi'] }
];

/* ---------- métadonnées (meta.csv) ---------- */
function loadMeta(txt) {
  const lines = txt.trim().split('\n'); lines.shift();
  const base = S.films.filter(f => f.src === 'base');
  for (const l of lines) {
    const [i, pop, rt, d, m, a, x] = l.split('|'); const f = base[+i]; if (!f) continue;
    f.m = { pop: +pop || 3, rt: +rt || 0, d: [...(d || '')].map(Number), mo: m ? m.split(',').filter(k => MOODS[k]) : [], ae: a ? a.split(',').filter(k => AES[k]) : [], cx: x || '' };
  }
}
const M = f => f.m || null;
const rtLabel = n => !n ? '' : n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + String(n % 60).padStart(2, '0') : '');
function durOf(f) { const L = LITE.get(f.id); return L?.duree || f.m?.rt || 0; }
function moodsOf(f, n = 3) { return (f.m?.mo || []).slice(0, n).map(k => MOODS[k]); }
/* Indications pratiques dérivées du profil émotionnel (estimations éditoriales) */
function practical(f) {
  const m = f.m; if (!m) return [];
  const d = m.d, out = [];
  out.push(d[2] >= 2 ? 'Démarrage immédiat' : 'Démarrage progressif');
  out.push(d[5] + d[7] >= 4 ? 'Film exigeant' : 'Film accessible');
  [...m.cx].forEach(c => CTX[c] && out.push(CTX[c]));
  const heavy = d[6] + d[11] + d[8], light = d[9] + d[3];
  out.push(heavy >= 6 ? 'Atmosphère éprouvante' : light >= 4 ? 'Atmosphère légère' : 'Atmosphère nuancée');
  return out;
}
/* À savoir avant de commencer : seulement à partir des dimensions éditoriales */
function beforeYouStart(f) {
  const d = f.m?.d; if (!d) return '';
  const L = [];
  if (d[6] >= 3) L.push('certaines séquences sont très violentes'); else if (d[6] === 2) L.push('quelques scènes sont violentes');
  if (d[11] >= 3) L.push('l\'expérience est psychologiquement éprouvante');
  if (d[7] >= 3 || d[5] >= 3) L.push('la construction demande de l\'attention');
  if (d[2] === 0) L.push('le rythme est lent et prend son temps');
  const rt = durOf(f); if (rt >= 170 && f.k !== 's') L.push('il dure ' + rtLabel(rt));
  return L.length ? L.join(', ').replace(/^./, c => c.toUpperCase()) + '.' : '';
}

/* ---------- contenus de jeu et éditoriaux (jeux.json) ---------- */
const ACC = new Map();
function refFilm(r) { if (!r) return null; const [t, y] = String(r).split('@'); return findFilm(t, +y) || null; }
function loadJeux(j) {
  S.jeux = j || {};
  for (const a of j.accroches || []) { const f = refFilm(a.f); if (f) ACC.set(f.id, a.t); }
}
function accroche(f) { return ACC.get(f.id) || S.fiches.get(f.id)?.accroche || ''; }

/* ---------- actions de l'utilisateur ---------- */
function toggleWL(id) { const st = S.state; if (st.wl[id]) delete st.wl[id]; else st.wl[id] = today(); saveState(); refreshBadges(id); return !!st.wl[id]; }
function toggleSeen(id) { const st = S.state; if (st.seen[id]) delete st.seen[id]; else st.seen[id] = today(); saveState(); refreshBadges(id); return !!st.seen[id]; }
function nope(id) { S.state.nope = S.state.nope || {}; S.state.nope[id] = today(); saveState(); $$(`[data-pv="${CSS.escape(id)}"]`).forEach(el => { el.style.transition = 'opacity .3s, transform .3s'; el.style.opacity = 0; el.style.transform = 'scale(.9)'; setTimeout(() => el.remove(), 320); }); }
const isNope = id => !!S.state.nope?.[id];
function refreshBadges(id) { $$(`[data-pv="${CSS.escape(id)}"]`).forEach(el => { const f = S.byId.get(id); if (!f) return; const tmp = document.createElement('div'); tmp.innerHTML = card(f); const nb = tmp.querySelector('.badge'); el.querySelector('.badge')?.remove(); if (nb) el.querySelector('.po').after(nb); }); }

/* ---------- similarité et goûts ---------- */
function simScore(a, b) {
  if (a === b) return -1; let s = 0;
  const ma = a.m, mb = b.m;
  if (ma && mb) {
    let dist = 0; for (let i = 0; i < 12; i++) dist += Math.abs(ma.d[i] - mb.d[i]); s += (1 - dist / 24) * 4;
    s += ma.mo.filter(k => mb.mo.includes(k)).length * 1.3 + ma.ae.filter(k => mb.ae.includes(k)).length * .5;
  }
  s += a.g.filter(g => b.g.includes(g)).length * .8;
  if (a.d.some(d => b.d.includes(d))) s += 1.6;
  if (a.c.some(c => b.c.includes(c))) s += .4;
  if (Math.abs(a.y - b.y) <= 10) s += .3;
  if (a.k === b.k) s += .3;
  return s;
}
function similar(f, n = 12, pool = S.films) { return pool.filter(x => x !== f && !isNope(x.id)).map(x => [x, simScore(f, x)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); }
function blend(a, b, n = 12) { return S.films.filter(x => x !== a && x !== b && !isNope(x.id)).map(x => [x, Math.min(simScore(a, x), simScore(b, x)) + (isSeen(x.id) ? -1 : 0)]).sort((p, q) => q[1] - p[1]).slice(0, n).map(x => x[0]); }
/* Vecteur de goûts : Letterboxd (notes réelles) + profil manuel + réactions sur le site */
let TASTE = null, TASTE_KEY = '';
function taste() {
  const key = (S.me?.n || 0) + ':' + JSON.stringify(S.state.manual || {}).length + ':' + Object.keys(S.state.nope || {}).length + ':' + Object.keys(S.state.seen || {}).length;
  if (TASTE && TASTE_KEY === key) return TASTE; TASTE_KEY = key;
  const W = { mo: {}, g: {}, d: {}, dim: Array(12).fill(0), n: 0 };
  const add = (f, w) => { if (!f) return; W.n++; f.g.forEach(g => W.g[g] = (W.g[g] || 0) + w); f.d.forEach(d => W.d[d] = (W.d[d] || 0) + w); if (f.m) { f.m.mo.forEach(k => W.mo[k] = (W.mo[k] || 0) + w); f.m.d.forEach((v, i) => W.dim[i] += (v - 1.2) * w * .3); } };
  if (S.me?.map) for (const [id, x] of S.me.map) add(S.byId.get(id), x.r ? (x.r - 2.75) * (x.l ? 1.3 : 1) : .25);
  const man = S.state.manual || {};
  (man.love || []).forEach(id => add(S.byId.get(id), 2.2));
  (man.hate || []).forEach(id => add(S.byId.get(id), -2));
  Object.entries(man.moods || {}).forEach(([k, v]) => { W.mo[k] = (W.mo[k] || 0) + v * 3; W.n++; });
  Object.entries(man.genres || {}).forEach(([k, v]) => { W.g[k] = (W.g[k] || 0) + v * 3; W.n++; });
  Object.keys(S.state.nope || {}).forEach(id => add(S.byId.get(id), -1.2));
  return TASTE = W;
}
function hasTaste() { return taste().n > 0; }
function persoScore(f) {
  const W = taste(); if (!W.n) return 0; let s = 0;
  f.g.forEach(g => s += (W.g[g] || 0) * .25 / Math.max(1, f.g.length));
  f.d.forEach(d => s += (W.d[d] || 0) * .6);
  if (f.m) { f.m.mo.forEach(k => s += (W.mo[k] || 0) * .35); f.m.d.forEach((v, i) => s += W.dim[i] * v * .05); }
  return s / Math.sqrt(W.n + 1);
}
/* Raisons réelles d'une recommandation (jamais inventées) */
function whyFor(f) {
  const out = []; const W = taste();
  if (S.me?.map) {
    const sameDir = [...S.me.map.entries()].map(([id, x]) => [S.byId.get(id), x]).filter(([g, x]) => g && g !== f && x.r >= 4 && g.d.some(d => f.d.includes(d)));
    if (sameDir.length) out.push(`Vous avez noté ${title(sameDir[0][0])} ${sameDir[0][1].r}★, du même cinéaste`);
  }
  const lv = (S.state.manual?.love || []).map(id => S.byId.get(id)).filter(Boolean).map(g => [g, simScore(g, f)]).sort((a, b) => b[1] - a[1])[0];
  if (lv && lv[1] > 4) out.push(`Proche de ${title(lv[0])}, que vous avez placé parmi vos films`);
  const mo = (f.m?.mo || []).filter(k => (W.mo[k] || 0) > 1).map(k => MOODS[k].toLowerCase());
  if (mo.length) out.push(`Une ambiance ${mo.slice(0, 2).join(' et ')} qui revient souvent dans vos goûts`);
  if (S.me?.wlset?.has(f.id) || S.state.wl[f.id]) out.push('Il attend dans votre watchlist');
  return out.slice(0, 3);
}
function recoFor(n = 24, pool = S.films) {
  const base = pool.filter(f => !isSeen(f.id) && !isNope(f.id));
  if (!hasTaste()) return shuffle(base.filter(f => f.cn || f.m?.pop <= 2)).slice(0, n);
  return base.map(f => [f, persoScore(f) + (f.cn ? .25 : 0) + ((S.me?.wlset?.has(f.id) || S.state.wl[f.id]) ? .6 : 0) + Math.random() * .25]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
}

/* ---------- Concierge : interprétation d'une envie en français (sans IA) ---------- */
const KW = [
  [/melanc|nostalgique triste|spleen/, { mo: ['mel'] }], [/triste|pleur|larme|boulevers|emouv|emotion forte/, { mo: ['emo'] }],
  [/romanti|amour|histoire d amour|love|coeur/, { mo: ['rom'] }], [/drole|rire|marrer|comedie|humour|rigoler/, { mo: ['dro'], g: ['co'] }],
  [/leger|legere|sans prise de tete|detente|detendre|tranquille/, { mo: ['rec', 'dro'], low: [6, 11, 5] }], [/reconfort|doudou|cocooning|feel good|feelgood|feel-good|douillet|chaleureux/, { mo: ['rec', 'tdr'] }],
  [/angoiss|stress|anxio/, { mo: ['ang'] }], [/flipp|peur|effray|horreur|terrifi/, { mo: ['eff'], g: ['ho'] }], [/tendu|suspense|haletant|tension|thriller/, { mo: ['ten'], g: ['th'] }],
  [/contempl|lent|meditatif|zen/, { mo: ['con'] }], [/poetique|poesie|onirique|reve/, { mo: ['poe'] }], [/elegan|raffin|chic|classe/, { mo: ['elg'] }],
  [/troubl|derange|malaise|bizarre|etrange/, { mo: ['tro'] }], [/mysteri|enigm|mystere/, { mo: ['mys'] }], [/cerebral|reflech|intelligent|casse tete|complexe|retors|twist/, { mo: ['cer'], hi: [5] }],
  [/epique|grand spectacle|spectaculaire|grandiose/, { mo: ['epi'] }], [/nostalg/, { mo: ['nos'] }], [/inspir|motiv|donne envie|optimis|espoir/, { mo: ['ins'] }],
  [/aventure|evasion|voyage/, { mo: ['ave'] }], [/sensuel|erotique|desir|sexy/, { mo: ['sen'] }], [/satir|cynique|grincant/, { mo: ['sat'] }],
  [/dejante|barre|absurde|completement fou|wtf|delirant/, { mo: ['fou'] }], [/sombre|noir et desespere|desespere|glauque/, { mo: ['noi'] }],
  [/solaire|ensoleill|lumineux|vacances/, { mo: ['sol'] }], [/tendre|douceur|doux|delicat/, { mo: ['tdr'] }], [/humain|humaniste|bienveill/, { mo: ['hum'] }],
  [/oppress|etouff|claustro/, { mo: ['opp'] }], [/inventif|original|surprenant|inattendu|ovni/, { mo: ['inv'] }],
  [/violen|gore|brutal|sanglant/, { hi: [6] }], [/deprim|plombant|desesperant/, { mo: ['noi'], hi: [11] }], [/action|nerveux|rythme|adrenaline|course poursuite|explosions/, { hi: [2], g: ['ac'] }], [/beau|visuel|magnifique|sublime|photographie/, { hi: [10] }],
  [/western/, { g: ['we'] }], [/science fiction|sci fi|scifi|\bsf\b|futur|espace|extraterrestre/, { g: ['sf'] }], [/polar|policier|enquete|gangster|mafia|braquage/, { g: ['cr'] }],
  [/animation|anime|dessin anime|ghibli/, { g: ['an'] }], [/comedie musicale|musical|chant/, { g: ['mu'] }], [/guerre/, { g: ['gu'] }], [/film noir/, { g: ['no'] }],
  [/fantastique|magie|conte/, { g: ['fa'] }], [/historique|histoire vraie|epoque/, { g: ['hi'] }], [/biopic|biographie/, { g: ['bi'] }],
  [/enfant|gamin|famille|petits/, { g: ['fm'], cx: 'f' }], [/documentaire|docu\b|docu /, { k: 'd' }], [/serie\b|series\b|episode/, { k: 's' }]
];
const AESKW = [[/paris/, 'paris'], [/tokyo/, 'tokyo'], [/new york/, 'ny'], [/los angeles|hollywood/, 'la'], [/londres/, 'londres'], [/italie|italien/, 'italie'], [/desert/, 'desert'], [/espace|spatial/, 'espace'], [/neige|hiver/, 'neige'], [/\bmer\b|plage|ocean/, 'mer'], [/pluie|pluvieux/, 'pluie'], [/la nuit|nocturne|de nuit/, 'nuit'], [/neon/, 'neon'], [/noir et blanc|n b\b/, 'nb'], [/hotel/, 'hotel'], [/road movie|la route|roadtrip|road trip/, 'route'], [/foret/, 'foret'], [/montagne/, 'montagne'], [/campagne/, 'campagne'], [/retro/, 'retro'], [/pastel/, 'pastel'], [/huis clos/, 'huis'], [/\bete\b|estival/, 'ete'], [/costume|epoque/, 'costume'], [/hong kong/, 'hk'], [/couleurs? vives?|colore/, 'vif']];
const COKW = [[/francais/, ['FR']], [/japonais/, ['JP']], [/coreen/, ['KR']], [/italien/, ['IT']], [/americain|hollywood/, ['US']], [/anglais|britannique/, ['GB']], [/espagnol/, ['ES']], [/allemand/, ['DE']], [/asiatique|asie/, REGIONS['Asie']], [/europeen/, REGIONS['Europe']], [/sovietique|russe/, ['SU', 'RU']], [/chinois/, ['CN', 'HK', 'TW']], [/iranien/, ['IR']], [/mexicain|latino/, REGIONS['Amérique latine']], [/scandinave|suedois|danois|norvegien/, ['SE', 'DK', 'NO']], [/africain/, ['SN', 'ML', 'MR', 'BJ']]];
const NEG = /\b(pas|sans|rien|aucun|evite|eviter|ni|jamais|marre|plus de|pas trop|surtout pas|deteste)\b/;
function parseWish(text) {
  const raw = String(text || '').slice(0, 600); const n = ' ' + norm(raw) + ' ';
  const C = { pos: { mo: new Set(), g: new Set(), hi: new Set(), ae: new Set() }, neg: { mo: new Set(), g: new Set(), hi: new Set() }, low: new Set(), k: '', maxRt: 0, ctx: '', pop: '', era: null, co: null, ppl: [], refs: [], seen: false, raw };
  const clauses = raw.split(/[,;.!?\n]+/).flatMap(c => (' ' + norm(c) + ' ').split(/ mais | et | ou | avec | sauf /)).map(s => ' ' + s.trim() + ' ');
  for (const cl of clauses) {
    const neg = NEG.test(cl);
    for (const [re, v] of KW) if (re.test(cl)) {
      const T = neg ? C.neg : C.pos;
      (v.mo || []).forEach(k => T.mo.add(k)); (v.g || []).forEach(k => T.g.add(k)); (v.hi || []).forEach(k => T.hi.add(k));
      if (!neg) { (v.low || []).forEach(k => C.low.add(k)); if (v.k) C.k = v.k; if (v.cx) C.ctx = v.cx; }
    }
    if (!neg) for (const [re, a] of AESKW) if (re.test(cl)) C.pos.ae.add(a);
  }
  if (C.neg.mo.has('dro') && C.pos.mo.has('dro')) C.pos.mo.delete('dro');
  for (const k of C.neg.mo) C.pos.mo.delete(k); for (const k of C.neg.g) C.pos.g.delete(k);
  // durée
  let m = n.match(/(\d)\s*h\s*(\d{2})?/) || null; let mins = 0;
  if (m) mins = (+m[1]) * 60 + (+m[2] || 0); else if ((m = n.match(/(\d{2,3})\s*(min|minutes)/))) mins = +m[1];
  if (mins && /moins de|max|maximum|pas plus|j ai|dispose|seulement|que|avant/.test(n)) C.maxRt = mins; else if (mins) C.maxRt = mins + 10;
  if (!C.maxRt && /court|pas trop long|rapide|pas long/.test(n)) C.maxRt = 105;
  // contexte
  if (/\bseul\b|seule\b|solo/.test(n)) C.ctx = 's'; if (/a deux|en couple|ma copine|mon copain|ma femme|mon mari|rendez vous|date\b|amoureux/.test(n)) C.ctx = 'd'; if (/amis|potes|soiree|entre amis|bande/.test(n)) C.ctx = 'a'; if (/debat|discuter|en parler|discussion/.test(n)) C.ctx = C.ctx || 'x';
  // notoriété
  if (/meconnu|pepite|rare|confidentiel|pas connu|peu connu|personne ne connait|obscur|cache/.test(n)) C.pop = 'rare';
  if (/classique|culte|incontournable|chef d oeuvre|grand film|connu/.test(n) && !C.pop) C.pop = 'canon';
  // époque
  if ((m = n.match(/annees (\d0)|(19\d0|20\d0)s?|(\d0)s\b/))) { const d = m[2] ? +m[2] : (+(m[1] || m[3]) < 30 ? 2000 + +(m[1] || m[3]) : 1900 + +(m[1] || m[3])); C.era = [d, d + 9]; }
  if (/recent|recents|nouveau|dernieres annees/.test(n)) C.era = [2015, 2099]; if (/vieux film|ancien|vieux classique|patrimoine/.test(n)) C.era = C.era || [1900, 1979]; if (/muet/.test(n)) C.era = [1895, 1930];
  for (const [re, cs] of COKW) if (re.test(n)) { C.co = cs; break; }
  if (/deja vu|revoir|que j ai vu/.test(n)) C.seen = true;
  // personnes et films de référence
  const P = people(); for (const p of P.values()) { const k = norm(p.n); if (k.length >= 6 && k.includes(' ') && n.includes(' ' + k + ' ')) C.ppl.push(p.n); }
  const seenT = new Set();
  const refCtx = /comme|ressembl|genre de|esprit|facon|style de|entre /.test(n);
  for (const f of S.films) for (const t of titleOpts(f)) { const k = norm(t); if ((k.length >= 5 || (refCtx && k.length >= 3)) && !seenT.has(f.id) && n.includes(' ' + k + ' ') && !C.ppl.some(p => norm(p).includes(k))) { C.refs.push(f); seenT.add(f.id); } }
  const tk = f => titleOpts(f).map(norm).filter(k => n.includes(' ' + k + ' ')).sort((a, b) => b.length - a.length)[0] || '';
  C.refs = C.refs.filter(f => !C.refs.some(g => g !== f && tk(g).length > tk(f).length && tk(g).includes(tk(f)))).slice(0, 2);
  return C;
}
function critEmpty(C) { return !C.pos.mo.size && !C.pos.g.size && !C.pos.hi.size && !C.pos.ae.size && !C.neg.mo.size && !C.neg.g.size && !C.neg.hi.size && !C.k && !C.maxRt && !C.ctx && !C.pop && !C.era && !C.co && !C.ppl.length && !C.refs.length; }
/* Les critères sous forme de puces modifiables */
function critChips(C) {
  const L = [];
  C.pos.mo.forEach(k => L.push(['pos.mo', k, MOODS[k]])); C.pos.g.forEach(k => L.push(['pos.g', k, GENRES[k].n])); C.pos.ae.forEach(k => L.push(['pos.ae', k, AES[k]]));
  C.pos.hi.forEach(k => L.push(['pos.hi', k, DIMS[k] + ' marquée'])); C.low.forEach(k => L.push(['low', k, DIMS[k] + ' faible']));
  C.neg.mo.forEach(k => L.push(['neg.mo', k, 'Pas ' + MOODS[k].toLowerCase()])); C.neg.g.forEach(k => L.push(['neg.g', k, 'Sans ' + GENRES[k].n.toLowerCase()])); C.neg.hi.forEach(k => L.push(['neg.hi', k, (/^[aeiouéèêh]/i.test(DIMS[k]) ? 'Peu d\'' : 'Peu de ') + DIMS[k].toLowerCase()]));
  if (C.k) L.push(['k', C.k, KINDS[C.k] + 's']); if (C.maxRt) L.push(['maxRt', C.maxRt, 'Moins de ' + rtLabel(C.maxRt)]); if (C.ctx) L.push(['ctx', C.ctx, C.ctx === 'f' ? 'En famille' : CTX[C.ctx]]);
  if (C.pop) L.push(['pop', C.pop, C.pop === 'rare' ? 'Peu connu' : 'Grand classique']); if (C.era) L.push(['era', C.era, C.era[0] >= 2015 ? 'Récent' : C.era[0] + ' à ' + Math.min(C.era[1], new Date().getFullYear())]);
  if (C.co) L.push(['co', C.co, C.co.length === 1 ? (COUNTRIES[C.co[0]] || C.co[0]) : Object.entries(REGIONS).find(([, v]) => v === C.co)?.[0] || 'Origine choisie']);
  C.ppl.forEach(p => L.push(['ppl', p, p])); C.refs.forEach(f => L.push(['refs', f.id, 'Dans l\'esprit de ' + title(f)]));
  return L;
}
function critRemove(C, path, v) {
  if (path.includes('.')) { const [a, b] = path.split('.'); C[a][b].delete(v); }
  else if (path === 'low') C.low.delete(+v); else if (path === 'ppl') C.ppl = C.ppl.filter(x => x !== v); else if (path === 'refs') C.refs = C.refs.filter(f => f.id !== v);
  else C[path] = path === 'maxRt' ? 0 : path === 'era' || path === 'co' ? null : '';
}
/* Scoring : contraintes obligatoires puis pertinence, diversification et explications */
function scoreWish(C, f) {
  const m = f.m; const d = m?.d || Array(12).fill(1);
  if (C.k && f.k !== C.k) return null; if (!C.k && f.k === 's' && !C.pos.g.size) { /* séries acceptées mais un peu moins prioritaires */ }
  if (isNope(f.id)) return null; if (!C.seen && isSeen(f.id)) return null;
  if (C.maxRt) { const r = durOf(f); if (!r || (f.k !== 's' && r > C.maxRt)) return null; if (f.k === 's' && C.maxRt < 30) return null; }
  for (const g of C.neg.g) if (f.g.includes(g)) return null;
  for (const k of C.neg.mo) if (m?.mo.includes(k)) return null;
  for (const i of C.neg.hi) if (d[i] >= 2) return null;
  for (const i of C.low) if (d[i] >= 3) return null;
  if (C.era && (f.y < C.era[0] || f.y > C.era[1])) return null;
  if (C.co && !f.co.some(c => C.co.includes(c))) return null;
  if (C.ppl.length && !C.ppl.some(p => f.d.includes(p) || f.c.includes(p))) return null;
  if (C.ctx === 'f' && (d[6] >= 2 || d[11] >= 3)) return null;
  if (C.pop === 'rare' && (m?.pop || 3) < 3) return null;
  let s = 0; const why = [];
  const mm = [...C.pos.mo].filter(k => m?.mo.includes(k)); s += mm.length * 3; if (mm.length) why.push(mm.map(k => MOODS[k].toLowerCase()).join(' et ').replace(/^./, c => c.toUpperCase()) + ', comme demandé');
  const near = [...C.pos.mo].filter(k => !mm.includes(k) && DK.indexOf(k) >= 0); near.forEach(k => s += (d[DK.indexOf(k)] || 0) * .6);
  const gg = [...C.pos.g].filter(g => f.g.includes(g)); s += gg.length * 2.2; if (C.pos.g.size && !gg.length) s -= 2.5;
  const aa = [...C.pos.ae].filter(a => m?.ae.includes(a)); s += aa.length * 2.4; if (aa.length) why.push('Univers visuel : ' + aa.map(a => AES[a].toLowerCase()).join(', '));
  for (const i of C.pos.hi) s += (d[i] - 1) * 1.6;
  if (C.ctx && C.ctx !== 'f' && m?.cx.includes(C.ctx)) { s += 1.6; why.push(CTX[C.ctx]); }
  if (C.maxRt && durOf(f)) why.push(rtLabel(durOf(f)) + (f.k === 's' ? ' par épisode' : '') + ', dans votre temps');
  if (C.ppl.length) why.push('Avec ' + C.ppl.filter(p => f.d.includes(p) || f.c.includes(p)).join(', '));
  if (C.refs.length) { const r = C.refs.map(x => simScore(x, f)); s += Math.min(...r) * (C.refs.length > 1 ? 1.4 : 1.1); if (C.refs.includes(f)) return null; why.push((C.refs.length > 1 ? 'Entre ' + C.refs.map(title).join(' et ') : 'Dans l\'esprit de ' + title(C.refs[0]))); }
  if (C.pop === 'canon') s += f.cn ? 2 : (m?.pop <= 2 ? 1 : -1);
  s += persoScore(f) * .8; if (S.me?.wlset?.has(f.id) || S.state.wl[f.id]) { s += .6; why.push('Dans votre watchlist'); }
  return { f, s, why: why.slice(0, 3) };
}
function concierge(C) {
  const all = S.films.map(f => scoreWish(C, f)).filter(Boolean).sort((a, b) => b.s - a.s);
  if (!all.length) return { all, picks: [] };
  const top = all[0].s; const ok = all.filter(x => x.s >= Math.min(top * .55, top - 1));
  const used = new Set();
  const take = (pred, label, sub) => { const x = ok.find(c => !used.has(c.f.id) && pred(c)) || all.find(c => !used.has(c.f.id) && pred(c)) || null; if (x) { used.add(x.f.id); return { ...x, label, sub }; } return null; };
  const ev = take(c => (c.f.m?.pop || 3) <= 2 || c.f.cn, 'Le choix évident', 'Le plus sûr pour ce soir');
  const pe = take(c => (c.f.m?.pop || 3) >= 3 && (!ev || !c.f.d.some(d => ev.f.d.includes(d))), 'La pépite', 'Moins connu, tout aussi juste');
  const pa = take(c => !ev || (Math.abs(c.f.y - ev.f.y) > 15 || !c.f.co.some(x => ev.f.co.includes(x)) || !c.f.g.some(g => ev.f.g.includes(g))), 'Le pari', 'Plus inattendu, pour sortir des sentiers');
  const picks = [ev, pe, pa].filter(Boolean);
  while (picks.length < 3) { const x = all.find(c => !used.has(c.f.id)); if (!x) break; used.add(x.f.id); picks.push({ ...x, label: ['Le choix évident', 'La pépite', 'Le pari'][picks.length], sub: 'Autre piste' }); }
  return { all, picks };
}
/* Avec l'IA (si disponible) : seulement pour mieux interpréter la demande ; les films proposés viennent toujours du catalogue réel */
async function aiCriteria(text) {
  const r = await askJSON(`Tu convertis une envie de film exprimée en français en critères structurés. Envie : « ${String(text).slice(0, 500)} ».
Réponds en JSON strict : {"mo": codes d'ambiance voulus parmi ${Object.keys(MOODS).join(',')}, "nmo": codes d'ambiance à éviter, "g": codes de genre voulus parmi ${Object.keys(GENRES).join(',')}, "ng": genres à éviter, "ae": univers visuels parmi ${Object.keys(AES).join(',')}, "maxRt": durée maximale en minutes ou 0, "ctx": "s" seul | "d" à deux | "a" entre amis | "f" en famille | "", "pop": "rare" | "canon" | "", "k": "f" | "s" | "d" | ""}`, { modelTier: 'quick' });
  return r && typeof r === 'object' ? r : null;
}
function mergeAI(C, r) {
  const ok = (a, dict) => (Array.isArray(a) ? a : []).filter(k => dict[k]);
  ok(r.mo, MOODS).forEach(k => C.pos.mo.add(k)); ok(r.nmo, MOODS).forEach(k => { C.neg.mo.add(k); C.pos.mo.delete(k); });
  ok(r.g, GENRES).forEach(k => C.pos.g.add(k)); ok(r.ng, GENRES).forEach(k => { C.neg.g.add(k); C.pos.g.delete(k); }); ok(r.ae, AES).forEach(k => C.pos.ae.add(k));
  if (+r.maxRt > 20 && +r.maxRt < 600 && !C.maxRt) C.maxRt = +r.maxRt; if (['s', 'd', 'a', 'f'].includes(r.ctx) && !C.ctx) C.ctx = r.ctx;
  if (['rare', 'canon'].includes(r.pop) && !C.pop) C.pop = r.pop; if (['f', 's', 'd'].includes(r.k) && !C.k) C.k = r.k;
  return C;
}

/* ---------- validation tolérante des réponses ---------- */
const ROM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
const NUMW = { un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, one: 1, two: 2, three: 3, four: 4, five: 5 };
function ansNorm(s) {
  let t = norm(s).replace(/\b(the|a|an|le|la|les|l|un|une|des|el|il|lo|der|die|das|de|du)\b/g, ' ');
  t = t.replace(/\b(i|ii|iii|iv|v|vi|vii|viii|ix|x)\b/g, (m, r, i, all) => (i === 0 ? m : String(ROM[m]))).replace(/\b(un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|one|two|three|four|five)\b/g, m => String(NUMW[m]));
  return t.replace(/\s+/g, ' ').trim();
}
function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
const tol = n => n <= 4 ? 0 : n <= 7 ? 1 : n <= 14 ? 2 : 3;
function matchText(input, cands) {
  const a = ansNorm(input); if (!a) return false; const ac = a.replace(/ /g, '');
  for (const c of cands) {
    const b = ansNorm(c); if (!b) continue; const bc = b.replace(/ /g, '');
    if (a === b || ac === bc) return true;
    if (lev(ac, bc) <= tol(bc.length)) return true;
    const main = norm(c).split(/ (?:part|partie|chapter|chapitre|vol|volume) /)[0]; const sub = String(c).split(/\s*[:–—-]\s+/)[0];
    for (const x of [main, sub]) { const bx = ansNorm(x).replace(/ /g, ''); if (bx.length >= 6 && bx !== bc && lev(ac, bx) <= tol(bx.length)) { const clash = S.films.some(f => titleOpts(f).some(t => t !== c && ansNorm(t).replace(/ /g, '').startsWith(bx))); if (!clash) return true; } }
  }
  return false;
}
function answerFilm(input, f, alias = []) { return matchText(input, [...titleOpts(f), ...alias]); }
function answerPerson(input, name) {
  if (matchText(input, [name])) return true;
  const last = name.split(' ').slice(-1)[0]; if (norm(last).length < 4) return false;
  const uniq = [...people().values()].filter(p => p.n !== name && norm(p.n).endsWith(' ' + norm(last))).length === 0;
  const a = ansNorm(input).replace(/ /g, ''), b = ansNorm(last).replace(/ /g, ''); return uniq && lev(a, b) <= tol(b.length);
}

/* ---------- données légères TMDB (site) : synopsis, photographies, distribution ---------- */
const LITE = new Map(); const liteP = new Map();
function getLite(f) {
  if (!window.CC_SITE || !f) return Promise.resolve(null);
  if (LITE.has(f.id)) return Promise.resolve(LITE.get(f.id)); if (liteP.has(f.id)) return liteP.get(f.id);
  const c = ls.get('lite:' + f.id, null); if (c && c.v === 2) { LITE.set(f.id, c); return Promise.resolve(c); }
  const p = fetch(`/api/film?op=lite&t=${encodeURIComponent(f.t)}&y=${f.y || ''}&k=${f.k || 'f'}&fr=${encodeURIComponent(f.fr || '')}`).then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return null; const v = { v: 2, resume: j.resume || '', duree: j.duree || 0, backdrops: (j.backdrops || []).filter(u => /^https:\/\/image\.tmdb\.org\//.test(u)).slice(0, 10), cast: (j.cast || []).slice(0, 8), trailer: /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{6,20}$/.test(j.trailer || '') ? j.trailer : null };
    if (j.poster) setPoster(f.id, j.poster); if (j.backdrop) setBack(f.id, j.backdrop);
    LITE.set(f.id, v); ls.set('lite:' + f.id, { ...v, cast: v.cast.slice(0, 6) }); return v;
  }).catch(() => null).finally(() => liteP.delete(f.id));
  liteP.set(f.id, p); return p;
}
function synopsisOf(f) { return LITE.get(f.id)?.resume || S.fiches.get(f.id)?.synopsis || ''; }
function trailerDialog(url) {
  const m = String(url || '').match(/v=([\w-]{6,20})/); if (!m) return toast('Pas de bande-annonce disponible');
  dialog(`<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0" title="Bande-annonce" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`).classList.add('video');
}
async function playTrailer(f) { const L = await getLite(f); if (L?.trailer) trailerDialog(L.trailer); else toast('Aucune bande-annonce officielle trouvée'); }

/* ---------- aperçus immersifs au survol ---------- */
const PV = { el: null, timer: 0, closeT: 0, id: null, anchor: null, slide: 0, prev: null };
function pvHTML(f) {
  const si = seenInfo(f); const L = LITE.get(f.id); const acc = accroche(f); const syn = L?.resume || S.fiches.get(f.id)?.synopsis || '';
  const shots = (L?.backdrops?.length ? L.backdrops : [backUrl(f.id) || posterUrl(f.id)].filter(Boolean)).slice(0, 6);
  const media = shots.length ? shots.map((u, i) => `<img src="${esc(u)}" alt="" class="${i ? '' : 'on'}" decoding="async">`).join('') : `<div class="on">${poster(f, 1)}</div>`;
  const meta = [f.y, durOf(f) && rtLabel(durOf(f)) + (f.k === 's' ? ' / épisode' : ''), f.d[0], f.g.slice(0, 2).map(g => GENRES[g].n).join(', ')].filter(Boolean);
  return `<button class="x" data-pvx aria-label="Fermer l'aperçu">✕</button><div class="media">${media}</div><div class="body">
   <h3>${tt(f)}</h3><div class="t-meta seps" style="margin-top:8px">${meta.map(x => `<span>${esc(x)}</span>`).join('')}</div>
   ${acc ? `<p class="acc2">${esc(acc)}</p>` : syn ? `<p class="sm mut" style="margin:10px 0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(syn)}</p>` : ''}
   ${f.m ? `<div class="chips" style="gap:6px">${moodsOf(f).map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}
   <div class="acts"><a class="btn" href="#film-${esc(f.id)}">Découvrir</a>${window.CC_SITE ? `<button class="btn ghost" data-pva="tr">Bande-annonce</button>` : ''}<button class="btn ghost" data-pva="wl" aria-pressed="${si.wl}">${si.wl ? '✓ Ma liste' : '+ Ma liste'}</button><button class="btn ghost" data-pva="seen" aria-pressed="${si.seen}">${si.seen ? '✓ Déjà vu' : 'Déjà vu'}</button><a class="btn ghost" href="#comme-${esc(f.id)}">Plus comme celui-ci</a><button class="btn ghost" data-pva="nope">Pas mon style</button></div></div>`;
}
function pvOpen(id, anchor, viaKey) {
  const f = S.byId.get(id); if (!f) return; const el = PV.el || (PV.el = $('#pv'));
  clearTimeout(PV.closeT); PV.id = id; PV.anchor = anchor;
  const fill = () => { if (PV.id !== id) return; el.innerHTML = pvHTML(f); el.setAttribute('aria-label', 'Aperçu : ' + title(f)); place(); slides(); };
  const p = palOf(f); el.style.setProperty('--surf', p.surf); el.style.setProperty('--acc', p.acc);
  if (!PV.prev) PV.prev = { dom: getComputedStyle(document.documentElement).getPropertyValue('--dom'), sec: getComputedStyle(document.documentElement).getPropertyValue('--sec') };
  document.documentElement.style.setProperty('--dom', p.dom); document.documentElement.style.setProperty('--sec', p.sec);
  const place = () => {
    if (matchMedia('(hover:none)').matches) return;
    const r = anchor.getBoundingClientRect(), w = Math.min(440, innerWidth * .92), h = el.offsetHeight || 420;
    const right = r.right + 14 + w < innerWidth; const left = right ? r.right + 14 : Math.max(10, r.left - 14 - w);
    const top = Math.max(76, Math.min(innerHeight - h - 12, r.top + r.height / 2 - h / 2));
    el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.setProperty('--ox', right ? '0%' : '100%');
  };
  fill(); requestAnimationFrame(() => { el.classList.add('on'); place(); if (viaKey) el.querySelector('a,button:not(.x)')?.focus(); });
  getLite(f).then(L => { if (L && PV.id === id) fill(); });
}
function slides() { clearInterval(PV.slide); if (RM.matches) return; PV.slide = setInterval(() => { const im = $$('#pv .media img'); if (im.length < 2) return; const i = im.findIndex(x => x.classList.contains('on')); im[i].classList.remove('on'); im[(i + 1) % im.length].classList.add('on'); }, 2600); }
function pvClose(now) {
  clearTimeout(PV.timer); const go = () => { if (!PV.el) return; PV.el.classList.remove('on'); clearInterval(PV.slide); const a = PV.anchor; PV.id = null; PV.anchor = null; if (PV.prev) { document.documentElement.style.setProperty('--dom', PV.prev.dom); document.documentElement.style.setProperty('--sec', PV.prev.sec); PV.prev = null; } return a; };
  clearTimeout(PV.closeT); if (now) return go(); PV.closeT = setTimeout(go, 220);
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const c = e.target.closest?.('[data-pv]'); const inPv = e.target.closest?.('#pv');
  if (inPv) { clearTimeout(PV.closeT); return; }
  if (!c) return; if (PV.id === c.dataset.pv) { clearTimeout(PV.closeT); return; }
  clearTimeout(PV.timer); const f = S.byId.get(c.dataset.pv); if (f) getLite(f);
  PV.timer = setTimeout(() => { if (c.matches(':hover')) pvOpen(c.dataset.pv, c); }, 600);
});
document.addEventListener('pointerout', e => {
  if (e.pointerType !== 'mouse') return;
  const from = e.target.closest?.('[data-pv],#pv'); if (!from) return; const to = e.relatedTarget;
  if (to && (to.closest?.('#pv') || (PV.anchor && PV.anchor.contains(to)))) return;
  clearTimeout(PV.timer); if (PV.id) pvClose();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pvb]'); if (b) { e.preventDefault(); e.stopPropagation(); pvOpen(b.dataset.pvb, b.closest('[data-pv]') || b, true); return; }
  if (e.target.closest('[data-pvx]')) { const a = pvClose(true); a?.querySelector('.pvb')?.focus(); return; }
  const act = e.target.closest('[data-pva]'); if (act && PV.id) {
    const f = S.byId.get(PV.id); const k = act.dataset.pva;
    if (k === 'tr') { playTrailer(f); return; }
    if (k === 'wl') { const on = toggleWL(f.id); act.textContent = on ? '✓ Ma liste' : '+ Ma liste'; act.setAttribute('aria-pressed', on); toast(on ? 'Ajouté à votre liste' : 'Retiré de votre liste'); }
    if (k === 'seen') { const on = toggleSeen(f.id); act.textContent = on ? '✓ Déjà vu' : 'Déjà vu'; act.setAttribute('aria-pressed', on); }
    if (k === 'nope') { nope(f.id); pvClose(true); toast('Noté : nous vous proposerons moins de films de ce genre'); }
    return;
  }
  if (PV.id && !e.target.closest('#pv')) pvClose(true);
  if (e.target.closest('#pv a[href]')) pvClose(true);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && PV.id) { const a = pvClose(true); a?.querySelector('.pvb')?.focus(); } });
addEventListener('scroll', () => { if (PV.id && !matchMedia('(hover:none)').matches) pvClose(true); }, { passive: true });

/* Transition continue affiche → fiche */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#film-"]'); if (!a || !document.startViewTransition || RM.matches) return;
  const po = a.querySelector('.po'); if (po) { $$('[style*="view-transition-name"]').forEach(x => x.style.viewTransitionName = ''); po.style.viewTransitionName = 'poster'; }
}, true);
/* Apparition progressive des sections */
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function reveal(root = document) { $$('.rv:not(.in)', root).forEach(el => revealIO ? revealIO.observe(el) : el.classList.add('in')); }

/* ---------- micro-interactions : lumière qui suit le pointeur sur les surfaces, affiches en 3D légère ---------- */
(() => {
  const html = document.documentElement;
  const lite = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || navigator.connection?.saveData || /[?&]lite\b/.test(location.search);
  if (lite) html.classList.add('lite');
  if (!matchMedia('(hover:hover)').matches || RM.matches) return;
  let raf = 0, ev = null, lastCard = null;
  addEventListener('pointermove', e => { ev = e; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  function tick() {
    raf = 0; const e = ev; if (!e) return;
    const m = e.target.closest?.('.mat-glass,.mat-frost,.mat-deep,.mat-tint');
    if (m) { const r = m.getBoundingClientRect(); m.style.setProperty('--mx', (e.clientX - r.left) + 'px'); m.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const c = e.target.closest?.('.card');
    if (lastCard && lastCard !== c) { const po = lastCard.querySelector('.po'); po?.style.removeProperty('--rx'); po?.style.removeProperty('--ry'); }
    lastCard = c;
    if (c) { const po = c.querySelector('.po'); if (!po) return; const r = po.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      po.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); po.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); po.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); po.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%'); }
  }
})();
/* Ambiance de page (Univers, genres) : couche CSS légère */
function setAmb(fx) { const el = document.querySelector('.ambfx'); if (!el) return; el.className = 'ambfx' + (fx ? ' fx-' + fx + ' on' : ''); }
function ambFor(f) { const g = f?.g || []; return g.includes('sf') ? 'cold' : g.includes('ho') || g.includes('th') ? 'smoke' : g.includes('no') || g.includes('cr') ? 'noir' : g.includes('ro') || f?.m?.ae?.includes('ete') ? 'summer' : f?.m?.mo?.includes('con') ? 'calm' : ''; }
